"""Simulated batch estate: CAWA, a Unix batch server, Teradata, ServiceNow and a runbook KB.

Everything in this file is fabricated demo data. No real system is contacted.
Each scenario is a small world the agent can inspect and (in remediate mode) change.
"""
from __future__ import annotations

import copy
import posixpath

RUNBOOKS = [
    {
        "id": "RB-101",
        "title": "Sales daily load fails: missing inbound vendor file",
        "keywords": ["missing", "inbound", "file", "not found", "sales", "sftp", "vendor"],
        "applies_to": "CLIENT1_SALES_DAILY_LOAD exit code 12",
        "diagnosis_steps": [
            "Confirm the expected file is absent from /data/inbound/sales.",
            "Check predecessor VENDOR_SFTP_PULL: its log shows how many files were transferred.",
        ],
        "resolution": (
            "Re-run VENDOR_SFTP_PULL to fetch the late file, confirm the file landed, "
            "then re-run CLIENT1_SALES_DAILY_LOAD. If the file is still missing after the re-pull, "
            "escalate to Vendor-Ops; do not re-run the load."
        ),
        "approved_actions": [
            {"tool": "cawa_rerun_job", "job_name": "VENDOR_SFTP_PULL"},
            {"tool": "cawa_rerun_job", "job_name": "{failed_job}"},
        ],
        "escalate_to": "Vendor-Ops",
    },
    {
        "id": "RB-207",
        "title": "Teradata 2631: transaction aborted due to deadlock",
        "keywords": ["teradata", "2631", "deadlock", "abort", "lock"],
        "applies_to": "Any BTEQ batch job failing with Teradata error 2631",
        "diagnosis_steps": [
            "Identify the blocking session and the table from the lock-conflict history.",
            "Confirm the blocking session has ended before re-running.",
        ],
        "resolution": (
            "2631 is transient. Once the blocking session is gone, re-run the failed job ONCE. "
            "If it deadlocks again, escalate to Teradata-DBA-OnCall."
        ),
        "approved_actions": [{"tool": "cawa_rerun_job", "job_name": "{failed_job}"}],
        "escalate_to": "Teradata-DBA-OnCall",
    },
    {
        "id": "RB-212",
        "title": "Teradata 2646: no more spool space",
        "keywords": ["teradata", "2646", "spool", "space", "statistics", "stats"],
        "applies_to": "Any BTEQ batch job failing with Teradata error 2646",
        "diagnosis_steps": [
            "Check the user's peak spool against its limit.",
            "Check statistics freshness and growth on the largest source table.",
        ],
        "resolution": (
            "Do NOT blindly re-run: the query will fail again. A DBA must refresh statistics "
            "(COLLECT STATISTICS) or raise the spool limit. Escalate to Teradata-DBA-OnCall "
            "with the evidence. Automated remediation is not approved for this error."
        ),
        "approved_actions": [],
        "escalate_to": "Teradata-DBA-OnCall",
    },
]

TERADATA_ERRORS = {
    "2631": {
        "message": "Transaction ABORTed due to Deadlock.",
        "category": "Transient / concurrency",
        "explanation": "Two sessions requested conflicting locks; Teradata aborted one of them.",
        "retryable": True,
    },
    "2646": {
        "message": "No more spool space in <user>.",
        "category": "Resource limit",
        "explanation": (
            "The query needed more intermediate (spool) space than the user's limit. "
            "Common causes: stale statistics leading to a bad join plan, data growth, skew."
        ),
        "retryable": False,
    },
}

SCENARIOS = {
    "missing-file": {
        "title": "Sales load fails because the vendor file never arrived",
        "incident": {
            "incident_id": "INC0048213",
            "short_description": "CAWA job CLIENT1_SALES_DAILY_LOAD failed (exit 12)",
            "priority": "P2",
            "state": "New",
            "opened_at": "2026-12-13 02:01:10",
            "assignment_group": "ServiceProvider2-L2",
            "job_name": "CLIENT1_SALES_DAILY_LOAD",
            "work_notes": [],
        },
        "jobs": {
            "CLIENT1_SALES_DAILY_LOAD": {
                "status": "FAILED", "exit_code": 12, "agent_host": "tdunix01",
                "schedule": "daily 02:00", "last_start": "2026-12-13 02:00:04",
                "last_end": "2026-12-13 02:00:41",
                "predecessors": ["VENDOR_SFTP_PULL"], "successors": ["CLIENT1_SALES_MART_REFRESH"],
                "script": "/apps/batch/sales/bin/load_sales_daily.sh",
                "log_path": "/apps/batch/sales/logs/load_sales_daily.log",
            },
            "VENDOR_SFTP_PULL": {
                "status": "COMPLETED", "exit_code": 0, "agent_host": "tdunix01",
                "schedule": "daily 01:30", "last_start": "2026-12-13 01:30:02",
                "last_end": "2026-12-13 01:30:05",
                "predecessors": [], "successors": ["CLIENT1_SALES_DAILY_LOAD"],
                "script": "/apps/batch/sales/bin/vendor_sftp_pull.sh",
                "log_path": "/apps/batch/sales/logs/vendor_sftp_pull.log",
            },
            "CLIENT1_SALES_MART_REFRESH": {
                "status": "WAITING", "exit_code": None, "agent_host": "tdunix01",
                "schedule": "after CLIENT1_SALES_DAILY_LOAD", "last_start": None, "last_end": None,
                "predecessors": ["CLIENT1_SALES_DAILY_LOAD"], "successors": [],
                "script": "/apps/batch/sales/bin/refresh_sales_mart.sh",
                "log_path": "/apps/batch/sales/logs/refresh_sales_mart.log",
            },
        },
        "history": {
            "CLIENT1_SALES_DAILY_LOAD": [
                {"date": "2026-12-13", "status": "FAILED", "exit_code": 12, "duration_min": 1},
                {"date": "2026-12-12", "status": "COMPLETED", "exit_code": 0, "duration_min": 14},
                {"date": "2026-12-11", "status": "COMPLETED", "exit_code": 0, "duration_min": 13},
                {"date": "2026-11-28", "status": "FAILED", "exit_code": 12, "duration_min": 1},
            ],
            "VENDOR_SFTP_PULL": [
                {"date": "2026-12-13", "status": "COMPLETED", "exit_code": 0, "duration_min": 0},
                {"date": "2026-12-12", "status": "COMPLETED", "exit_code": 0, "duration_min": 2},
                {"date": "2026-12-11", "status": "COMPLETED", "exit_code": 0, "duration_min": 2},
            ],
        },
        "files": {
            "/apps/batch/sales/logs/load_sales_daily.log": (
                "2026-12-13 02:00:04 INFO  load_sales_daily.sh started (CAWA job CLIENT1_SALES_DAILY_LOAD)\n"
                "2026-12-13 02:00:04 INFO  business date = 2026-12-12\n"
                "2026-12-13 02:00:05 INFO  checking inbound file /data/inbound/sales/sales_20261212.dat\n"
                "2026-12-13 02:00:41 ERROR input file /data/inbound/sales/sales_20261212.dat not found after 3 checks\n"
                "2026-12-13 02:00:41 ERROR aborting before Teradata load step; exit code 12\n"
            ),
            "/apps/batch/sales/logs/vendor_sftp_pull.log": (
                "2026-12-13 01:30:02 INFO  vendor_sftp_pull.sh started (CAWA job VENDOR_SFTP_PULL)\n"
                "2026-12-13 01:30:03 INFO  connecting to sftp.vendor-pos.example.com\n"
                "2026-12-13 01:30:05 INFO  remote /outbound/client1/: sales_20261211.dat (already pulled)\n"
                "2026-12-13 01:30:05 WARN  remote file sales_20261212.dat not present yet\n"
                "2026-12-13 01:30:05 INFO  0 files transferred\n"
                "2026-12-13 01:30:05 INFO  finished, exit code 0\n"
            ),
            "/apps/batch/sales/bin/vendor_sftp_pull.sh": (
                "#!/bin/ksh\n"
                "# Pull the vendor POS sales extract for the previous business date.\n"
                "FILE=sales_$(date -d yesterday +%Y%m%d).dat\n"
                "count=$(sftp_get \"$VENDOR_HOST:/outbound/client1/$FILE\" /data/inbound/sales/)\n"
                "log INFO \"$count files transferred\"\n"
                "exit 0   # NOTE: always exits 0, even when nothing was transferred\n"
            ),
            "/apps/batch/sales/bin/load_sales_daily.sh": (
                "#!/bin/ksh\n"
                "FILE=/data/inbound/sales/sales_$(date -d yesterday +%Y%m%d).dat\n"
                "wait_for_file \"$FILE\" 3 || { log ERROR \"input file $FILE not found after 3 checks\"; exit 12; }\n"
                "bteq < /apps/batch/sales/sql/load_sales_daily.bteq || exit 8\n"
            ),
            "/data/inbound/sales/sales_20261210.dat": "<binary, 47,902,113 bytes>",
            "/data/inbound/sales/sales_20261211.dat": "<binary, 48,340,556 bytes>",
        },
        "rerun": {
            "VENDOR_SFTP_PULL": {
                "succeeds": True,
                "creates": {"/data/inbound/sales/sales_20261212.dat": "<binary, 48,112,907 bytes>"},
                "log_ok": "INFO  remote file sales_20261212.dat found\n{ts} INFO  1 files transferred (48,112,907 bytes)\n{ts} INFO  finished, exit code 0",
            },
            "CLIENT1_SALES_DAILY_LOAD": {
                "succeeds": True,
                "requires_file": "/data/inbound/sales/sales_20261212.dat",
                "log_ok": "INFO  inbound file found; loaded 1,204,331 rows into EDW_SALES.SALES_DAILY\n{ts} INFO  finished, exit code 0",
                "log_fail": "ERROR input file /data/inbound/sales/sales_20261212.dat not found after 3 checks\n{ts} ERROR exit code 12",
            },
        },
        "td_users": {},
        "td_tables": {},
    },
    "td-deadlock": {
        "title": "Inventory merge aborted by a Teradata deadlock",
        "incident": {
            "incident_id": "INC0048377",
            "short_description": "CAWA job INV_POSITION_MERGE failed (exit 8)",
            "priority": "P2",
            "state": "New",
            "opened_at": "2026-12-13 02:17:45",
            "assignment_group": "ServiceProvider2-L2",
            "job_name": "INV_POSITION_MERGE",
            "work_notes": [],
        },
        "jobs": {
            "INV_POSITION_MERGE": {
                "status": "FAILED", "exit_code": 8, "agent_host": "tdunix01",
                "schedule": "daily 02:15", "last_start": "2026-12-13 02:15:02",
                "last_end": "2026-12-13 02:17:16",
                "predecessors": ["INV_DELTA_STAGE"], "successors": ["INV_REPLEN_EXPORT"],
                "script": "/apps/batch/inventory/bin/inv_position_merge.sh",
                "log_path": "/apps/batch/inventory/logs/inv_position_merge.log",
            },
            "INV_DELTA_STAGE": {
                "status": "COMPLETED", "exit_code": 0, "agent_host": "tdunix01",
                "schedule": "daily 01:45", "last_start": "2026-12-13 01:45:01",
                "last_end": "2026-12-13 02:03:37",
                "predecessors": [], "successors": ["INV_POSITION_MERGE"],
                "script": "/apps/batch/inventory/bin/inv_delta_stage.sh",
                "log_path": "/apps/batch/inventory/logs/inv_delta_stage.log",
            },
            "INV_REPLEN_EXPORT": {
                "status": "WAITING", "exit_code": None, "agent_host": "tdunix01",
                "schedule": "after INV_POSITION_MERGE", "last_start": None, "last_end": None,
                "predecessors": ["INV_POSITION_MERGE"], "successors": [],
                "script": "/apps/batch/inventory/bin/inv_replen_export.sh",
                "log_path": "/apps/batch/inventory/logs/inv_replen_export.log",
            },
        },
        "history": {
            "INV_POSITION_MERGE": [
                {"date": "2026-12-13", "status": "FAILED", "exit_code": 8, "duration_min": 2},
                {"date": "2026-12-12", "status": "COMPLETED", "exit_code": 0, "duration_min": 9},
                {"date": "2026-12-11", "status": "COMPLETED", "exit_code": 0, "duration_min": 9},
                {"date": "2026-12-10", "status": "COMPLETED", "exit_code": 0, "duration_min": 8},
            ],
        },
        "files": {
            "/apps/batch/inventory/logs/inv_position_merge.log": (
                "2026-12-13 02:15:02 INFO  inv_position_merge.sh started (CAWA job INV_POSITION_MERGE)\n"
                "2026-12-13 02:15:03 INFO  bteq < /apps/batch/inventory/sql/inv_position_merge.bteq\n"
                " .LOGON tdprod/ETL_BATCH_USR,\n"
                " *** Logon successfully completed.\n"
                " MERGE INTO EDW_INV.INV_POSITION tgt USING STG_INV.INV_POSITION_DELTA src\n"
                "   ON tgt.sku_id = src.sku_id AND tgt.store_id = src.store_id ...\n"
                " *** Failure 2631 Transaction ABORTed due to Deadlock.\n"
                "                Statement# 1, Info =0\n"
                " *** Total elapsed time was 2 minutes and 11 seconds.\n"
                "2026-12-13 02:17:16 ERROR bteq returned 8; exit code 8\n"
            ),
            "/apps/batch/inventory/logs/inv_delta_stage.log": (
                "2026-12-13 01:45:01 INFO  inv_delta_stage.sh started\n"
                "2026-12-13 02:03:37 INFO  staged 3,882,104 rows into STG_INV.INV_POSITION_DELTA; exit code 0\n"
            ),
        },
        "rerun": {
            "INV_POSITION_MERGE": {
                "succeeds": True,
                "log_ok": "INFO  MERGE completed. 3,882,104 rows processed (311,870 inserted, 3,570,234 updated)\n{ts} INFO  finished, exit code 0",
            },
        },
        "td_users": {
            "ETL_BATCH_USR": {
                "active_sessions": [],
                "spool_gb": {"current": 0.4, "peak_last_24h": 41.2, "limit": 500},
                "recent_lock_conflicts": [
                    {
                        "time": "2026-12-13 02:17:14",
                        "table": "EDW_INV.INV_POSITION",
                        "lock_requested": "WRITE",
                        "blocker_user": "ETL_BACKFILL_USR",
                        "blocker_job": "INV_ADHOC_BACKFILL (ad-hoc, not on the nightly schedule)",
                        "blocker_session_ended": "2026-12-13 02:31:40",
                        "blocker_active": False,
                    }
                ],
            },
        },
        "td_tables": {
            "EDW_INV.INV_POSITION": {
                "row_count": 212_450_118, "stats_last_collected": "2026-12-07",
                "row_count_at_last_stats": 211_903_554, "skew_pct": 2,
            },
        },
    },
    "td-spool": {
        "title": "Store traffic aggregation runs out of Teradata spool",
        "incident": {
            "incident_id": "INC0048402",
            "short_description": "CAWA job STORE_TRAFFIC_AGG failed (exit 8)",
            "priority": "P2",
            "state": "New",
            "opened_at": "2026-12-13 03:22:30",
            "assignment_group": "ServiceProvider2-L2",
            "job_name": "STORE_TRAFFIC_AGG",
            "work_notes": [],
        },
        "jobs": {
            "STORE_TRAFFIC_AGG": {
                "status": "FAILED", "exit_code": 8, "agent_host": "tdunix01",
                "schedule": "daily 02:30", "last_start": "2026-12-13 02:30:03",
                "last_end": "2026-12-13 03:22:02",
                "predecessors": [], "successors": ["STORE_TRAFFIC_DASH_EXTRACT"],
                "script": "/apps/batch/store/bin/store_traffic_agg.sh",
                "log_path": "/apps/batch/store/logs/store_traffic_agg.log",
            },
            "STORE_TRAFFIC_DASH_EXTRACT": {
                "status": "WAITING", "exit_code": None, "agent_host": "tdunix01",
                "schedule": "after STORE_TRAFFIC_AGG", "last_start": None, "last_end": None,
                "predecessors": ["STORE_TRAFFIC_AGG"], "successors": [],
                "script": "/apps/batch/store/bin/store_traffic_dash_extract.sh",
                "log_path": "/apps/batch/store/logs/store_traffic_dash_extract.log",
            },
        },
        "history": {
            "STORE_TRAFFIC_AGG": [
                {"date": "2026-12-13", "status": "FAILED", "exit_code": 8, "duration_min": 52},
                {"date": "2026-12-12", "status": "COMPLETED", "exit_code": 0, "duration_min": 44},
                {"date": "2026-12-11", "status": "COMPLETED", "exit_code": 0, "duration_min": 31},
                {"date": "2026-12-10", "status": "COMPLETED", "exit_code": 0, "duration_min": 22},
                {"date": "2026-12-09", "status": "COMPLETED", "exit_code": 0, "duration_min": 18},
            ],
        },
        "files": {
            "/apps/batch/store/logs/store_traffic_agg.log": (
                "2026-12-13 02:30:03 INFO  store_traffic_agg.sh started (CAWA job STORE_TRAFFIC_AGG)\n"
                "2026-12-13 02:30:04 INFO  bteq < /apps/batch/store/sql/store_traffic_agg.bteq\n"
                " .LOGON tdprod/ETL_BATCH_USR,\n"
                " *** Logon successfully completed.\n"
                " INSERT INTO EDW_STORE.STORE_TRAFFIC_DAILY\n"
                " SELECT s.region_id, e.store_id, e.event_date, COUNT(*)\n"
                " FROM EDW_STORE.TRAFFIC_EVENTS e JOIN EDW_STORE.DIM_STORE s ON e.store_id = s.store_id\n"
                " GROUP BY 1,2,3;\n"
                " *** Failure 2646 No more spool space in ETL_BATCH_USR.\n"
                "                Statement# 1, Info =0\n"
                " *** Total elapsed time was 51 minutes and 48 seconds.\n"
                "2026-12-13 03:22:02 ERROR bteq returned 8; exit code 8\n"
            ),
        },
        "rerun": {
            "STORE_TRAFFIC_AGG": {
                "succeeds": False,
                "log_fail": "ERROR *** Failure 2646 No more spool space in ETL_BATCH_USR.\n{ts} ERROR bteq returned 8; exit code 8",
            },
        },
        "td_users": {
            "ETL_BATCH_USR": {
                "active_sessions": [],
                "spool_gb": {"current": 0.2, "peak_last_24h": 498.7, "limit": 500},
                "recent_lock_conflicts": [],
            },
        },
        "td_tables": {
            "EDW_STORE.TRAFFIC_EVENTS": {
                "row_count": 4_310_662_907, "stats_last_collected": "2026-10-02",
                "row_count_at_last_stats": 1_390_118_442, "skew_pct": 4,
                "note": "Row count has grown 3.1x since statistics were last collected (holiday traffic).",
            },
            "EDW_STORE.DIM_STORE": {
                "row_count": 3_512, "stats_last_collected": "2026-11-30",
                "row_count_at_last_stats": 3_509, "skew_pct": 0,
            },
        },
    },
}


class NotFound(Exception):
    pass


class Environment:
    """One scenario's mutable world."""

    def __init__(self, scenario: str):
        if scenario not in SCENARIOS:
            raise KeyError(scenario)
        data = copy.deepcopy(SCENARIOS[scenario])
        self.scenario = scenario
        self.title = data["title"]
        self.incident = data["incident"]
        self.jobs = data["jobs"]
        self.history = data["history"]
        self.files = data["files"]
        self.td_users = data["td_users"]
        self.td_tables = data["td_tables"]
        self._rerun = data["rerun"]
        self._clock = 2 * 3600 + 40 * 60  # simulated "now": 02:40:00, then 03:40 for td-spool
        if scenario == "td-spool":
            self._clock += 3600

    def _now(self) -> str:
        self._clock += 45
        h, rem = divmod(self._clock, 3600)
        m, s = divmod(rem, 60)
        return "2026-12-13 %02d:%02d:%02d" % (h, m, s)

    # ---- CAWA ----
    def get_job(self, name: str) -> dict:
        if name not in self.jobs:
            raise NotFound("CAWA: no job named %r. Known jobs: %s" % (name, ", ".join(sorted(self.jobs))))
        return dict(job_name=name, **self.jobs[name])

    def get_job_history(self, name: str) -> list:
        self.get_job(name)
        return self.history.get(name, [])

    def rerun_job(self, name: str) -> dict:
        job = self.get_job(name)
        rule = self._rerun.get(name, {"succeeds": True, "log_ok": "INFO  finished, exit code 0"})
        need = rule.get("requires_file")
        ok = bool(rule.get("succeeds", True)) and (need is None or need in self.files)
        start, end = self._now(), self._now()
        real = self.jobs[name]
        failed_code = real["exit_code"] or 1
        real.update(status="COMPLETED" if ok else "FAILED", exit_code=0 if ok else failed_code,
                    last_start=start, last_end=end)
        self.history.setdefault(name, []).insert(
            0, {"date": "2026-12-13", "status": real["status"], "exit_code": real["exit_code"],
                "duration_min": 1, "note": "manual re-run"})
        line = rule.get("log_ok" if ok else "log_fail", "")
        path = job["log_path"]
        self.files[path] = self.files.get(path, "") + (
            "%s INFO  --- re-run requested via CAWA REST API ---\n%s %s\n"
            % (start, end, line.replace("{ts}", end)))
        if ok:
            self.files.update(rule.get("creates", {}))
            for succ in real["successors"]:
                if self.jobs[succ]["status"] == "WAITING":
                    self.jobs[succ]["status"] = "READY (predecessor satisfied)"
        return {"job_name": name, "status": real["status"], "exit_code": real["exit_code"],
                "start": start, "end": end}

    # ---- Unix ----
    def read_file(self, path: str) -> str:
        if path not in self.files:
            raise NotFound("No such file: %s" % path)
        return self.files[path]

    def list_dir(self, path: str) -> list:
        path = path.rstrip("/") or "/"
        entries = set()
        for f in self.files:
            if f.startswith(path + "/"):
                rest = f[len(path) + 1:]
                entries.add(rest.split("/")[0] + ("/" if "/" in rest else ""))
        if not entries:
            raise NotFound("No such directory: %s" % path)
        return sorted(entries)

    # ---- Teradata ----
    def explain_error(self, code: str) -> dict:
        code = str(code).strip()
        if code not in TERADATA_ERRORS:
            raise NotFound("No reference entry for Teradata error %s" % code)
        return dict(error_code=code, **TERADATA_ERRORS[code])

    def user_status(self, user: str) -> dict:
        key = user.upper()
        if key not in self.td_users:
            raise NotFound("Teradata: no such user %s" % user)
        return dict(username=key, **self.td_users[key])

    def table_info(self, table: str) -> dict:
        key = table.upper()
        if key not in self.td_tables:
            raise NotFound("Teradata: no such table %s" % table)
        return dict(table=key, **self.td_tables[key])

    # ---- ServiceNow / KB ----
    def get_incident(self, incident_id: str) -> dict:
        if incident_id != self.incident["incident_id"]:
            raise NotFound("ServiceNow: no incident %s" % incident_id)
        return self.incident

    def update_incident(self, incident_id: str, work_note: str, state=None, assignment_group=None) -> dict:
        inc = self.get_incident(incident_id)
        inc["work_notes"].append({"at": self._now(), "by": "oncall-agent", "note": work_note})
        if state:
            inc["state"] = state
        if assignment_group:
            inc["assignment_group"] = assignment_group
        return {"incident_id": incident_id, "state": inc["state"],
                "assignment_group": inc["assignment_group"], "work_notes": len(inc["work_notes"])}

    def search_runbooks(self, query: str) -> list:
        words = [w for w in query.lower().replace(":", " ").split() if len(w) > 2]
        scored = []
        for rb in RUNBOOKS:
            hay = " ".join([rb["title"], rb["applies_to"], " ".join(rb["keywords"])]).lower()
            score = sum(1 for w in words if w in hay)
            if score:
                scored.append((score, rb))
        scored.sort(key=lambda x: -x[0])
        return [rb for _, rb in scored[:2]]


def dirname(path: str) -> str:
    return posixpath.dirname(path)
