"""Tool catalogue and the gateway every tool call goes through.

Three permission tiers:
  read    - inspect CAWA / Unix / Teradata / ServiceNow / runbooks. Always allowed.
  note    - write a work note on the incident (the agent's output channel). Always allowed.
  action  - change the batch estate (re-run a job). Only in remediate mode, and only
            after a human approves that specific call.

The gateway enforces the tiers and records every call in an audit log, whichever
engine (Claude or the offline playbook) is driving.
"""
from __future__ import annotations

import datetime
import json

from .mock_env import Environment, NotFound

READ, NOTE, ACTION = "read", "note", "action"


def _s(desc):
    return {"type": "string", "description": desc}


TOOLS = [
    {
        "name": "servicenow_get_incident", "tier": READ,
        "description": "Fetch a ServiceNow incident: description, priority, state, failed job name, work notes.",
        "properties": {"incident_id": _s("Incident number, e.g. INC0012345")},
        "required": ["incident_id"],
        "run": lambda env, a: env.get_incident(a["incident_id"]),
    },
    {
        "name": "cawa_get_job", "tier": READ,
        "description": "CAWA REST API: current status of a batch job, its exit code, last run times, "
                       "predecessor and successor jobs, script path and log path.",
        "properties": {"job_name": _s("CAWA job name")},
        "required": ["job_name"],
        "run": lambda env, a: env.get_job(a["job_name"]),
    },
    {
        "name": "cawa_get_job_history", "tier": READ,
        "description": "CAWA REST API: recent runs of a job (date, status, exit code, duration). "
                       "Use it to spot recurring failures or runtime trends.",
        "properties": {"job_name": _s("CAWA job name")},
        "required": ["job_name"],
        "run": lambda env, a: env.get_job_history(a["job_name"]),
    },
    {
        "name": "unix_read_file", "tier": READ,
        "description": "Read a text file (job log or batch script) on the Unix batch server. Read-only.",
        "properties": {"path": _s("Absolute file path")},
        "required": ["path"],
        "run": lambda env, a: {"path": a["path"], "content": env.read_file(a["path"])},
    },
    {
        "name": "unix_list_dir", "tier": READ,
        "description": "List a directory on the Unix batch server, e.g. to check whether an inbound file arrived.",
        "properties": {"path": _s("Absolute directory path")},
        "required": ["path"],
        "run": lambda env, a: {"path": a["path"], "entries": env.list_dir(a["path"])},
    },
    {
        "name": "teradata_explain_error", "tier": READ,
        "description": "Look up a Teradata error code: meaning, category, whether a retry can help.",
        "properties": {"error_code": _s("Numeric Teradata error code, e.g. 2631")},
        "required": ["error_code"],
        "run": lambda env, a: env.explain_error(a["error_code"]),
    },
    {
        "name": "teradata_get_user_status", "tier": READ,
        "description": "Teradata (read-only): a database user's active sessions, spool usage against its "
                       "limit, and recent lock conflicts including who blocked whom.",
        "properties": {"username": _s("Teradata username, e.g. the batch logon user")},
        "required": ["username"],
        "run": lambda env, a: env.user_status(a["username"]),
    },
    {
        "name": "teradata_get_table_info", "tier": READ,
        "description": "Teradata (read-only): row count, when statistics were last collected, row count at "
                       "that time, and skew for a table given as DATABASE.TABLE.",
        "properties": {"table": _s("Fully qualified table name, DATABASE.TABLE")},
        "required": ["table"],
        "run": lambda env, a: env.table_info(a["table"]),
    },
    {
        "name": "kb_search_runbooks", "tier": READ,
        "description": "Search the support knowledge base for runbooks/SOPs. Each runbook states the "
                       "resolution, which actions are pre-approved, and who to escalate to.",
        "properties": {"query": _s("Keywords, e.g. an error code or symptom")},
        "required": ["query"],
        "run": lambda env, a: env.search_runbooks(a["query"]),
    },
    {
        "name": "servicenow_update_incident", "tier": NOTE,
        "description": "Add a work note to the incident, and optionally change its state or assignment group. "
                       "Use it to record the diagnosis, actions taken, and any escalation.",
        "properties": {
            "incident_id": _s("Incident number"),
            "work_note": _s("The note to add"),
            "state": {"type": "string", "enum": ["In Progress", "Resolved"],
                      "description": "New state. Resolved only after the job is verified COMPLETED."},
            "assignment_group": {"type": "string",
                                 "enum": ["ServiceProvider2-L2", "Teradata-DBA-OnCall", "Vendor-Ops"],
                                 "description": "Reassign to this group when escalating."},
        },
        "required": ["incident_id", "work_note"],
        "run": lambda env, a: env.update_incident(a["incident_id"], a["work_note"],
                                                  a.get("state"), a.get("assignment_group")),
    },
    {
        "name": "cawa_rerun_job", "tier": ACTION,
        "description": "CAWA REST API: re-run a batch job now. This changes production state. A human "
                       "must approve each call, so give a specific justification. Only use it when a "
                       "runbook lists the re-run as an approved action.",
        "properties": {
            "job_name": _s("CAWA job name to re-run"),
            "justification": _s("Why this re-run is safe and expected to succeed, citing the runbook"),
        },
        "required": ["job_name", "justification"],
        "run": lambda env, a: env.rerun_job(a["job_name"]),
    },
]
_BY_NAME = {t["name"]: t for t in TOOLS}


def api_tools(mode: str) -> list:
    """Tool definitions in Messages API shape. Action tools are withheld in read-only mode."""
    return [
        {"name": t["name"], "description": t["description"],
         "input_schema": {"type": "object", "properties": t["properties"], "required": t["required"]}}
        for t in TOOLS if t["tier"] != ACTION or mode == "remediate"
    ]


class Gateway:
    def __init__(self, env: Environment, mode: str, approver, ui):
        self.env, self.mode, self.approver, self.ui = env, mode, approver, ui
        self.audit = []

    def call(self, name: str, args: dict):
        """Run one tool call. Returns (result_text, is_error)."""
        tool = _BY_NAME.get(name)
        tier = tool["tier"] if tool else "unknown"
        self.ui.tool_call(name, args, tier)
        approval = None
        if tool is None:
            text, err = "Unknown tool: %s" % name, True
        elif not isinstance(args, dict) or any(k not in args for k in tool["required"]):
            text, err = "Missing required input(s): %s" % ", ".join(tool["required"]), True
        elif tier == ACTION and self.mode != "remediate":
            approval = "blocked: read-only mode"
            text, err = "BLOCKED: the agent is running in read-only mode; actions are not permitted.", True
        elif tier == ACTION and not self.approver(name, args):
            approval = "declined by human"
            text, err = "DECLINED: the human approver rejected this action. Do not retry it; record this and escalate.", True
        else:
            if tier == ACTION:
                approval = "approved by human"
            try:
                text, err = json.dumps(tool["run"](self.env, args), indent=1), False
            except NotFound as e:
                text, err = str(e), True
        self.audit.append({
            "time": datetime.datetime.now().isoformat(timespec="seconds"),
            "tool": name, "tier": tier, "input": args, "approval": approval,
            "is_error": err, "result": text if len(text) < 600 else text[:600] + "...",
        })
        self.ui.tool_result(text, err)
        return text, err

    def json(self, name: str, **args):
        """Convenience for the offline engine: parsed result, or None on error."""
        text, err = self.call(name, args)
        return None if err else json.loads(text)

    def actions_taken(self) -> list:
        return [a for a in self.audit if a["tier"] == ACTION]

    def save_audit(self, path: str, meta: dict):
        with open(path, "w") as f:
            f.write(json.dumps({"run": meta}) + "\n")
            for a in self.audit:
                f.write(json.dumps(a) + "\n")
