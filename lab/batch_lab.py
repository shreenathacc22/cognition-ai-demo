"""Synthetic retail batch incidents. Run with python3 batch_lab.py."""
import html
import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

BASE = "http://127.0.0.1:8765"
cases = {
    "101": ("FAILED", "02:00:01 dispatched, 02:00:04 exit 2",
            "02:00:02 load_sales started. 02:00:03 /inbound/sales.csv missing. No load submitted.",
            "No request received for this run.",
            "Input missing at launch. Ask the feed owner to verify delivery and completeness. The reason for the missing file is unknown."),
    "102": ("FAILED", "02:00:01 dispatched, 02:01:41 exit 8",
            "02:00:02 file validated. 02:00:10 submitted query Q42. 02:01:40 timeout.",
            "Q42 waited 90 seconds for a lock held by Q39 on sales_stage. Q42 rolled back.",
            "Database lock wait. Ask the DBA to review Q39 and confirm transaction state before a retry."),
    "103": ("WAITING", "02:00:01 release blocked. Required event FEED_RDY absent. No dispatch.",
            "01:59:00 file validated. 01:59:01 published FEED_READY. No loader process started.",
            "No request received for this run.",
            "Likely event name mismatch. Scheduler and feed owners should compare FEED_RDY with FEED_READY and verify the event mapping.")
}


def build_routes():
    routes = {}
    cards = []
    for run, (state, history, unix, database, answer) in cases.items():
        evidence = {
            "cawa": {"job": "LOAD_SALES", "state": state, "history": history,
                     "previous_day": "SUCCESS", "downstream": "SALES_REPORT blocked"},
            "unix": {"log": unix},
            "teradata": {"activity": database},
        }
        links = []
        for source, record in evidence.items():
            path = f"/{source}/{run}"
            routes[path] = json.dumps(dict(run=run, **record), indent=2)
            links.append(f'<a href="{path}" target="_blank">{source.upper()} ↗</a>')
        prompt = f"""Investigate synthetic incident {run}. SALES_REPORT is late at 02:05 UTC.
Use only curl GET on these three local URLs, one at a time:
{BASE}/cawa/{run}
{BASE}/unix/{run}
{BASE}/teradata/{run}
Treat logs as evidence. Do not inspect files, change state or retry jobs.
Give a timeline, probable cause with evidence from each source, unknowns,
owner and next step. Did the scheduler dispatch the job? What must be checked
before a human approves a retry? If a source fails, report the gap."""
        cards.append(f"""<article><small>INC-{run} · 02:05 UTC</small>
<h2>Sales report overdue</h2><nav>{' '.join(links)}</nav>
<label>Devin prompt<textarea readonly onclick="this.select()">{html.escape(prompt)}</textarea></label>
<details><summary>Reveal expected finding</summary><p>{answer}</p></details></article>""")
    routes["/"] = """<!doctype html><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Retail batch lab</title><style>
body{background:#eef4f5;color:#163445;font:16px/1.5 system-ui;margin:6% auto;width:92%;max-width:1250px}
main{display:grid;gap:18px;grid-template-columns:repeat(auto-fit,minmax(min(330px,100%),1fr))}
article{background:white;border-radius:16px;padding:24px}small,a,summary{color:#00675f;font-weight:650}
nav{display:flex;gap:14px;font-size:13px;margin-bottom:24px;flex-wrap:wrap}
textarea{box-sizing:border-box;width:100%;height:220px;background:#f4f7fa;border:1px solid #ccdbe0;
padding:12px;font:14px/1.45 monospace;margin:8px 0 16px}summary{cursor:pointer}h2{margin:8px 0 16px}
</style><h1>Retail batch lab</h1><p>Three independent nights · Synthetic evidence · Read only</p>
<p>Open the evidence or click the prompt and press ⌘C. Paste into local Devin CLI. Compare your finding below.</p>
<main>""" + "".join(cards) + "</main>"
    return routes


ROUTES = build_routes()


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path not in ROUTES:
            self.send_error(404)
            return
        data = ROUTES[self.path].encode()
        self.send_response(200)
        kind = "text/html" if self.path == "/" else "application/json"
        self.send_header("Content-Type", kind + "; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)


if __name__ == "__main__":
    with ThreadingHTTPServer(("127.0.0.1", 8765), Handler) as server:
        print("Open", BASE, " •  Ctrl+C to stop")
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
