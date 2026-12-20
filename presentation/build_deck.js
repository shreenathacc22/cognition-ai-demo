/* Build Devin_OnCall_Pilot.pptx — run with: node build_deck.js */
const pptxgen = require("pptxgenjs");
const React = require("react");
const ReactDOMServer = require("react-dom/server");
const sharp = require("sharp");
const Fi = require("react-icons/fi");

// ---------- palette ----------
const COL = {
  navy: "14213D",      // dominant
  navy2: "1D2B50",     // card on dark
  ink: "1F2430",
  white: "FFFFFF",
  light: "EDF1F7",     // light panel
  lightTeal: "E2F0EF",
  teal: "0E7C7B",      // primary accent
  coral: "E4572E",     // alert accent
  amber: "F4A259",
  steel: "4A6FA5",
  ice: "CADCFC",
  gray: "5A6472",
  line: "D4DBE5",
};

const THEME = {
  name: "Devin OnCall Pilot",
  headFontFace: "Cambria",
  bodyFontFace: "Calibri",
  colors: {
    dk1: COL.ink, lt1: COL.white, dk2: COL.navy, lt2: COL.light,
    accent1: COL.teal, accent2: COL.coral, accent3: COL.amber,
    accent4: COL.steel, accent5: "7FA99B", accent6: "6D2E46",
    hlink: COL.teal, folHlink: "6D2E46",
  },
};

// ---------- icon rendering ----------
const iconCache = {};
async function icon(name, color, size = 256) {
  const key = name + "_" + color;
  if (iconCache[key]) return iconCache[key];
  let svg = ReactDOMServer.renderToStaticMarkup(
    React.createElement(Fi[name], { size })
  );
  svg = svg.replace(/currentColor/g, "#" + color);
  const buf = await sharp(Buffer.from(svg), { density: 300 })
    .resize(size, size).png().toBuffer();
  iconCache[key] = "image/png;base64," + buf.toString("base64");
  return iconCache[key];
}

function iconCircle(slide, data, x, y, d, circleFill) {
  slide.addShape("ellipse", { x, y, w: d, h: d, fill: { color: circleFill }, line: { type: "none" } });
  const pad = d * 0.26;
  slide.addImage({ data, x: x + pad, y: y + pad, w: d - 2 * pad, h: d - 2 * pad });
}

async function main() {
  const pres = new pptxgen();
  pres.layout = "LAYOUT_WIDE"; // 13.33 x 7.5
  pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
  pres.author = "Cognition AI Demo";
  pres.title = "Devin OnCall Pilot";

  // ---------- layouts ----------
  pres.defineSlideMaster({ title: "DARK", background: { color: COL.navy } });
  pres.defineSlideMaster({
    title: "CONTENT",
    background: { color: COL.white },
    objects: [
      { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.32, w: 12.1, h: 0.8, fontSize: 30, bold: true, color: COL.navy, margin: 0, align: "left" }, text: "Title" } },
      { text: { text: "Devin OnCall Pilot — Client1 · Cognition", options: { x: 0.6, y: 7.14, w: 6, h: 0.28, fontSize: 10, color: COL.gray, margin: 0, isTextBox: true } } },
    ],
    slideNumber: { x: 12.55, y: 7.14, w: 0.5, h: 0.28, fontSize: 10, color: COL.gray },
  });

  // =======================================================================
  pres.addSection({ title: "Overview" });

  // ---- Slide 1: title (dark) ----
  {
    const s = pres.addSlide({ masterName: "DARK", sectionTitle: "Overview" });
    s.addText("COGNITION × CLIENT1 — PILOT PROPOSAL", {
      x: 0.8, y: 1.7, w: 8, h: 0.4, fontSize: 14, bold: true, color: COL.amber,
      charSpacing: 3, margin: 0, isTextBox: true,
    });
    s.addText("Devin OnCall for Batch Operations", {
      x: 0.8, y: 2.15, w: 8.6, h: 1.8, fontSize: 44, bold: true, color: COL.white, margin: 0, isTextBox: true,
    });
    s.addText("AI-driven investigation of overnight batch failures across CAWA, Unix and Teradata — evidence first, human approval always.", {
      x: 0.8, y: 4.0, w: 7.6, h: 1.0, fontSize: 18, color: COL.ice, margin: 0, isTextBox: true,
    });
    // decorative motif
    s.addShape("ellipse", { x: 9.55, y: 1.45, w: 3.1, h: 3.1, fill: { color: COL.navy2 }, line: { type: "none" } });
    iconCircle(s, await icon("FiActivity", COL.white), 10.25, 2.15, 1.7, COL.teal);
    // bottom chips
    const chips = [
      [await icon("FiCalendar", COL.white), "Kickoff — Dec 21, Place1"],
      [await icon("FiTarget", COL.white), "Scope — one job chain, read-only"],
      [await icon("FiShield", COL.white), "Synthetic demo included"],
    ];
    let cx = 0.8;
    for (const [data, label] of chips) {
      s.addShape("roundRect", { x: cx, y: 5.9, w: 3.75, h: 0.65, rectRadius: 0.32, fill: { color: COL.navy2 }, line: { type: "none" } });
      iconCircle(s, data, cx + 0.14, 5.99, 0.47, COL.teal);
      s.addText(label, { x: cx + 0.72, y: 5.9, w: 2.98, h: 0.65, fontSize: 12.5, color: COL.ice, valign: "middle", margin: 0, isTextBox: true });
      cx += 3.95;
    }
    s.addNotes("Proposal: pilot Devin OnCall on Client1's overnight batch estate. Today: the problem, a working local demo, the enterprise architecture, and the asks for Monday's access-alignment call.");
  }

  // ---- Slide 2: the 2 a.m. problem ----
  {
    const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Overview" });
    s.addText("The 2 a.m. problem", { placeholder: "title" });
    // left card: today
    s.addShape("roundRect", { x: 0.6, y: 1.4, w: 6.1, h: 5.3, rectRadius: 0.12, fill: { color: COL.light }, line: { type: "none" } });
    iconCircle(s, await icon("FiClock", COL.white), 0.95, 1.75, 0.6, COL.coral);
    s.addText("Today: manual triage", { x: 1.7, y: 1.75, w: 4.8, h: 0.6, fontSize: 18, bold: true, color: COL.navy, valign: "middle", margin: 0, isTextBox: true });
    s.addText(
      "SALES_REPORT is overdue at 02:05 UTC. An on-call analyst correlates three systems by hand before anyone can act:",
      { x: 0.95, y: 2.55, w: 5.4, h: 0.95, fontSize: 14, color: COL.ink, margin: 0, isTextBox: true }
    );
    const srcs = [
      ["FiServer", "CAWA", "Was the job dispatched? Exit code? Dependencies met?"],
      ["FiTerminal", "Unix", "Did the script run? Was the input file there?"],
      ["FiDatabase", "Teradata", "Did a query fail, wait on a lock, or roll back?"],
    ];
    let sy = 3.6;
    for (const [ic, name, desc] of srcs) {
      iconCircle(s, await icon(ic, COL.white), 0.95, sy, 0.55, COL.navy);
      s.addText([
        { text: name + " — ", options: { bold: true, color: COL.navy } },
        { text: desc, options: { color: COL.ink } },
      ], { x: 1.65, y: sy - 0.12, w: 4.75, h: 0.85, fontSize: 13.5, valign: "middle", margin: 0, isTextBox: true });
      sy += 0.95;
    }
    // right card: goals
    s.addShape("roundRect", { x: 7.0, y: 1.4, w: 5.73, h: 5.3, rectRadius: 0.12, fill: { color: COL.lightTeal }, line: { type: "none" } });
    iconCircle(s, await icon("FiTarget", COL.white), 7.35, 1.75, 0.6, COL.teal);
    s.addText("What the pilot should achieve", { x: 8.1, y: 1.75, w: 4.4, h: 0.6, fontSize: 18, bold: true, color: COL.navy, valign: "middle", margin: 0, isTextBox: true });
    const goals = [
      ["FiTrendingDown", "Cut mean time to resolution", "Minutes to a diagnosed, evidenced incident update"],
      ["FiUsers", "Reduce manual L1 / L2 effort", "Repetitive investigations run themselves"],
      ["FiMoon", "Consistent 24×7 coverage", "Same investigation quality at 2 a.m. as at 2 p.m."],
      ["FiDollarSign", "Lower operational cost", "Analyst minutes measured before and during the pilot"],
    ];
    let gy = 2.6;
    for (const [ic, head, sub] of goals) {
      iconCircle(s, await icon(ic, COL.white), 7.35, gy, 0.55, COL.teal);
      s.addText([
        { text: head + "\n", options: { bold: true, color: COL.navy, fontSize: 14 } },
        { text: sub, options: { color: COL.gray, fontSize: 12 } },
      ], { x: 8.05, y: gy - 0.12, w: 4.5, h: 0.95, valign: "middle", margin: 0, isTextBox: true });
      gy += 1.0;
    }
    s.addNotes("Frame the pain: one late report means hand-correlating scheduler, OS and database evidence. Goals come straight from the pilot brief: MTTR, manual effort, 24x7, cost.");
  }

  // ---- Slide 3: 7-step workflow ----
  {
    const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Overview" });
    s.addText("How Devin investigates an incident", { placeholder: "title" });
    const steps = [
      ["Detect", "Failure notification arrives with run ID", "FiBell", COL.teal],
      ["Investigate", "CAWA job status, history, dependencies", "FiSearch", COL.teal],
      ["Analyze", "Unix logs, scripts and Teradata errors", "FiDatabase", COL.teal],
      ["Diagnose", "Probable root cause, stated with evidence", "FiAlertTriangle", COL.teal],
      ["Recommend", "Next action from runbooks and history", "FiList", COL.teal],
      ["Remediate", "Approved recovery only — human-gated", "FiPlay", COL.coral],
      ["Validate", "Job completion checked, incident updated", "FiCheckCircle", COL.teal],
    ];
    const cw = 2.95, ch = 1.95, gap = 0.18;
    const draw = async (step, idx, x, y) => {
      const [name, desc, ic, accent] = step;
      s.addShape("roundRect", { x, y, w: cw, h: ch, rectRadius: 0.1, fill: { color: COL.light }, line: { type: "none" } });
      iconCircle(s, await icon(ic, COL.white), x + 0.18, y + 0.18, 0.5, accent);
      s.addText(String(idx + 1), { x: x + cw - 0.62, y: y + 0.14, w: 0.45, h: 0.45, fontSize: 18, bold: true, color: COL.line, align: "right", margin: 0, isTextBox: true });
      s.addText(name, { x: x + 0.18, y: y + 0.78, w: cw - 0.36, h: 0.4, fontSize: 15, bold: true, color: accent === COL.coral ? COL.coral : COL.navy, margin: 0, isTextBox: true });
      s.addText(desc, { x: x + 0.18, y: y + 1.18, w: cw - 0.36, h: 0.68, fontSize: 12, color: COL.ink, margin: 0, isTextBox: true });
    };
    // row 1: 4 cards, row 2: 3 cards centered
    const row1x = 0.6, row1y = 1.6;
    for (let i = 0; i < 4; i++) await draw(steps[i], i, row1x + i * (cw + gap), row1y);
    const row2x = 0.6 + (cw + gap) / 2, row2y = row1y + ch + 0.45;
    for (let i = 4; i < 7; i++) await draw(steps[i], i, row2x + (i - 4) * (cw + gap), row2y);
    // arrows between row1 cards
    for (let i = 0; i < 3; i++) {
      s.addShape("line", { x: row1x + cw + i * (cw + gap), y: row1y + ch / 2, w: gap, h: 0, line: { color: COL.gray, width: 2, endArrowType: "triangle" } });
    }
    for (let i = 0; i < 2; i++) {
      s.addShape("line", { x: row2x + cw + i * (cw + gap), y: row2y + ch / 2, w: gap, h: 0, line: { color: COL.gray, width: 2, endArrowType: "triangle" } });
    }
    s.addText("Steps 1–5 are read-only. Step 6 runs only in remediate mode, with explicit human approval per action.", {
      x: 0.6, y: 6.35, w: 12.1, h: 0.4, fontSize: 13, italic: true, color: COL.gray, align: "center", margin: 0, isTextBox: true,
    });
    s.addNotes("Walk the seven steps. Emphasize the coral card: remediation never runs unattended — it is a separate mode and every action is approved by a person.");
  }

  // =======================================================================
  pres.addSection({ title: "Local demo" });

  // ---- Slide 4: what we built ----
  {
    const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Local demo" });
    s.addText("A working demo you can run on any laptop", { placeholder: "title" });
    const cards = [
      {
        ic: "FiMonitor", accent: COL.steel, head: "Browser lab — batch_lab.py",
        lines: [
          "One Python file, standard library only",
          "Dashboard with three incident cards",
          "Nine read-only JSON evidence endpoints (CAWA · Unix · Teradata × 3 nights)",
          "Collapsible answer key to score any investigation",
        ],
      },
      {
        ic: "FiCpu", accent: COL.teal, head: "OnCall agent — oncall/",
        lines: [
          "The same investigation, run end-to-end by an agent",
          "Permission-gated tool catalogue (read / note / action)",
          "Rule-based engine offline, or Claude-driven with an API key",
          "Append-only JSONL audit log written on every run",
        ],
      },
    ];
    let x = 0.6;
    for (const c of cards) {
      s.addShape("roundRect", { x, y: 1.45, w: 6.05, h: 4.35, rectRadius: 0.12, fill: { color: COL.light }, line: { type: "none" } });
      iconCircle(s, await icon(c.ic, COL.white), x + 0.35, 1.8, 0.62, c.accent);
      s.addText(c.head, { x: x + 1.12, y: 1.8, w: 4.7, h: 0.62, fontSize: 17, bold: true, color: COL.navy, valign: "middle", margin: 0, isTextBox: true });
      s.addText(
        c.lines.map((t, i) => ({ text: t, options: { bullet: { code: "2022" }, breakLine: i < c.lines.length - 1, paraSpaceAfter: 10 } })),
        { x: x + 0.45, y: 2.7, w: 5.35, h: 2.9, fontSize: 14, color: COL.ink, margin: 0, isTextBox: true }
      );
      x += 6.35;
    }
    // trust strip
    s.addShape("roundRect", { x: 0.6, y: 6.05, w: 12.13, h: 0.72, rectRadius: 0.1, fill: { color: COL.navy }, line: { type: "none" } });
    iconCircle(s, await icon("FiShield", COL.white), 0.78, 6.14, 0.53, COL.teal);
    s.addText("100% synthetic records · loopback only (127.0.0.1) · no credentials, VPN or client data involved", {
      x: 1.5, y: 6.05, w: 11.0, h: 0.72, fontSize: 14, color: COL.white, valign: "middle", margin: 0, isTextBox: true,
    });
    s.addNotes("Two artifacts in the repo: the runbook's browser lab (zero dependencies) and a richer agent package that adds permission tiers and audit. Both are fully synthetic and local.");
  }

  // ---- Slide 5: three incidents ----
  {
    const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Local demo" });
    s.addText("Three nights, three failure modes", { placeholder: "title" });
    const cases = [
      {
        id: "INC-101", name: "Missing input file", ic: "FiFileMinus", accent: COL.amber,
        ev: "Dispatched, exit 2. /inbound/sales.csv absent at 02:00:03 — no database request ever arrived.",
        owner: "Feed owner verifies delivery path, timestamp and completeness.",
      },
      {
        id: "INC-102", name: "Database lock wait", ic: "FiLock", accent: COL.coral,
        ev: "Dispatched, exit 8. Query Q42 waited 90 s on a lock held by Q39 on sales_stage, then rolled back.",
        owner: "DBA reviews Q39; app owner confirms replay safety before retry.",
      },
      {
        id: "INC-103", name: "Event name mismatch", ic: "FiGitBranch", accent: COL.steel,
        ev: "Never dispatched — WAITING. Scheduler expects FEED_RDY; the feed published FEED_READY.",
        owner: "Scheduler and feed owners verify the event contract and mapping.",
      },
    ];
    let x = 0.6;
    for (const c of cases) {
      s.addShape("roundRect", { x, y: 1.5, w: 3.95, h: 5.1, rectRadius: 0.12, fill: { color: COL.light }, line: { type: "none" } });
      iconCircle(s, await icon(c.ic, COL.white), x + 0.3, 1.85, 0.62, c.accent);
      s.addText(c.id, { x: x + 1.05, y: 1.88, w: 2.6, h: 0.3, fontSize: 12, bold: true, color: COL.gray, charSpacing: 2, margin: 0, isTextBox: true });
      s.addText(c.name, { x: x + 1.05, y: 2.17, w: 2.75, h: 0.65, fontSize: 16.5, bold: true, color: COL.navy, margin: 0, isTextBox: true });
      s.addText(c.ev, { x: x + 0.3, y: 3.0, w: 3.35, h: 1.8, fontSize: 13.5, color: COL.ink, margin: 0, isTextBox: true });
      s.addShape("line", { x: x + 0.3, y: 5.0, w: 3.35, h: 0, line: { color: COL.line, width: 1 } });
      s.addText([
        { text: "Next action — ", options: { bold: true, color: c.accent } },
        { text: c.owner, options: { color: COL.ink } },
      ], { x: x + 0.3, y: 5.12, w: 3.35, h: 1.3, fontSize: 12.5, margin: 0, isTextBox: true });
      x += 4.09;
    }
    s.addNotes("Each card is one synthetic night. Scoring rubric from the runbook: dispatch status, evidence from all three sources, supported diagnosis, explicit uncertainty, safe next action with an owner — one point each.");
  }

  // ---- Slide 6: INC-102 walkthrough timeline ----
  {
    const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Local demo" });
    s.addText("Walkthrough — INC-102 in 100 seconds", { placeholder: "title" });
    const events = [
      ["02:00:01", "CAWA dispatches LOAD_SALES", COL.teal],
      ["02:00:10", "Input validated; query Q42 submitted", COL.teal],
      ["02:01:40", "Q42 times out after 90 s behind a lock held by Q39", COL.coral],
      ["02:01:41", "Exit 8 — SALES_REPORT blocked", COL.coral],
    ];
    const ty = 2.5, startX = 1.6, span = 10.1;
    s.addShape("line", { x: startX, y: ty, w: span, h: 0, line: { color: COL.line, width: 3 } });
    events.forEach(([time, desc, color], i) => {
      const ex = startX + (span / (events.length - 1)) * i;
      s.addShape("ellipse", { x: ex - 0.14, y: ty - 0.14, w: 0.28, h: 0.28, fill: { color }, line: { color: COL.white, width: 2 } });
      s.addText(time, { x: ex - 1.3, y: ty - 0.75, w: 2.6, h: 0.35, fontSize: 15, bold: true, color, align: "center", margin: 0, isTextBox: true });
      s.addText(desc, { x: ex - 1.42, y: ty + 0.3, w: 2.84, h: 1.1, fontSize: 12.5, color: COL.ink, align: "center", margin: 0, isTextBox: true });
    });
    // diagnosis + pre-retry cards
    const cards = [
      ["FiAlertTriangle", COL.coral, "Diagnosis", "Database lock wait on sales_stage. Q42 rolled back. Dispatch, log and database evidence all agree — and each source is cited in the incident update."],
      ["FiShield", COL.teal, "Before any retry", "DBA reviews why Q39 held the lock. Application owner confirms prior commits and duplicate-load protection. Only then is a re-run approved."],
    ];
    let cx2 = 0.6;
    for (const [ic, accent, head, body] of cards) {
      s.addShape("roundRect", { x: cx2, y: 4.35, w: 6.05, h: 2.25, rectRadius: 0.12, fill: { color: COL.light }, line: { type: "none" } });
      iconCircle(s, await icon(ic, COL.white), cx2 + 0.3, 4.65, 0.55, accent);
      s.addText(head, { x: cx2 + 1.0, y: 4.65, w: 4.8, h: 0.55, fontSize: 16, bold: true, color: COL.navy, valign: "middle", margin: 0, isTextBox: true });
      s.addText(body, { x: cx2 + 0.3, y: 5.35, w: 5.45, h: 1.1, fontSize: 13, color: COL.ink, margin: 0, isTextBox: true });
      cx2 += 6.35;
    }
    s.addNotes("This is the live demo script: paste the INC-102 prompt into Devin CLI, watch three GETs hit the local server, and compare its update with this timeline. The agent distinguishes observation from hypothesis and does not claim recovery.");
  }

  // ---- Slide 7: guardrails ----
  {
    const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Local demo" });
    s.addText("Guardrails are built in, not bolted on", { placeholder: "title" });
    const tiers = [
      ["FiEye", COL.teal, "READ", "Evidence queries", "Job status, dependencies, logs, database activity. Always allowed — this is the whole pilot scope."],
      ["FiEdit3", COL.steel, "NOTE", "Incident notes", "Drafts timeline and diagnosis into the ticket for analyst review. Never closes or reassigns on its own."],
      ["FiPlay", COL.coral, "ACTION", "Job re-run", "Available only in remediate mode, and every single action requires explicit human approval first."],
    ];
    let x = 0.6;
    for (const [ic, accent, tier, name, desc] of tiers) {
      s.addShape("roundRect", { x, y: 1.5, w: 3.95, h: 3.6, rectRadius: 0.12, fill: { color: COL.light }, line: { type: "none" } });
      iconCircle(s, await icon(ic, COL.white), x + 0.3, 1.85, 0.62, accent);
      s.addText(tier, { x: x + 1.05, y: 1.88, w: 2.6, h: 0.3, fontSize: 12, bold: true, color: accent, charSpacing: 2, margin: 0, isTextBox: true });
      s.addText(name, { x: x + 1.05, y: 2.17, w: 2.7, h: 0.45, fontSize: 16.5, bold: true, color: COL.navy, margin: 0, isTextBox: true });
      s.addText(desc, { x: x + 0.3, y: 2.95, w: 3.35, h: 1.95, fontSize: 13.5, color: COL.ink, margin: 0, isTextBox: true });
      x += 4.09;
    }
    // audit band
    s.addShape("roundRect", { x: 0.6, y: 5.45, w: 12.13, h: 1.15, rectRadius: 0.12, fill: { color: COL.navy }, line: { type: "none" } });
    iconCircle(s, await icon("FiFileText", COL.white), 0.9, 5.74, 0.58, COL.teal);
    s.addText([
      { text: "Every tool call is audited.\n", options: { bold: true, fontSize: 15, color: COL.white } },
      { text: "Who asked, what ran, what came back, and who approved it — appended to a JSONL log on every run. Recommendation: the pilot starts read-only.", options: { fontSize: 13, color: COL.ice } },
    ], { x: 1.65, y: 5.52, w: 10.9, h: 1.0, valign: "middle", margin: 0, isTextBox: true });
    s.addNotes("Answers the governance questions from the brief directly: approval controls before remediation, and how AI actions are audited. The demo already enforces both.");
  }

  // =======================================================================
  pres.addSection({ title: "Enterprise pilot" });

  // ---- Slide 8: architecture ----
  {
    const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Enterprise pilot" });
    s.addText("Proposed enterprise architecture", { placeholder: "title" });
    const boxes1 = [
      ["1 · Incident trigger", "ServiceNow or monitoring fires with incident + run ID"],
      ["2 · Devin OnCall", "Investigation starts; deduplicated on incident and run ID"],
      ["3 · Approved gateway", "API gateway or MCP server; service identity + secrets vault"],
      ["4 · Read-only adapters", "CAWA REST · Unix log reader · Teradata diagnostics · runbooks"],
    ];
    const boxes2 = [
      ["8 · Approved automation", "Human-approved runbook, then post-action validation"],
      ["7 · Engineer approval", "Person decides; declined paths go to manual investigation"],
      ["6 · Diagnosis", "Probable cause, confidence, proposed recovery"],
      ["5 · Evidence", "Source-attributed records with UTC timestamps"],
    ];
    const bw = 2.9, bh = 1.6, bgap = 0.18, bx0 = 0.6;
    const drawBox = ([head, body], x, y, fill, headColor, bodyColor) => {
      s.addShape("roundRect", { x, y, w: bw, h: bh, rectRadius: 0.1, fill: { color: fill }, line: { type: "none" } });
      s.addText(head, { x: x + 0.16, y: y + 0.12, w: bw - 0.32, h: 0.4, fontSize: 13.5, bold: true, color: headColor, margin: 0, isTextBox: true });
      s.addText(body, { x: x + 0.16, y: y + 0.52, w: bw - 0.32, h: 1.0, fontSize: 11.5, color: bodyColor, margin: 0, isTextBox: true });
    };
    const y1 = 1.55, y2 = 3.55;
    boxes1.forEach((b, i) => drawBox(b, bx0 + i * (bw + bgap), y1, COL.light, COL.navy, COL.ink));
    boxes2.forEach((b, i) => drawBox(b, bx0 + (3 - i) * (bw + bgap), y2, COL.lightTeal, COL.teal, COL.ink));
    // arrows: row1 left->right
    for (let i = 0; i < 3; i++)
      s.addShape("line", { x: bx0 + bw + i * (bw + bgap), y: y1 + bh / 2, w: bgap, h: 0, line: { color: COL.gray, width: 2, endArrowType: "triangle" } });
    // down arrow from box4 to box5
    s.addShape("line", { x: bx0 + 3 * (bw + bgap) + bw / 2, y: y1 + bh, w: 0, h: y2 - y1 - bh, line: { color: COL.gray, width: 2, endArrowType: "triangle" } });
    // row2 right->left: arrows pointing left
    for (let i = 0; i < 3; i++)
      s.addShape("line", { x: bx0 + bw + i * (bw + bgap) + bgap, y: y2 + bh / 2, w: -bgap, h: 0, line: { color: COL.gray, width: 2, endArrowType: "triangle" } });
    // audit bar
    s.addShape("roundRect", { x: 0.6, y: 5.55, w: 12.13, h: 0.75, rectRadius: 0.1, fill: { color: COL.navy }, line: { type: "none" } });
    iconCircle(s, await icon("FiFileText", COL.white), 0.8, 5.66, 0.53, COL.teal);
    s.addText("Centralized audit trail spans every step — evidence retained, approvals recorded, incident timeline updated", {
      x: 1.5, y: 5.55, w: 11.0, h: 0.75, fontSize: 13.5, color: COL.white, valign: "middle", margin: 0, isTextBox: true,
    });
    s.addText("Hosting, data flow and retention to be confirmed with Cognition — a key question for Monday.", {
      x: 0.6, y: 6.48, w: 12.1, h: 0.35, fontSize: 12, italic: true, color: COL.gray, align: "center", margin: 0, isTextBox: true,
    });
    s.addNotes("Numbered 1-8 in a loop: trigger to adapters across the top, evidence back to approved automation along the bottom. Nothing executes without step 7. Audit spans everything.");
  }

  // ---- Slide 9: demo vs enterprise table ----
  {
    const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Enterprise pilot" });
    s.addText("From laptop demo to enterprise pilot", { placeholder: "title" });
    const header = [
      { text: "Capability", options: { bold: true, color: COL.white, fill: { color: COL.navy } } },
      { text: "Demo today", options: { bold: true, color: COL.white, fill: { color: COL.navy } } },
      { text: "Enterprise pilot", options: { bold: true, color: COL.white, fill: { color: COL.navy } } },
    ];
    const rows = [
      ["Trigger", "Manual prompt in Devin CLI", "Approved event trigger + Devin OnCall"],
      ["Scheduler", "Python JSON stub", "Version-specific CAWA REST adapter"],
      ["Logs & database", "Synthetic strings", "Scoped log reader; database diagnostics only if approved"],
      ["Knowledge", "Reviewer answer key", "Approved SOPs and historical incidents"],
      ["Identity", "Local simulation", "Dedicated service identity, scoped roles, approved vault"],
      ["Recovery", "Recommendation only", "Human-approved runbook with post-action validation"],
      ["Tracking", "Terminal log + JSONL audit", "Incident timeline and centralized audit records"],
    ];
    const body = rows.map((r, i) =>
      r.map((cell, c) => ({
        text: cell,
        options: {
          color: c === 0 ? COL.navy : COL.ink,
          bold: c === 0,
          fill: { color: i % 2 ? COL.light : COL.white },
        },
      }))
    );
    s.addTable([header, ...body], {
      x: 0.6, y: 1.55, w: 12.13,
      colW: [2.6, 4.2, 5.33],
      fontSize: 13.5,
      rowH: 0.56,
      valign: "middle",
      border: { type: "solid", color: COL.line, pt: 0.75 },
      margin: 0.08,
    });
    s.addNotes("Same investigation workflow in both columns — only the connectors and controls harden. That is why the demo is a faithful preview of pilot behavior.");
  }

  // ---- Slide 10: access & owners ----
  {
    const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Enterprise pilot" });
    s.addText("Access requests and owners to confirm", { placeholder: "title" });
    const header = ["System", "What Devin needs", "Open question", "Owner to confirm"].map((t) => ({
      text: t, options: { bold: true, color: COL.white, fill: { color: COL.navy } },
    }));
    const rows = [
      ["CAWA REST API", "Job status, execution history, dependencies", "Access owner and approval path", "CAWA lead"],
      ["Teradata Unix server", "Application logs and batch scripts", "Server owner; approval and provisioning", "Client1 infra lead"],
      ["Teradata database", "Database diagnostics, only if logs aren't enough", "Separate decision — not yet requested", "To be identified"],
      ["ServiceNow / knowledge base", "Incident updates and SOPs, if integrated", "Later phase of the pilot", "Service Provider2"],
    ];
    const body = rows.map((r, i) =>
      r.map((cell, c) => ({
        text: cell,
        options: { color: c === 0 ? COL.navy : COL.ink, bold: c === 0, fill: { color: i % 2 ? COL.light : COL.white } },
      }))
    );
    s.addTable([header, ...body], {
      x: 0.6, y: 1.55, w: 12.13,
      colW: [2.7, 3.9, 3.23, 2.3],
      fontSize: 13,
      rowH: 0.72,
      valign: "middle",
      border: { type: "solid", color: COL.line, pt: 0.75 },
      margin: 0.08,
    });
    // chips row
    const chips = [
      ["FiUsers", "Coordination & escalation — Client1 engagement manager"],
      ["FiUserCheck", "Sponsors — two executives (one still to confirm)"],
      ["FiKey", "Recommendation — start read-only; actions come later"],
    ];
    let cx = 0.6;
    const widths = [3.85, 4.5, 3.78];
    for (let i = 0; i < chips.length; i++) {
      const [ic, label] = chips[i];
      s.addShape("roundRect", { x: cx, y: 5.85, w: widths[i], h: 0.7, rectRadius: 0.12, fill: { color: COL.lightTeal }, line: { type: "none" } });
      iconCircle(s, await icon(ic, COL.white), cx + 0.13, 5.955, 0.49, COL.teal);
      s.addText(label, { x: cx + 0.72, y: 5.85, w: widths[i] - 0.82, h: 0.7, fontSize: 11.5, color: COL.navy, valign: "middle", margin: 0, isTextBox: true });
      cx += widths[i] + 0.15;
    }
    s.addText("Capture per dependency: requester, approver, ticket, owner and target date.", {
      x: 0.6, y: 6.68, w: 12.1, h: 0.35, fontSize: 12, italic: true, color: COL.gray, margin: 0, isTextBox: true,
    });
    s.addNotes("This is Monday's working agenda. Only CAWA and the Teradata Unix server are explicitly requested; the database row is flagged as a separate decision.");
  }

  // ---- Slide 11: pilot plan ----
  {
    const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Enterprise pilot" });
    s.addText("Pilot plan — read-only first, actions earned later", { placeholder: "title" });
    const steps = [
      ["Define the use case", "One representative job chain; capture today's time-to-diagnosis and analyst minutes as the baseline"],
      ["Confirm the architecture", "Hosting, data flow, evidence retention and log filtering agreed with Cognition"],
      ["Assign access ownership", "Requester, approver, ticket, owner and target date for each dependency"],
      ["Build read-only integration", "Map real CAWA endpoints in test; verify the identity cannot change jobs"],
      ["Connect the trigger", "Incident ID, run ID and UTC window; deduplicated; drafts stay under analyst review"],
      ["Run in shadow mode", "Unseen cases vs. independently confirmed causes; accuracy, time and effort tracked"],
      ["Evaluate recovery separately", "Per action: prerequisites, approver, replay checks, stop conditions, rollback"],
      ["Prepare operational handoff", "Support ownership, escalation, and a tested switch back to the manual process"],
    ];
    const colX = [0.6, 6.75], cw2 = 5.98;
    for (let i = 0; i < steps.length; i++) {
      const col = i < 4 ? 0 : 1;
      const y = 1.5 + (i % 4) * 1.32;
      const x = colX[col];
      s.addShape("ellipse", { x, y: y + 0.08, w: 0.52, h: 0.52, fill: { color: i === 5 ? COL.coral : COL.teal }, line: { type: "none" } });
      s.addText(String(i + 1), { x, y: y + 0.08, w: 0.52, h: 0.52, fontSize: 16, bold: true, color: COL.white, align: "center", valign: "middle", margin: 0, isTextBox: true });
      s.addText([
        { text: steps[i][0] + "\n", options: { bold: true, fontSize: 14, color: COL.navy } },
        { text: steps[i][1], options: { fontSize: 11.5, color: COL.gray } },
      ], { x: x + 0.7, y: y - 0.05, w: cw2 - 0.7, h: 1.25, margin: 0, isTextBox: true });
    }
    s.addText("Shadow mode (step 6) is the gate: acceptance thresholds agreed with sponsors before any action tier is enabled.", {
      x: 0.6, y: 6.75, w: 12.1, h: 0.35, fontSize: 12, italic: true, color: COL.gray, align: "center", margin: 0, isTextBox: true,
    });
    s.addNotes("Eight steps from the runbook, compressed. The coral step is the decision gate: shadow-mode metrics against the agreed baseline decide whether remediation is ever switched on.");
  }

  // =======================================================================
  pres.addSection({ title: "Decision" });

  // ---- Slide 12: the ask (dark) ----
  {
    const s = pres.addSlide({ masterName: "DARK", sectionTitle: "Decision" });
    s.addText("The ask for Monday", {
      x: 0.8, y: 0.7, w: 11.7, h: 0.9, fontSize: 36, bold: true, color: COL.white, margin: 0, isTextBox: true,
    });
    const asks = [
      ["FiKey", "Confirm access owners", "CAWA and Teradata Unix: owner, approver and target date for each request"],
      ["FiTarget", "Agree the pilot scope", "One job chain, read-only investigation — remediation is a later, separate decision"],
      ["FiSearch", "Put Cognition on the spot", "Hosting, end-to-end data flow, approval controls, audit — answers on record"],
      ["FiBarChart2", "Define success up front", "Correct diagnoses on unseen incidents, MTTR vs. baseline, analyst effort saved"],
    ];
    let y = 1.85;
    for (const [ic, head, sub] of asks) {
      s.addShape("roundRect", { x: 0.8, y, w: 11.7, h: 1.02, rectRadius: 0.12, fill: { color: COL.navy2 }, line: { type: "none" } });
      iconCircle(s, await icon(ic, COL.white), 1.05, y + 0.2, 0.62, COL.teal);
      s.addText([
        { text: head + "   ", options: { bold: true, fontSize: 16, color: COL.white } },
        { text: sub, options: { fontSize: 13.5, color: COL.ice } },
      ], { x: 1.85, y, w: 10.4, h: 1.02, valign: "middle", margin: 0, isTextBox: true });
      y += 1.17;
    }
    s.addText([
      { text: "Kickoff — December 21 · Place1      ", options: { bold: true, color: COL.amber } },
      { text: "Demo runs today on this laptop: python3 lab/batch_lab.py", options: { color: COL.ice } },
    ], { x: 0.8, y: 6.65, w: 11.7, h: 0.45, fontSize: 14, margin: 0, isTextBox: true });
    s.addNotes("Close on the four asks and the date. Offer the live demo immediately after — it runs offline on this laptop in under a minute.");
  }

  await pres.writeFile({ fileName: "Devin_OnCall_Pilot.pptx" });
  const { applyTheme } = require(process.env.APPLY_THEME_PATH);
  await applyTheme("Devin_OnCall_Pilot.pptx", THEME);
  console.log("Wrote Devin_OnCall_Pilot.pptx");
}

main().catch((e) => { console.error(e); process.exit(1); });
