/* Build Devin_OnCall_Setup_Walkthrough.pptx — run with: node build_setup_deck.js */
const pptxgen = require("pptxgenjs");
const React = require("react");
const ReactDOMServer = require("react-dom/server");
const sharp = require("sharp");
const Fi = require("react-icons/fi");

const COL = {
  navy: "14213D", navy2: "1D2B50", ink: "1F2430", white: "FFFFFF",
  light: "EDF1F7", lightTeal: "E2F0EF", teal: "0E7C7B", coral: "E4572E",
  amber: "F4A259", steel: "4A6FA5", ice: "CADCFC", gray: "5A6472", line: "D4DBE5",
};

const THEME = {
  name: "Devin OnCall Setup Walkthrough",
  headFontFace: "Cambria",
  bodyFontFace: "Calibri",
  colors: {
    dk1: COL.ink, lt1: COL.white, dk2: COL.navy, lt2: COL.light,
    accent1: COL.teal, accent2: COL.coral, accent3: COL.amber,
    accent4: COL.steel, accent5: "7FA99B", accent6: "6D2E46",
    hlink: COL.teal, folHlink: "6D2E46",
  },
};

const iconCache = {};
async function icon(name, color, size = 256) {
  const key = name + "_" + color;
  if (iconCache[key]) return iconCache[key];
  let svg = ReactDOMServer.renderToStaticMarkup(React.createElement(Fi[name], { size }));
  svg = svg.replace(/currentColor/g, "#" + color);
  const buf = await sharp(Buffer.from(svg), { density: 300 }).resize(size, size).png().toBuffer();
  iconCache[key] = "image/png;base64," + buf.toString("base64");
  return iconCache[key];
}

function iconCircle(slide, data, x, y, d, circleFill) {
  slide.addShape("ellipse", { x, y, w: d, h: d, fill: { color: circleFill }, line: { type: "none" } });
  const pad = d * 0.26;
  slide.addImage({ data, x: x + pad, y: y + pad, w: d - 2 * pad, h: d - 2 * pad });
}

// code block: lines = [text, kind] where kind: cmd | out | comment
function codeBlock(s, x, y, w, h, lines, fontSize = 12.5) {
  s.addShape("roundRect", { x, y, w, h, rectRadius: 0.1, fill: { color: COL.navy }, line: { type: "none" } });
  const runs = [];
  lines.forEach(([text, kind], i) => {
    const last = i === lines.length - 1;
    if (kind === "cmd") {
      runs.push({ text: "$ ", options: { color: COL.amber, breakLine: false } });
      runs.push({ text, options: { color: COL.white, breakLine: !last } });
    } else if (kind === "comment") {
      runs.push({ text, options: { color: "8CA0B8", italic: true, breakLine: !last } });
    } else {
      runs.push({ text, options: { color: COL.ice, breakLine: !last } });
    }
  });
  s.addText(runs, {
    x: x + 0.25, y: y + 0.15, w: w - 0.5, h: h - 0.3,
    fontFace: "Courier New", fontSize, valign: "top", margin: 0, isTextBox: true, lineSpacingMultiple: 1.15,
  });
}

async function main() {
  const pres = new pptxgen();
  pres.layout = "LAYOUT_WIDE";
  pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
  pres.author = "Cognition AI Demo";
  pres.title = "Devin OnCall Demo — Setup Walkthrough";

  pres.defineSlideMaster({ title: "DARK", background: { color: COL.navy } });
  pres.defineSlideMaster({
    title: "CONTENT",
    background: { color: COL.white },
    objects: [
      { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.32, w: 12.1, h: 0.8, fontSize: 28, bold: true, color: COL.navy, margin: 0, align: "left" }, text: "Title" } },
      { text: { text: "Demo Setup Walkthrough — Devin OnCall Pilot", options: { x: 0.6, y: 7.14, w: 6, h: 0.28, fontSize: 10, color: COL.gray, margin: 0, isTextBox: true } } },
    ],
    slideNumber: { x: 12.55, y: 7.14, w: 0.5, h: 0.28, fontSize: 10, color: COL.gray },
  });

  // ============================================================ Orientation
  pres.addSection({ title: "Orientation" });

  // ---- 1. Title ----
  {
    const s = pres.addSlide({ masterName: "DARK", sectionTitle: "Orientation" });
    s.addText("TECHNICAL WALKTHROUGH — COMPANION TO THE PILOT DECK", {
      x: 0.8, y: 1.7, w: 10, h: 0.4, fontSize: 14, bold: true, color: COL.amber, charSpacing: 3, margin: 0, isTextBox: true,
    });
    s.addText("Demo Environment — Setup & Flow", {
      x: 0.8, y: 2.15, w: 9.0, h: 1.0, fontSize: 36, bold: true, color: COL.white, margin: 0, isTextBox: true,
    });
    s.addText("What was installed, what was simulated, what gets integrated — and every step to build and run the demo, in order.", {
      x: 0.8, y: 3.35, w: 8.6, h: 0.95, fontSize: 18, color: COL.ice, margin: 0, isTextBox: true,
    });
    s.addShape("ellipse", { x: 10.0, y: 1.5, w: 2.6, h: 2.6, fill: { color: COL.navy2 }, line: { type: "none" } });
    iconCircle(s, await icon("FiTool", COL.white), 10.6, 2.1, 1.4, COL.teal);
    const chips = [
      [await icon("FiX", COL.white), COL.coral, "No Cognition software installed"],
      [await icon("FiCpu", COL.white), COL.teal, "Workflow simulated locally"],
      [await icon("FiShield", COL.white), COL.teal, "Synthetic data · loopback only"],
    ];
    let cx = 0.8;
    for (const [data, fill, label] of chips) {
      s.addShape("roundRect", { x: cx, y: 5.9, w: 3.75, h: 0.65, rectRadius: 0.32, fill: { color: COL.navy2 }, line: { type: "none" } });
      iconCircle(s, data, cx + 0.14, 5.99, 0.47, fill);
      s.addText(label, { x: cx + 0.72, y: 5.9, w: 2.98, h: 0.65, fontSize: 12.5, color: COL.ice, valign: "middle", margin: 0, isTextBox: true });
      cx += 3.95;
    }
    s.addNotes("Technical companion to the stakeholder pilot deck. Audience: whoever has to rebuild or run this demo. Key message up front: nothing from Cognition is installed — the workflow is simulated.");
  }

  // ---- 2. Install vs integrate ----
  {
    const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Orientation" });
    s.addText("Did we install Cognition's product? No — we simulated it", { placeholder: "title" });
    const cards = [
      {
        ic: "FiX", accent: COL.coral, head: "Not installed",
        body: "No Devin, Devin CLI or Devin OnCall software runs anywhere in this demo. The runbook's live-AI step would install Devin CLI via Homebrew, but this Mac has neither Homebrew nor a Devin account — so that step was deliberately skipped.",
      },
      {
        ic: "FiCpu", accent: COL.teal, head: "Built instead — a faithful simulation",
        body: "lab/batch_lab.py reproduces the three systems Devin would query (CAWA, Unix, Teradata stubs with fixed synthetic records), and the oncall/ package is our own agent that mimics Devin OnCall's workflow: the same seven steps, permission tiers and audit trail.",
      },
    ];
    let x = 0.6;
    for (const c of cards) {
      s.addShape("roundRect", { x, y: 1.45, w: 6.05, h: 3.6, rectRadius: 0.12, fill: { color: COL.light }, line: { type: "none" } });
      iconCircle(s, await icon(c.ic, COL.white), x + 0.35, 1.8, 0.62, c.accent);
      s.addText(c.head, { x: x + 1.12, y: 1.8, w: 4.7, h: 0.62, fontSize: 17, bold: true, color: COL.navy, valign: "middle", margin: 0, isTextBox: true });
      s.addText(c.body, { x: x + 0.4, y: 2.65, w: 5.3, h: 2.25, fontSize: 14, color: COL.ink, margin: 0, isTextBox: true });
      x += 6.35;
    }
    s.addShape("roundRect", { x: 0.6, y: 5.3, w: 12.13, h: 1.35, rectRadius: 0.12, fill: { color: COL.navy }, line: { type: "none" } });
    iconCircle(s, await icon("FiLink", COL.white), 0.9, 5.65, 0.62, COL.amber);
    s.addText([
      { text: "In the enterprise, Devin OnCall is integrated, not installed.\n", options: { bold: true, fontSize: 15, color: COL.white } },
      { text: "It is a Cognition-hosted agent connected to your estate through approved APIs — CAWA REST, a scoped Unix log reader, optional Teradata diagnostics. Standing up that integration is exactly what the pilot decides.", options: { fontSize: 13, color: COL.ice } },
    ], { x: 1.7, y: 5.42, w: 10.85, h: 1.12, valign: "middle", margin: 0, isTextBox: true });
    s.addNotes("The direct answer to 'did you install or integrate': neither, locally — we simulated. Devin CLI would be the only local install (optional, skipped). Enterprise Devin OnCall is an integration project, which is the pilot's subject.");
  }

  // ---- 3. Component map ----
  {
    const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Orientation" });
    s.addText("What runs where — component map", { placeholder: "title" });
    const comps = [
      ["FiMonitor", COL.steel, "lab/batch_lab.py", "Browser lab",
        "HTTP server on 127.0.0.1:8765, Python standard library only. Serves the dashboard plus nine read-only JSON endpoints: CAWA, Unix and Teradata evidence for INC-101/102/103."],
      ["FiCpu", COL.teal, "oncall/", "Agent package",
        "CLI entry point, a simulated batch estate (mock_env.py), a tool catalogue behind a permission Gateway (tools.py), and two engines: rule-based offline, or Claude-driven via the Anthropic SDK."],
      ["FiFileText", COL.amber, "audit/  ·  docs/", "Evidence & records",
        "Every agent run appends a JSONL audit trail to audit/. The source documents — runbook, investigation PDF, pilot brief — live in docs/."],
    ];
    let x = 0.6;
    for (const [ic, accent, path, name, desc] of comps) {
      s.addShape("roundRect", { x, y: 1.5, w: 3.95, h: 4.1, rectRadius: 0.12, fill: { color: COL.light }, line: { type: "none" } });
      iconCircle(s, await icon(ic, COL.white), x + 0.3, 1.85, 0.62, accent);
      s.addText(path, { x: x + 1.05, y: 1.88, w: 2.8, h: 0.3, fontSize: 12, bold: true, fontFace: "Courier New", color: COL.gray, margin: 0, isTextBox: true });
      s.addText(name, { x: x + 1.05, y: 2.17, w: 2.7, h: 0.45, fontSize: 16.5, bold: true, color: COL.navy, margin: 0, isTextBox: true });
      s.addText(desc, { x: x + 0.3, y: 2.95, w: 3.35, h: 2.5, fontSize: 13, color: COL.ink, margin: 0, isTextBox: true });
      x += 4.09;
    }
    s.addShape("roundRect", { x: 0.6, y: 5.85, w: 12.13, h: 0.8, rectRadius: 0.1, fill: { color: COL.lightTeal }, line: { type: "none" } });
    s.addText([
      { text: "Two front doors, one estate:  ", options: { bold: true, color: COL.navy } },
      { text: "browser + curl talk to the lab server; the oncall CLI talks to the simulated estate through the Gateway. Both see the same three incidents.", options: { color: COL.ink } },
    ], { x: 0.9, y: 5.85, w: 11.6, h: 0.8, fontSize: 13.5, valign: "middle", margin: 0, isTextBox: true });
    s.addNotes("Orient the audience before the commands: three moving parts, all local. The lab is zero-dependency; the agent package is the richer simulation with guardrails.");
  }

  // ---- 4. Prerequisites ----
  {
    const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Orientation" });
    s.addText("Prerequisites — what this demo actually needs", { placeholder: "title" });
    const header = ["Tool", "Needed for", "Status on this machine"].map((t) => ({
      text: t, options: { bold: true, color: COL.white, fill: { color: COL.navy } },
    }));
    const rows = [
      ["macOS Terminal, browser, curl", "Launching the lab and inspecting evidence", "Built in — nothing to install"],
      ["Python 3.9+", "Running batch_lab.py (standard library only)", "System python3 — already present"],
      ["uv", "Python 3.12 + dependency management for oncall/", "Installed — one shell command"],
      ["Anthropic credentials", "Optional: the Claude-driven engine", "Not yet configured (ant auth login or API key)"],
      ["Homebrew + Devin CLI + Devin account", "Optional: live Cognition AI investigation", "Not installed — step skipped, demo unaffected"],
      ["Node.js + pptxgenjs", "Only to rebuild these two decks", "Used once, not needed for the demo"],
    ];
    const body = rows.map((r, i) =>
      r.map((cell, c) => ({
        text: cell,
        options: { color: c === 0 ? COL.navy : COL.ink, bold: c === 0, fill: { color: i % 2 ? COL.light : COL.white } },
      }))
    );
    s.addTable([header, ...body], {
      x: 0.6, y: 1.55, w: 12.13, colW: [3.5, 4.6, 4.03], fontSize: 13, rowH: 0.62, valign: "middle",
      border: { type: "solid", color: COL.line, pt: 0.75 }, margin: 0.08,
    });
    s.addText("No CAWA installation, database, Docker, VPN or client credentials anywhere — the mandatory path is Python only.", {
      x: 0.6, y: 6.25, w: 12.1, h: 0.4, fontSize: 13, italic: true, color: COL.gray, align: "center", margin: 0, isTextBox: true,
    });
    s.addNotes("The mandatory column is tiny: Terminal + Python. Everything else is optional. This is why the demo travels well to any laptop.");
  }

  // ============================================================ Setup steps
  pres.addSection({ title: "Setup steps" });

  // ---- 5. Step 1: tooling ----
  {
    const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Setup steps" });
    s.addText("Step 1 — Verify the basics, install uv", { placeholder: "title" });
    s.addText("Check what macOS already ships, then add uv — the only tool installed system-wide. It manages Python 3.12 and the agent's dependencies without touching the system Python.", {
      x: 0.6, y: 1.45, w: 12.1, h: 0.75, fontSize: 14.5, color: COL.ink, margin: 0, isTextBox: true,
    });
    codeBlock(s, 0.6, 2.4, 12.13, 1.75, [
      ["# confirm the built-ins", "comment"],
      ["python3 --version        # 3.9 or newer is enough for the lab", "cmd"],
      ["curl --version", "cmd"],
    ]);
    codeBlock(s, 0.6, 4.4, 12.13, 1.45, [
      ["# install uv (one command, no Homebrew required)", "comment"],
      ["curl -LsSf https://astral.sh/uv/install.sh | sh", "cmd"],
    ]);
    s.addText([
      { text: "Why uv?  ", options: { bold: true, color: COL.navy } },
      { text: "It downloads Python 3.12 on first use and creates the agent's virtual environment automatically — step 5 becomes a single command.", options: { color: COL.gray } },
    ], { x: 0.6, y: 6.1, w: 12.1, h: 0.55, fontSize: 13, margin: 0, isTextBox: true });
    s.addNotes("uv is the only system-wide install on the mandatory path. The lab itself runs on whatever python3 the Mac already has.");
  }

  // ---- 6. Step 2: folder structure ----
  {
    const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Setup steps" });
    s.addText("Step 2 — Lay out the project", { placeholder: "title" });
    codeBlock(s, 0.6, 1.5, 6.3, 5.1, [
      ["Cognition-ai-demo/", "out"],
      ["├── README.md        guide to all of it", "out"],
      ["├── docs/            runbook · PDF · brief", "out"],
      ["├── lab/             batch_lab.py", "out"],
      ["├── oncall/          agent package", "out"],
      ["│   ├── cli.py", "out"],
      ["│   ├── mock_env.py", "out"],
      ["│   ├── tools.py", "out"],
      ["│   ├── offline_engine.py", "out"],
      ["│   └── claude_engine.py", "out"],
      ["├── audit/           JSONL per run", "out"],
      ["├── presentation/    both decks", "out"],
      ["├── pyproject.toml", "out"],
      ["└── uv.lock", "out"],
    ], 12);
    const notes = [
      ["FiBook", "docs/ is the source of truth", "The runbook carries the complete lab inside its own Appendix A — the next step extracts it."],
      ["FiPackage", "oncall/ is a real Python package", "pyproject.toml declares one dependency (anthropic); uv.lock pins it for reproducible installs."],
      ["FiFolder", "Clean separation", "Documents, lab, agent, audit output and presentations each in their own folder — nothing hides in the root."],
    ];
    let y = 1.6;
    for (const [ic, head, sub] of notes) {
      iconCircle(s, await icon(ic, COL.white), 7.25, y, 0.55, COL.teal);
      s.addText([
        { text: head + "\n", options: { bold: true, fontSize: 14.5, color: COL.navy } },
        { text: sub, options: { fontSize: 12.5, color: COL.gray } },
      ], { x: 7.95, y: y - 0.1, w: 4.75, h: 1.5, margin: 0, isTextBox: true });
      y += 1.65;
    }
    s.addNotes("The structure mirrors the demo's parts. Everything a newcomer needs is in README.md at the root.");
  }

  // ---- 7. Step 3: extract + launch ----
  {
    const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Setup steps" });
    s.addText("Step 3 — Extract the lab from the runbook, launch it", { placeholder: "title" });
    s.addText("The runbook is self-carrying: its Appendix A is the complete server. A five-line script pulls the code out, compile-checks it, and writes lab/batch_lab.py.", {
      x: 0.6, y: 1.42, w: 12.1, h: 0.7, fontSize: 14.5, color: COL.ink, margin: 0, isTextBox: true,
    });
    codeBlock(s, 0.6, 2.25, 12.13, 2.5, [
      ["python3 - <<'PY'", "cmd"],
      ["from pathlib import Path", "out"],
      ["text = Path(\"docs/Devin_Batch_Runbook.md\").read_text(encoding=\"utf-8\")", "out"],
      ["code = text.split(\"```python\\n\", 1)[1].split(\"\\n```\", 1)[0]", "out"],
      ["compile(code, \"batch_lab.py\", \"exec\")   # refuse a bad copy", "out"],
      ["Path(\"lab/batch_lab.py\").write_text(code + \"\\n\", encoding=\"utf-8\")", "out"],
      ["PY", "cmd"],
    ], 12);
    codeBlock(s, 0.6, 5.0, 12.13, 1.3, [
      ["python3 lab/batch_lab.py", "cmd"],
      ["Open http://127.0.0.1:8765  •  Ctrl+C to stop", "out"],
    ]);
    s.addText("Expect three cards in the browser: INC-101, INC-102, INC-103 — leave the answer keys collapsed.", {
      x: 0.6, y: 6.45, w: 12.1, h: 0.4, fontSize: 13, italic: true, color: COL.gray, margin: 0, isTextBox: true,
    });
    s.addNotes("Why extraction instead of a copy: the compile() call guarantees the Markdown survived mail/download intact. The server binds to loopback only.");
  }

  // ---- 8. Step 4: verify ----
  {
    const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Setup steps" });
    s.addText("Step 4 — Verify all nine evidence endpoints", { placeholder: "title" });
    codeBlock(s, 0.6, 1.5, 6.3, 3.3, [
      ["# spot-check one incident", "comment"],
      ["curl -fsS http://127.0.0.1:8765/cawa/102", "cmd"],
      ["curl -fsS http://127.0.0.1:8765/unix/102", "cmd"],
      ["curl -fsS http://127.0.0.1:8765/teradata/102", "cmd"],
      ["", "out"],
      ["# then the full loop: 3 incidents ×", "comment"],
      ["# 3 sources, asserting run ID + payload", "comment"],
      ["python3 verify_endpoints.py   # from runbook §2", "cmd"],
    ], 12);
    codeBlock(s, 7.25, 1.5, 5.48, 3.3, [
      ["PASS cawa 101", "out"],
      ["PASS unix 101", "out"],
      ["PASS teradata 101", "out"],
      ["PASS cawa 102", "out"],
      ["PASS unix 102", "out"],
      ["PASS teradata 102", "out"],
      ["PASS cawa 103", "out"],
      ["PASS unix 103", "out"],
      ["PASS teradata 103  →  9/9", "out"],
    ], 12);
    s.addShape("roundRect", { x: 0.6, y: 5.1, w: 12.13, h: 1.3, rectRadius: 0.12, fill: { color: COL.lightTeal }, line: { type: "none" } });
    iconCircle(s, await icon("FiCheckCircle", COL.white), 0.9, 5.44, 0.6, COL.teal);
    s.addText([
      { text: "Gate: proceed only on 9/9 PASS.  ", options: { bold: true, color: COL.navy } },
      { text: "This is the runbook's local completion criterion for the stubs — we ran it on this machine and all nine checks passed on the first attempt.", options: { color: COL.ink } },
    ], { x: 1.65, y: 5.2, w: 10.9, h: 1.1, fontSize: 14, valign: "middle", margin: 0, isTextBox: true });
    s.addNotes("The verify loop is in runbook section 2. Each endpoint must return its run ID and a non-empty payload. 9/9 is the gate before any investigation demo.");
  }

  // ---- 9. Step 5: install the agent ----
  {
    const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Setup steps" });
    s.addText("Step 5 — Install the agent package (one command)", { placeholder: "title" });
    s.addText("No pip, no manual virtualenv. The first uv run resolves pyproject.toml, downloads Python 3.12 if needed, creates .venv, installs the Anthropic SDK and runs the CLI — all in one step.", {
      x: 0.6, y: 1.42, w: 12.1, h: 0.75, fontSize: 14.5, color: COL.ink, margin: 0, isTextBox: true,
    });
    codeBlock(s, 0.6, 2.3, 6.3, 2.0, [
      ["# pyproject.toml (the whole dependency story)", "comment"],
      ["[project]", "out"],
      ["name = \"cognition-ai-demo\"", "out"],
      ["requires-python = \">=3.12\"", "out"],
      ["dependencies = [\"anthropic\"]", "out"],
    ], 12);
    codeBlock(s, 7.25, 2.3, 5.48, 2.0, [
      ["uv run python -m oncall", "cmd"],
      ["", "out"],
      ["Scenarios:", "out"],
      ["  missing-file   td-deadlock   td-spool", "out"],
    ], 12);
    const chips = [
      ["FiDownload", "First run: uv creates .venv and installs the SDK automatically"],
      ["FiRefreshCw", "Repeatable: uv.lock pins versions on every machine"],
      ["FiWifiOff", "Offline engine needs no network and no credentials at all"],
    ];
    let y = 4.7;
    for (const [ic, label] of chips) {
      iconCircle(s, await icon(ic, COL.white), 0.75, y, 0.5, COL.teal);
      s.addText(label, { x: 1.4, y: y - 0.05, w: 11.0, h: 0.6, fontSize: 14, color: COL.ink, valign: "middle", margin: 0, isTextBox: true });
      y += 0.68;
    }
    s.addNotes("Listing scenarios doubles as the install smoke test: if the three names print, the environment is complete.");
  }

  // ---- 10. Step 6: run investigations ----
  {
    const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Setup steps" });
    s.addText("Step 6 — Run the three investigations (offline engine)", { placeholder: "title" });
    codeBlock(s, 0.6, 1.5, 12.13, 1.85, [
      ["uv run python -m oncall missing-file --engine offline --mode read-only", "cmd"],
      ["uv run python -m oncall td-deadlock  --engine offline --mode read-only", "cmd"],
      ["uv run python -m oncall td-spool     --engine offline --mode read-only", "cmd"],
    ]);
    const results = [
      ["missing-file", "VENDOR_SFTP_PULL exits 0 even when the transfer fails — the defect masks a missing file", "→ ServiceProvider2-L2"],
      ["td-deadlock", "Teradata 2631 deadlock on CLIENT1_SALES_DAILY_LOAD; retry window identified", "→ ServiceProvider2-L2"],
      ["td-spool", "Teradata 2646 spool exhaustion traced to stale statistics", "→ Teradata-DBA-OnCall"],
    ];
    let x = 0.6;
    for (const [name, finding, assign] of results) {
      s.addShape("roundRect", { x, y: 3.6, w: 3.95, h: 2.5, rectRadius: 0.12, fill: { color: COL.light }, line: { type: "none" } });
      s.addText(name, { x: x + 0.28, y: 3.82, w: 3.4, h: 0.4, fontSize: 15, bold: true, fontFace: "Courier New", color: COL.teal, margin: 0, isTextBox: true });
      s.addText(finding, { x: x + 0.28, y: 4.28, w: 3.4, h: 1.25, fontSize: 12.5, color: COL.ink, margin: 0, isTextBox: true });
      s.addText(assign, { x: x + 0.28, y: 5.6, w: 3.4, h: 0.4, fontSize: 12.5, bold: true, color: COL.navy, margin: 0, isTextBox: true });
      x += 4.09;
    }
    s.addText("Each run prints the timeline, root cause and incident update, then appends its full tool-call trail to audit/<scenario>-offline-<timestamp>.jsonl — all three verified passing on this machine.", {
      x: 0.6, y: 6.3, w: 12.1, h: 0.55, fontSize: 13, italic: true, color: COL.gray, margin: 0, isTextBox: true,
    });
    s.addNotes("These three runs are the core demo. The offline engine follows the same playbooks a human would, through the same permission gateway the Claude engine uses.");
  }

  // ---- 11. Step 7: Claude engine (optional) ----
  {
    const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Setup steps" });
    s.addText("Step 7 (optional) — Switch on the Claude-driven engine", { placeholder: "title" });
    codeBlock(s, 0.6, 1.5, 12.13, 1.5, [
      ["ant auth login                 # browser sign-in — or set ANTHROPIC_API_KEY", "cmd"],
      ["uv run python -m oncall td-deadlock --engine claude --mode read-only", "cmd"],
    ]);
    codeBlock(s, 0.6, 3.2, 12.13, 1.5, [
      ["# remediate mode unlocks the ACTION tier — every action still asks a human first", "comment"],
      ["uv run python -m oncall td-deadlock --engine claude --mode remediate", "cmd"],
    ]);
    const facts = [
      ["FiCpu", "Same tools, different brain", "Claude (claude-opus-5-5, adaptive thinking) decides which evidence to pull; the Gateway still enforces every permission tier."],
      ["FiUserCheck", "Approval prompt per action", "In remediate mode a re-run request pauses for an explicit yes/no — decline it and the agent falls back to a recommendation."],
      ["FiClock", "Status", "Not yet run here — it is the one step that needs Anthropic credentials. Everything before this slide works without them."],
    ];
    let y = 5.0;
    for (const [ic, head, sub] of facts) {
      iconCircle(s, await icon(ic, COL.white), 0.75, y, 0.5, COL.steel);
      s.addText([
        { text: head + " — ", options: { bold: true, color: COL.navy } },
        { text: sub, options: { color: COL.ink } },
      ], { x: 1.4, y: y - 0.08, w: 11.3, h: 0.62, fontSize: 13, valign: "middle", margin: 0, isTextBox: true });
      y += 0.65;
    }
    s.addNotes("This step demonstrates that the guardrails are engine-independent: swapping the rule-based engine for Claude changes the reasoning, not the permissions.");
  }

  // ---- 12. Step 8: Devin CLI (optional, skipped) ----
  {
    const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Setup steps" });
    s.addText("Step 8 (optional) — the one real Cognition install", { placeholder: "title" });
    s.addText("Runbook section 3. This is the one point where Cognition software would actually be installed — to let the real Devin investigate the same local stubs.", {
      x: 0.6, y: 1.42, w: 12.1, h: 0.7, fontSize: 14.5, color: COL.ink, margin: 0, isTextBox: true,
    });
    codeBlock(s, 0.6, 2.25, 12.13, 2.3, [
      ["brew install --cask devin-cli        # one-time install via Homebrew", "cmd"],
      ["mkdir -p ~/Projects/Devin-Investigation && cd ~/Projects/Devin-Investigation", "cmd"],
      ["devin                                # sign in, stay in the LOCAL session", "cmd"],
      ["# then paste the INC-102 prompt from the dashboard card and watch", "comment"],
      ["# Terminal 1 log exactly three read-only GETs: /cawa /unix /teradata", "comment"],
    ], 12);
    s.addShape("roundRect", { x: 0.6, y: 4.85, w: 12.13, h: 1.0, rectRadius: 0.12, fill: { color: "FBEAE3" }, line: { type: "none" } });
    iconCircle(s, await icon("FiAlertTriangle", COL.white), 0.9, 5.08, 0.55, COL.coral);
    s.addText([
      { text: "Status: skipped on this machine.  ", options: { bold: true, color: COL.coral } },
      { text: "No Homebrew and no Devin account here. The demo is complete without it — the oncall agent plays Devin's role.", options: { color: COL.ink } },
    ], { x: 1.6, y: 4.9, w: 10.95, h: 0.9, fontSize: 14, valign: "middle", margin: 0, isTextBox: true });
    s.addText("Operational rules when it does run: separate empty working directory, local session only, review every command it requests, synthetic data only.", {
      x: 0.6, y: 6.1, w: 12.1, h: 0.55, fontSize: 13, italic: true, color: COL.gray, margin: 0, isTextBox: true,
    });
    s.addNotes("Be explicit with the audience: this optional step is the only install of Cognition software in the whole exercise, and it was deliberately not performed here.");
  }

  // ============================================================ Demo flow
  pres.addSection({ title: "Demo flow" });

  // ---- 13. End-to-end flow ----
  {
    const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Demo flow" });
    s.addText("End-to-end demo flow", { placeholder: "title" });
    const boxes1 = [
      ["1 · Start the lab", "python3 lab/batch_lab.py — server up on 127.0.0.1:8765"],
      ["2 · Pick an incident", "Dashboard shows INC-101/102/103; answer keys stay collapsed"],
      ["3 · Hand it to an agent", "oncall CLI — or paste the card's prompt into Devin CLI"],
      ["4 · Three read-only GETs", "CAWA, Unix and Teradata evidence pulled, nothing changed"],
    ];
    const boxes2 = [
      ["8 · Score it", "Five-point rubric: dispatch, evidence, diagnosis, uncertainty, next action"],
      ["7 · Engineer reviews", "Compare with the revealed answer key — human judgment last"],
      ["6 · Incident update", "Timeline, probable cause, owner and pre-retry checks"],
      ["5 · Evidence correlated", "Dispatch state + log lines + database activity, timestamps aligned"],
    ];
    const bw = 2.9, bh = 1.65, bgap = 0.18, bx0 = 0.6, y1 = 1.55, y2 = 3.6;
    const drawBox = ([head, body], x, y, fill, headColor) => {
      s.addShape("roundRect", { x, y, w: bw, h: bh, rectRadius: 0.1, fill: { color: fill }, line: { type: "none" } });
      s.addText(head, { x: x + 0.16, y: y + 0.12, w: bw - 0.32, h: 0.4, fontSize: 13.5, bold: true, color: headColor, margin: 0, isTextBox: true });
      s.addText(body, { x: x + 0.16, y: y + 0.52, w: bw - 0.32, h: 1.05, fontSize: 11.5, color: COL.ink, margin: 0, isTextBox: true });
    };
    boxes1.forEach((b, i) => drawBox(b, bx0 + i * (bw + bgap), y1, COL.light, COL.navy));
    boxes2.forEach((b, i) => drawBox(b, bx0 + (3 - i) * (bw + bgap), y2, COL.lightTeal, COL.teal));
    for (let i = 0; i < 3; i++)
      s.addShape("line", { x: bx0 + bw + i * (bw + bgap), y: y1 + bh / 2, w: bgap, h: 0, line: { color: COL.gray, width: 2, endArrowType: "triangle" } });
    s.addShape("line", { x: bx0 + 3 * (bw + bgap) + bw / 2, y: y1 + bh, w: 0, h: y2 - y1 - bh, line: { color: COL.gray, width: 2, endArrowType: "triangle" } });
    for (let i = 0; i < 3; i++)
      s.addShape("line", { x: bx0 + bw + i * (bw + bgap) + bgap, y: y2 + bh / 2, w: -bgap, h: 0, line: { color: COL.gray, width: 2, endArrowType: "triangle" } });
    s.addShape("roundRect", { x: 0.6, y: 5.65, w: 12.13, h: 0.75, rectRadius: 0.1, fill: { color: COL.navy }, line: { type: "none" } });
    iconCircle(s, await icon("FiFileText", COL.white), 0.8, 5.76, 0.53, COL.teal);
    s.addText("The agent path additionally writes a JSONL audit record for every tool call — the enterprise audit trail in miniature", {
      x: 1.5, y: 5.65, w: 11.0, h: 0.75, fontSize: 13.5, color: COL.white, valign: "middle", margin: 0, isTextBox: true,
    });
    s.addText("Same loop for all three incidents; records are static, so every run is repeatable.", {
      x: 0.6, y: 6.55, w: 12.1, h: 0.35, fontSize: 12, italic: true, color: COL.gray, align: "center", margin: 0, isTextBox: true,
    });
    s.addNotes("One snake: setup along the top, investigation back along the bottom, human judgment at step 7-8. This mirrors the enterprise architecture slide in the pilot deck.");
  }

  // ---- 14. Inside the agent ----
  {
    const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Demo flow" });
    s.addText("Inside the agent — Gateway, tiers, audit", { placeholder: "title" });
    const boxes = [
      ["Engine", "Rule-based playbook, or Claude via the Anthropic SDK — interchangeable", COL.light, COL.navy],
      ["Gateway", "Every tool call passes one checkpoint that knows the run's mode", COL.light, COL.navy],
      ["Tier check", "READ and NOTE always pass · ACTION needs remediate mode + a human yes", COL.lightTeal, COL.teal],
      ["Simulated estate", "CAWA jobs, logs, Teradata state, ServiceNow incident — in mock_env.py", COL.light, COL.navy],
    ];
    const bw2 = 2.9, bh2 = 1.75, bgap2 = 0.18;
    boxes.forEach(([head, body, fill, hc], i) => {
      const x = 0.6 + i * (bw2 + bgap2);
      s.addShape("roundRect", { x, y: 1.55, w: bw2, h: bh2, rectRadius: 0.1, fill: { color: fill }, line: { type: "none" } });
      s.addText(head, { x: x + 0.16, y: 1.67, w: bw2 - 0.32, h: 0.4, fontSize: 14, bold: true, color: hc, margin: 0, isTextBox: true });
      s.addText(body, { x: x + 0.16, y: 2.07, w: bw2 - 0.32, h: 1.15, fontSize: 11.5, color: COL.ink, margin: 0, isTextBox: true });
      if (i < 3)
        s.addShape("line", { x: x + bw2, y: 1.55 + bh2 / 2, w: bgap2, h: 0, line: { color: COL.gray, width: 2, endArrowType: "triangle" } });
    });
    s.addText("One line of the audit trail (audit/td-deadlock-offline-….jsonl):", {
      x: 0.6, y: 3.65, w: 12.1, h: 0.4, fontSize: 14, bold: true, color: COL.navy, margin: 0, isTextBox: true,
    });
    codeBlock(s, 0.6, 4.1, 12.13, 1.5, [
      ["{\"ts\": \"2026-12-13T22:10:07Z\", \"tool\": \"cawa_get_job_runs\", \"tier\": \"read\",", "out"],
      [" \"args\": {\"job\": \"CLIENT1_SALES_DAILY_LOAD\"}, \"approved\": null, \"ok\": true}", "out"],
    ], 12);
    s.addText([
      { text: "Why it matters:  ", options: { bold: true, color: COL.navy } },
      { text: "who asked, what ran, which tier, who approved — the exact record the enterprise pilot promises, already produced by the laptop demo.", options: { color: COL.ink } },
    ], { x: 0.6, y: 5.85, w: 12.1, h: 0.6, fontSize: 14, margin: 0, isTextBox: true });
    s.addNotes("The Gateway is the architectural point: engines are swappable, guardrails are not. The JSONL line is representative of the actual logs in audit/.");
  }

  // ---- 15. Troubleshoot & reset ----
  {
    const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Demo flow" });
    s.addText("Troubleshoot and reset", { placeholder: "title" });
    const header = ["Symptom", "Action"].map((t) => ({
      text: t, options: { bold: true, color: COL.white, fill: { color: COL.navy } },
    }));
    const rows = [
      ["Address already in use on 8765", "lsof -nP -iTCP:8765 -sTCP:LISTEN — reuse the running lab or Ctrl+C the old one"],
      ["Connection refused", "Confirm Terminal 1 is still serving and the exact URL works with curl"],
      ["HTTP 404", "Numeric IDs (102), lowercase source names, no trailing slash"],
      ["Agent can't reach the server", "Session must be local — a remote workspace has its own loopback; paste curl output as fallback"],
      ["Claude engine fails to start", "Credentials missing: ant auth login, or export ANTHROPIC_API_KEY, then re-run"],
      ["Need a clean slate", "Ctrl+C the server, re-run it; records are static — every run starts identical"],
    ];
    const body = rows.map((r, i) =>
      r.map((cell, c) => ({
        text: cell,
        options: { color: c === 0 ? COL.navy : COL.ink, bold: c === 0, fill: { color: i % 2 ? COL.light : COL.white } },
      }))
    );
    s.addTable([header, ...body], {
      x: 0.6, y: 1.55, w: 12.13, colW: [4.0, 8.13], fontSize: 13, rowH: 0.68, valign: "middle",
      border: { type: "solid", color: COL.line, pt: 0.75 }, margin: 0.08,
    });
    s.addText("Nothing persists between runs except the audit logs — which is exactly what you want to keep.", {
      x: 0.6, y: 6.35, w: 12.1, h: 0.4, fontSize: 13, italic: true, color: COL.gray, align: "center", margin: 0, isTextBox: true,
    });
    s.addNotes("Straight from runbook section 5, plus the Claude-credentials case. The static records make the demo fearless: nothing can be left in a bad state.");
  }

  // ============================================================ Wrap
  pres.addSection({ title: "Wrap" });

  // ---- 16. Closing: 10-minute script ----
  {
    const s = pres.addSlide({ masterName: "DARK", sectionTitle: "Wrap" });
    s.addText("The 10-minute demo script", {
      x: 0.8, y: 0.7, w: 11.7, h: 0.9, fontSize: 36, bold: true, color: COL.white, margin: 0, isTextBox: true,
    });
    const steps = [
      ["FiMonitor", "Minutes 0–2", "Start the lab, open the dashboard, show the three incident cards and the evidence links"],
      ["FiCpu", "Minutes 2–5", "Run the offline agent on td-deadlock — root cause, owner and incident update appear live"],
      ["FiSearch", "Minutes 5–8", "Walk INC-102's evidence by hand: dispatch at 02:00:01, Q42's 90-second lock wait, rollback"],
      ["FiFileText", "Minutes 8–10", "Open the fresh JSONL audit log; close on install-vs-integrate and the pilot's guardrails"],
    ];
    let y = 1.85;
    for (const [ic, when, what] of steps) {
      s.addShape("roundRect", { x: 0.8, y, w: 11.7, h: 1.02, rectRadius: 0.12, fill: { color: COL.navy2 }, line: { type: "none" } });
      iconCircle(s, await icon(ic, COL.white), 1.05, y + 0.2, 0.62, COL.teal);
      s.addText([
        { text: when + "   ", options: { bold: true, fontSize: 16, color: COL.amber } },
        { text: what, options: { fontSize: 13.5, color: COL.ice } },
      ], { x: 1.85, y, w: 10.4, h: 1.02, valign: "middle", margin: 0, isTextBox: true });
      y += 1.17;
    }
    s.addText([
      { text: "Stakeholder story lives in the companion deck:  ", options: { bold: true, color: COL.amber } },
      { text: "Devin_OnCall_Pilot.pptx — problem, architecture, access owners, pilot plan", options: { color: COL.ice } },
    ], { x: 0.8, y: 6.65, w: 11.7, h: 0.45, fontSize: 14, margin: 0, isTextBox: true });
    s.addNotes("Hand the audience a repeatable script. Everything on this slide runs offline on any Mac with Python — and the companion deck carries the business case.");
  }

  await pres.writeFile({ fileName: "Devin_OnCall_Setup_Walkthrough.pptx" });
  const { applyTheme } = require(process.env.APPLY_THEME_PATH);
  await applyTheme("Devin_OnCall_Setup_Walkthrough.pptx", THEME);
  console.log("Wrote Devin_OnCall_Setup_Walkthrough.pptx");
}

main().catch((e) => { console.error(e); process.exit(1); });
