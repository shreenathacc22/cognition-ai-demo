"""Offline engine: a fixed, rule-based playbook. No LLM, no network.

It walks the same seven steps and uses the same gateway (permissions, approval, audit)
as the Claude engine, so the demo runs anywhere. It only recognises the failure
signatures coded below; the Claude engine is the one that reasons.
"""
from __future__ import annotations

import re

from .mock_env import dirname


def run(env, gw, ui) -> str:
    inc_id = env.incident["incident_id"]

    ui.phase(1, "DETECT", "batch failure alert received")
    inc = gw.json("servicenow_get_incident", incident_id=inc_id)
    job_name = inc["job_name"]

    ui.phase(2, "INVESTIGATE", "CAWA job status, dependencies, history")
    job = gw.json("cawa_get_job", job_name=job_name)
    history = gw.json("cawa_get_job_history", job_name=job_name) or []

    ui.phase(3, "ANALYZE", "Unix logs, scripts, Teradata errors")
    log = (gw.json("unix_read_file", path=job["log_path"]) or {}).get("content", "")
    evidence, cause, kb_query, safe_to_act = [], None, None, True

    td = re.search(r"Failure (\d+)", log)
    missing = re.search(r"input file (\S+) not found", log)
    if td:
        code = td.group(1)
        err = gw.json("teradata_explain_error", error_code=code) or {}
        evidence.append("Job log: Teradata failure %s (%s)" % (code, err.get("message", "unknown")))
        user = re.search(r"\.LOGON \S+/(\w+)", log)
        status = gw.json("teradata_get_user_status", username=user.group(1)) if user else None
        kb_query = "teradata %s" % code
        if code == "2631" and status:
            conflicts = status["recent_lock_conflicts"]
            if conflicts:
                c = conflicts[0]
                evidence.append("Lock conflict on %s at %s, blocked by %s (%s); blocker ended %s"
                                % (c["table"], c["time"], c["blocker_user"], c["blocker_job"],
                                   c["blocker_session_ended"]))
                safe_to_act = not c["blocker_active"]
                cause = ("Deadlock on %s between the nightly job and %s. The blocking session has %s."
                         % (c["table"], c["blocker_job"],
                            "ended" if safe_to_act else "NOT ended yet"))
        elif code == "2646" and status:
            sp = status["spool_gb"]
            evidence.append("Spool peak %.1f GB of %d GB limit for %s"
                            % (sp["peak_last_24h"], sp["limit"], status["username"]))
            src = re.search(r"FROM (\S+)", log)
            info = gw.json("teradata_get_table_info", table=src.group(1)) if src else None
            durations = [h["duration_min"] for h in history if h["status"] == "COMPLETED"]
            if durations:
                evidence.append("Runtime trend (newest first, minutes): %s then failure"
                                % ", ".join(map(str, durations)))
            if info:
                growth = info["row_count"] / float(info["row_count_at_last_stats"])
                evidence.append("%s: statistics last collected %s; table is %.1fx larger since"
                                % (info["table"], info["stats_last_collected"], growth))
                cause = ("Stale statistics on %s (%.1fx growth since %s) are producing a join plan "
                         "that exhausts the %d GB spool limit."
                         % (info["table"], growth, info["stats_last_collected"], sp["limit"]))
        cause = cause or "Teradata error %s: %s" % (code, err.get("explanation", "see log"))
    elif missing:
        path = missing.group(1)
        listing = gw.json("unix_list_dir", path=dirname(path)) or {}
        evidence.append("Job log: %s not found; directory has only: %s"
                        % (path, ", ".join(listing.get("entries", []))))
        cause = "Expected inbound file %s was never delivered." % path
        for pred in job["predecessors"]:
            pjob = gw.json("cawa_get_job", job_name=pred)
            plog = (gw.json("unix_read_file", path=pjob["log_path"]) or {}).get("content", "")
            if "0 files transferred" in plog:
                script = (gw.json("unix_read_file", path=pjob["script"]) or {}).get("content", "")
                evidence.append("%s reported status %s (exit %s) but its log says '0 files transferred'"
                                % (pred, pjob["status"], pjob["exit_code"]))
                cause = ("Upstream %s transferred 0 files (vendor file was late) yet exited 0, "
                         "so CAWA released %s without its input." % (pred, job_name))
                if "exit 0" in script:
                    evidence.append("Defect: %s always exits 0, hiding empty transfers from CAWA"
                                    % pjob["script"])
        kb_query = "missing inbound file sales"
    else:
        cause = "Unrecognised failure signature; the offline playbook cannot diagnose this."
        kb_query = job_name

    ui.phase(4, "DIAGNOSE", "probable root cause")
    ui.say("Root cause: " + cause)
    for e in evidence:
        ui.say("  - " + e)

    ui.phase(5, "RECOMMEND", "runbooks and past incidents")
    runbooks = gw.json("kb_search_runbooks", query=kb_query) or []
    rb = runbooks[0] if runbooks else None
    actions = rb["approved_actions"] if rb else []
    recommendation = rb["resolution"] if rb else "No runbook found. Escalate to L2 for manual triage."
    ui.say("Recommendation (%s): %s" % (rb["id"] if rb else "no runbook", recommendation))

    ui.phase(6, "REMEDIATE", "approved actions only, human approval per action")
    done, outcome = [], "not attempted"
    if not actions:
        ui.say("No pre-approved action exists for this failure. Escalating instead.")
        outcome = "escalated"
    elif gw.mode != "remediate":
        ui.say("Read-only mode: %d pre-approved action(s) are recommended but NOT executed:" % len(actions))
        for a in actions:
            ui.say("  - re-run %s" % a["job_name"].replace("{failed_job}", job_name))
        outcome = "recommended only"
    elif not safe_to_act:
        ui.say("Runbook precondition not met (blocking session still active). Not acting.")
        outcome = "escalated"
    else:
        outcome = "remediated"
        for a in actions:
            target = a["job_name"].replace("{failed_job}", job_name)
            text, err = gw.call(a["tool"], {
                "job_name": target,
                "justification": "%s lists this re-run as an approved action. %s" % (rb["id"], cause)})
            if err:
                outcome = "action declined" if "DECLINED" in text else "action failed"
                break
            done.append(target)
            if '"FAILED"' in text:
                outcome = "action failed"
                break

    ui.phase(7, "VALIDATE", "verify job state, update the incident")
    final = gw.json("cawa_get_job", job_name=job_name)
    resolved = final["status"] == "COMPLETED"
    escalate = outcome in ("escalated", "action failed", "action declined")
    note = "\n".join([
        "Automated triage (oncall-agent, offline playbook).",
        "Root cause: " + cause,
        "Evidence: " + "; ".join(evidence),
        "Runbook: %s. %s" % (rb["id"] if rb else "none", recommendation),
        "Actions executed: " + (", ".join("re-ran " + d for d in done) or "none"),
        "Job status now: %s (exit %s)." % (final["status"], final["exit_code"]),
    ])
    update = {"incident_id": inc_id, "work_note": note,
              "state": "Resolved" if resolved else "In Progress"}
    if escalate and rb:
        update["assignment_group"] = rb["escalate_to"]
    gw.call("servicenow_update_incident", update)

    return "\n".join([
        "Incident:        %s  %s" % (inc_id, inc["short_description"]),
        "Root cause:      " + cause,
        "Runbook:         " + (("%s  %s" % (rb["id"], rb["title"])) if rb else "none found"),
        "Outcome:         " + outcome,
        "Actions run:     " + (", ".join("re-ran " + d for d in done) or "none"),
        "Job status now:  %s (exit %s)" % (final["status"], final["exit_code"]),
        "Incident state:  %s, assigned to %s" % (env.incident["state"], env.incident["assignment_group"]),
    ])
