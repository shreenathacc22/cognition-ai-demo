"""Command line entry point:  python -m oncall <scenario> [--mode ...] [--engine ...]"""
from __future__ import annotations

import argparse
import datetime
import json
import os
import sys

from . import offline_engine
from .mock_env import SCENARIOS, Environment
from .tools import ACTION, Gateway


class Console:
    def __init__(self, verbose: bool):
        self.verbose = verbose
        self.color = sys.stdout.isatty() and not os.environ.get("NO_COLOR")

    def _c(self, code: str, text: str) -> str:
        return "\033[%sm%s\033[0m" % (code, text) if self.color else text

    def banner(self, text: str):
        print(self._c("1", text))

    def phase(self, n: int, name: str, detail: str):
        print("\n" + self._c("1;36", "[%d/7] %s" % (n, name)) + self._c("2", "  " + detail))

    def say(self, text: str):
        print(text)

    def thinking(self, text: str):
        print(self._c("2", "  (reasoning) " + text.strip().replace("\n", "\n              ")))

    def tool_call(self, name: str, args, tier: str):
        tag = {"action": self._c("1;31", "ACTION"), "note": self._c("33", "note  ")}.get(tier, self._c("32", "read  "))
        shown = dict(args) if isinstance(args, dict) else {"input": args}
        if not self.verbose and "work_note" in shown:
            shown["work_note"] = shown["work_note"].split("\n")[0][:70] + "..."
        print("  %s %s %s" % (tag, name, self._c("2", json.dumps(shown))))

    def tool_result(self, text: str, is_error: bool):
        lines = text.strip().split("\n")
        if is_error:
            print("         " + self._c("31", lines[0]))
        elif self.verbose:
            for line in lines:
                print("         " + self._c("2", line))
        else:
            flat = " ".join(l.strip() for l in lines)
            print("         " + self._c("2", flat[:150] + ("..." if len(flat) > 150 else "")))


def make_approver(ui: Console, auto_yes: bool):
    def approve(name: str, args: dict) -> bool:
        print("\n  " + ui._c("1;33", "APPROVAL REQUIRED") + "  %s on %s" % (name, args.get("job_name", "?")))
        print("  Justification: %s" % args.get("justification", "(none given)"))
        if auto_yes:
            print("  -> approved automatically (--yes)")
            return True
        if not sys.stdin.isatty():
            print("  -> declined: no terminal to ask on. Re-run with --yes to pre-approve.")
            return False
        return input("  Approve? [y/N] ").strip().lower() in ("y", "yes")
    return approve


def pick_engine(requested: str) -> str:
    if requested != "auto":
        return requested
    try:
        import anthropic  # noqa: F401
    except ImportError:
        return "offline"
    has_creds = (os.environ.get("ANTHROPIC_API_KEY") or os.environ.get("ANTHROPIC_AUTH_TOKEN")
                 or os.path.isdir(os.path.expanduser("~/.config/anthropic")))
    return "claude" if has_creds else "offline"


def main(argv=None) -> int:
    p = argparse.ArgumentParser(
        prog="python -m oncall",
        description="On-call batch failure agent demo, running against a simulated "
                    "CAWA / Unix / Teradata / ServiceNow estate.")
    p.add_argument("scenario", nargs="?", help="scenario name (omit to list them)")
    p.add_argument("--mode", choices=["read-only", "remediate"], default="read-only",
                   help="read-only: diagnose and recommend (default). remediate: also run "
                        "runbook-approved actions after human approval.")
    p.add_argument("--engine", choices=["auto", "claude", "offline"], default="auto",
                   help="claude: LLM agent. offline: fixed playbook, no network. "
                        "auto: claude when the SDK and credentials are present.")
    p.add_argument("--model", default=None, help="Claude model ID (claude engine only)")
    p.add_argument("--yes", action="store_true", help="pre-approve every action (unattended demo)")
    p.add_argument("--verbose", action="store_true", help="print full tool results")
    args = p.parse_args(argv)

    if not args.scenario:
        print("Scenarios:")
        for name, s in SCENARIOS.items():
            print("  %-14s %s" % (name, s["title"]))
        print("\nRun one:  python -m oncall missing-file --mode remediate")
        return 0
    if args.scenario not in SCENARIOS:
        print("Unknown scenario %r. Choose from: %s" % (args.scenario, ", ".join(SCENARIOS)))
        return 2

    ui = Console(args.verbose)
    env = Environment(args.scenario)
    gw = Gateway(env, args.mode, make_approver(ui, args.yes), ui)
    engine = pick_engine(args.engine)

    ui.banner("On-call agent demo  |  scenario: %s  |  mode: %s  |  engine: %s"
              % (args.scenario, args.mode, engine))
    print("Simulated systems only. Nothing real is contacted%s."
          % (" except the Claude API" if engine == "claude" else ""))

    code = 0
    if engine == "claude":
        try:
            import anthropic
        except ImportError:
            print("The claude engine needs the Anthropic SDK:  uv run python -m oncall ...  "
                  "(or pip install anthropic)")
            return 2
        from . import claude_engine
        try:
            report = claude_engine.run(env, gw, ui, args.model or claude_engine.DEFAULT_MODEL)
        except (anthropic.AuthenticationError, anthropic.PermissionDeniedError) as e:
            report, code = "%s\n(%s)" % (claude_engine.credentials_hint(), e), 1
        except anthropic.RateLimitError:
            report, code = "Rate limited by the Claude API after retries. Try again shortly.", 1
        except anthropic.APIStatusError as e:
            report, code = "Claude API error %s: %s" % (e.status_code, e.message), 1
        except anthropic.APIConnectionError:
            report, code = "Could not reach the Claude API. Check the network, or use --engine offline.", 1
        except anthropic.AnthropicError as e:  # e.g. no credentials found at all
            report, code = "%s\n(%s)" % (claude_engine.credentials_hint(), e), 1
    else:
        report = offline_engine.run(env, gw, ui)

    print()
    ui.banner("=== REPORT ===")
    print(report)

    actions = gw.actions_taken()
    os.makedirs("audit", exist_ok=True)
    stamp = datetime.datetime.now().strftime("%Y%m%d-%H%M%S")
    path = os.path.join("audit", "%s-%s-%s.jsonl" % (args.scenario, engine, stamp))
    gw.save_audit(path, {"scenario": args.scenario, "mode": args.mode, "engine": engine})
    print()
    print("Audit: %d tool calls (%d action attempts: %s). Log: %s" % (
        len(gw.audit), len(actions),
        ", ".join("%s %s -> %s" % (a["tool"], a["input"].get("job_name"), a["approval"]) for a in actions) or "none",
        path))
    assert all(a["approval"] for a in gw.audit if a["tier"] == ACTION)
    return code


if __name__ == "__main__":
    sys.exit(main())
