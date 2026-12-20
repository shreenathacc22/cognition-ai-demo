# Cognition AI Demo — Devin OnCall for Retail Batch Operations

A self-contained demonstration of AI-driven batch incident investigation, built around
three synthetic production incidents. No real schedulers, databases, or credentials
are required — everything runs locally on synthetic, fixed records.

## Folder structure

```
Cognition-ai-demo/
├── README.md                 ← you are here
├── docs/                     ← source documents
│   ├── Devin_Batch_Runbook.md        MacBook lab + enterprise pilot runbook
│   ├── Devin_Batch_Investigation.pdf Investigation reference
│   └── background.txt                Pilot situation brief
├── lab/                      ← browser lab (from runbook Appendix A)
│   └── batch_lab.py                  Dashboard + 9 JSON evidence endpoints
├── oncall/                   ← local OnCall-style agent (Python package)
│   ├── cli.py                        Entry point
│   ├── mock_env.py                   Simulated batch estate (3 scenario worlds)
│   ├── tools.py                      Tool catalogue + permission Gateway
│   ├── offline_engine.py             Rule-based investigation (no LLM needed)
│   └── claude_engine.py              LLM-driven investigation (Anthropic SDK)
├── audit/                    ← JSONL audit logs, one per run
├── presentation/             ← pilot presentation deck (.pptx)
├── pyproject.toml
└── uv.lock
```

## Part 1 — Browser lab (`lab/batch_lab.py`)

Three incident cards (INC-101, INC-102, INC-103), each with CAWA, Unix, and
Teradata evidence endpoints. Requires only Python 3.9+.

```bash
python3 lab/batch_lab.py
# open http://127.0.0.1:8765/
```

Verify all nine endpoints:

```bash
curl -fsS http://127.0.0.1:8765/cawa/102
curl -fsS http://127.0.0.1:8765/unix/102
curl -fsS http://127.0.0.1:8765/teradata/102
```

| Case | Failure mode | Expected finding |
|---|---|---|
| INC-101 | Input file missing | `/inbound/sales.csv` absent at launch; feed owner verifies delivery |
| INC-102 | Database lock wait | Q42 timed out behind Q39 on `sales_stage`; DBA reviews Q39 |
| INC-103 | Event name mismatch | Scheduler waits on `FEED_RDY`, feed published `FEED_READY` |

Stop the server with `Ctrl+C`.

## Part 2 — OnCall agent (`oncall/`)

A deeper simulation: the agent investigates incidents through permission-gated
tools (read / note / action tiers), writes incident notes, and records every
tool call in an audit log. Three scenarios:

| Scenario | Root cause |
|---|---|
| `missing-file` | `VENDOR_SFTP_PULL` always-exits-0 defect masks a failed transfer |
| `td-deadlock` | Teradata 2631 deadlock on `CLIENT1_SALES_DAILY_LOAD` |
| `td-spool` | Teradata 2646 spool exhaustion from stale statistics |

Run with the built-in rule-based engine (no network or credentials needed):

```bash
uv run python -m oncall                                  # list scenarios
uv run python -m oncall td-deadlock --engine offline --mode read-only
```

Run with the Claude-driven engine (requires Anthropic credentials —
`ant auth login`, or set `ANTHROPIC_API_KEY`):

```bash
uv run python -m oncall td-deadlock --engine claude --mode read-only
uv run python -m oncall td-deadlock --engine claude --mode remediate   # action tier, human approval per action
```

Every run writes a JSONL audit trail to `audit/`.

## Part 3 — Presentations

Two companion decks in `presentation/` (both open in Keynote on macOS,
PowerPoint on Windows, and Google Slides):

| Deck | Audience | Contents |
|---|---|---|
| `Devin_OnCall_Pilot.pptx` | Pilot stakeholders | Problem, Devin workflow, demo highlights, enterprise architecture, access owners, pilot plan, the ask |
| `Devin_OnCall_Setup_Walkthrough.pptx` | Technical team | Install-vs-integrate answer, component map, step-by-step environment setup (steps 1–8), end-to-end demo flow, troubleshooting, 10-minute demo script |

To rebuild after edits: `node build_deck.js` / `node build_setup_deck.js`
(requires `pptxgenjs`, `react-icons`, `react`, `react-dom`, `sharp`).

> Note: no Cognition software is installed in this demo. The lab and agent
> *simulate* the systems Devin OnCall would investigate. The only optional
> Cognition install is Devin CLI (`brew install --cask devin-cli`, runbook §3),
> which was not performed here; enterprise Devin OnCall is an integration,
> not a local install.
