// deck.js — the web version of the slide deck. Pages follow the PPT (order, wording, examples, photos, captions);
// the interactive parts come from the old dashboard (app.js, play.js). Loaded last, before init() runs.
"use strict";
{
  /* ---------------------------------------------------------------- pages, in PPT order, then backup */
  const P = (id, title, group) => ({ id, title, group });
  SECTIONS.length = 0;
  SECTIONS.push(
    P("title", "Title", ""),
    P("sources", "Where logs come from", "Introduction"), P("devices", "Log to chatbot", "Introduction"), P("roadmap", "Structure", "Introduction"),
    P("sec1", "01 · The problem", "The problem"), P("jobs", "One value, two jobs", "The problem"), P("fixes2", "Both usual fixes fail", "The problem"), P("threat", "Threat model", "The problem"),
    P("sec2", "02 · The method", "The method"), P("record2", "Keep the whole record", "The method"), P("rule", "Two questions per line", "The method"),
    P("steps", "Step by step", "The method"), P("alias", "The map and the key", "The method"), P("renamewhy", "Why rename", "The method"),
    P("sec3", "03 · The evidence", "The evidence"), P("data", "Test data", "The evidence"), P("prior", "Methods compared", "The evidence"),
    P("frontier", "All methods", "The evidence"), P("cost", "Cost and leak test", "The evidence"), P("when", "By question type", "The evidence"),
    P("sec4", "04 · Scope & limits", "Scope & limits"), P("recall", "What can break it", "Scope & limits"), P("future", "Future work", "Scope & limits"),
    P("conclusion", "Conclusion", "End"), P("thanks", "Thank you", "End"), P("refs", "References", "End"), P("credits", "Image credits", "End"),
    P("demo", "Four prompts", "Backup"), P("fixes", "Three fixes, measured", "Backup"), P("fit", "Fill in detail", "Backup"), P("record", "Record links", "Backup"),
    P("setup", "How one test runs", "Backup"), P("persrc", "Per log source", "Backup"), P("budget", "Any budget", "Backup"), P("design", "Design choices", "Backup"), P("limits", "Other limits", "Backup"),
  );
  Object.assign(NOTES, PPT_NOTES);
  const idx = (id) => SECTIONS.findIndex((s) => s.id === id);
  const T_ = [];
  const later = (fn, ms) => T_.push(setTimeout(fn, REDUCE ? 0 : ms));
  const stopAll = () => { T_.forEach(clearTimeout); T_.length = 0; clearInterval(stTimer); stTimer = 0; const b = $("#stPlay"); if (b) b.textContent = "▶ Play"; };
  const prevBefore = BEFORE_GO;
  BEFORE_GO = () => { stopAll(); prevBefore?.(); };

  /* ---------------------------------------------------------------- count-up for [data-count] */
  function countIn(root) {
    $$("[data-count]", root).forEach((el) => {
      const to = +el.dataset.count, dec = +(el.dataset.dec || 0);
      const fmt = (v) => (dec ? v.toFixed(dec) : Math.round(v).toLocaleString("en-US"));
      if (REDUCE) { el.textContent = fmt(to); return; }
      const t0 = performance.now(), dur = 1100;
      const step = (now) => { const p = Math.min(1, (now - t0) / dur); el.textContent = fmt(to * ease(p)); if (p < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
  }

  /* ---------------------------------------------------------------- 2 · where these logs come from */
  const EXTRA = { speaker: ["serial", "SN-55A1"], camera: ["serial", "CAM-30F7"], doorbell: ["phone", "+1-202-555-0185"], lock: ["serial", "LK-9921"],
    thermostat: ["serial", "TH-2048"], lights: ["serial", "HUB-7"], plug: ["phone", "+1-202-555-0185"], router: ["serial", "RT-0R1"] };
  const CHIP = { customer: "acc", "e-mail": "mail", serial: "ser", phone: "phone" };
  let srcTimer = 0;
  function playSource(k) {
    clearTimeout(srcTimer);
    $$("#srcGrid .ptile").forEach((b) => b.setAttribute("aria-pressed", b.dataset.d === k));
    const d = DEVICES.find((x) => x[0] === k), ex = EXTRA[k];
    const parts = [[d[2].replace(/ · $/, "  "), null], ["customer: ", null], ["Alan", "customer"], ["  e-mail: ", null], ["alan@example.com", "e-mail"], [`  ${ex[0]}: `, null], [ex[1], ex[0]]];
    const total = parts.reduce((n, p) => n + p[0].length, 0);
    let i = 0;
    const lit = new Set();
    const tick = () => {
      i = REDUCE ? total : i + 2;
      let left = i, html = "";
      lit.clear();
      for (const [t, kind] of parts) {
        if (left <= 0) break;
        const piece = esc(t.slice(0, left)); left -= t.length;
        if (kind) { html += `<span class="v secret">${piece}</span>`; if (left >= 0) lit.add(CHIP[kind]); } else html += piece;
      }
      $("#srcLine").innerHTML = `<span class="mono">${html}</span>${i < total ? '<span class="cur"></span>' : ""}`;
      $$("#sources .src-chip").forEach((c) => c.classList.toggle("hit", lit.has(c.dataset.k)));
      if (i < total) srcTimer = setTimeout(tick, 18);
    };
    tick();
  }

  /* ---------------------------------------------------------------- 7 · both usual fixes fail */
  function playFixes2() {
    const cs = $$("#fixes2 .fx2");
    cs.forEach((c) => c.classList.remove("go"));
    cs.forEach((c, k) => later(() => { c.classList.add("go"); countIn(c); }, 250 + k * 900));
  }

  /* ---------------------------------------------------------------- 10 · keep the whole record */
  function playRecord2() {
    const cs = $$("#record2 .r3");
    cs.forEach((c) => c.classList.remove("go"));
    cs.forEach((c, k) => later(() => { c.classList.add("go"); countIn(c); }, 250 + k * 1100));
  }

  /* ---------------------------------------------------------------- 12 · DARK step by step */
  const STEP_TXT = [
    ["Split", "Cut the log into lines and group them into records, one per customer.", [["rA", "Alan's record"], ["rB", "Bob's record"], ["rC", "Carol's record"]]],
    ["Find", "The question names Alan, so Alan's record is the one we need.", [["rA", "the record we need"]]],
    ["Label", "Ask the two questions for every line: is it sensitive (S)? is it needed (N)?", [["S", "sensitive"], ["N", "needed"]]],
    ["Act", "Rename Alan to User A, delete the other secrets, keep Alan's record, mark the rest as fill.", [["R", "rename"], ["D", "delete"], ["K", "keep"], ["F", "fill: only if space is left"]]],
    ["Fit", "Write User A into the question too. Alan's record goes in first, then fill lines until the budget is full; the rest is left out.", [["K", "in: Alan's record"], ["F", "in: fill lines"], ["out", "left out"]]],
  ];
  const TAGC = { S: "c-delete st-s", N: "c-keep", R: "c-rename", D: "c-delete", K: "c-keep", F: "c-fill", rA: "rA", rB: "rB", rC: "rC", out: "out" };
  let stN = 1, stTimer = 0;
  function stepTo(n) {
    stN = clamp(n, 1, 5);
    $$("#stCards .stc").forEach((b) => { const k = +b.dataset.s; b.classList.toggle("on", k === stN); b.classList.toggle("done", k < stN); });
    const keep = KEEP.dark;
    const qv = stN >= 5 ? `<span class="v alias">User A</span>` : `<span class="v secret${stN === 2 ? " found" : ""}">Alan</span>`;
    $("#stQ").innerHTML = `Which device belongs to ${qv}?`;
    let lastRec = undefined;
    $("#stLog").innerHTML = LOG.map((l, i) => {
      const segs = l.s.map((g) => (typeof g === "string" ? esc(g) : stN >= 4 ? segHTML(g, "dark", 3) : `<span class="v secret">${g.a ? ACC[g.a] : OWN[g.o]}</span>`)).join("");
      const cls = ["ln", "st-ln"];
      if (l.rec) cls.push("rec-" + l.rec);
      if (stN === 2 && l.rec !== "A") cls.push("dim");
      if (stN >= 2 && l.rec === "A") cls.push("rec-a");
      if (stN === 5 && !keep.has(i)) cls.push("drop");
      let tags = "";
      if (stN === 3) {
        const sens = l.s.some((g) => typeof g !== "string"), need = l.rec === "A";
        tags = (sens ? '<span class="tag c-delete st-s">S</span>' : "") + (need ? '<span class="tag c-keep">N</span>' : "");
      } else if (stN >= 4) tags = lineOps(i).map((o) => `<span class="tag c-${o}">${OPL[o]}</span>`).join("");
      const head = stN === 1 && l.rec !== lastRec && l.rec ? `<span class="st-rec rec-${l.rec}">record ${"ABC".indexOf(l.rec) + 1}</span>` : "";
      lastRec = l.rec;
      return `<div class="${cls.join(" ")}" style="--i:${i}"><span class="no">${i + 1}</span><span class="st-tags">${tags}</span><span class="body">${segs}${head}</span></div>`;
    }).join("");
    const [name, txt, leg] = STEP_TXT[stN - 1];
    $("#stNow").innerHTML = `<div class="st-k">Step ${stN} of 5</div><div class="st-name">${name}</div><p>${txt}</p>`;
    $("#stLegend").innerHTML = leg.map(([k, t]) => `<span><i class="tag ${TAGC[k]}">${k.length === 1 ? k : ""}</i>${t}</span>`).join("");
    if (stN === 5) {
      const P5 = pack(50), used = P5.used, pct = (used / TOTAL_TOK) * 100;
      $("#stBud").innerHTML = `<div class="st-k">Prompt length</div><div class="st-bar"><i style="width:${pct}%"></i><b style="left:50%"></b></div><div class="muted"><b>${Math.round(pct)}%</b> of the log · budget 50%</div>`;
    } else $("#stBud").innerHTML = "";
  }
  function playSteps() {
    if (stTimer) { clearInterval(stTimer); stTimer = 0; $("#stPlay").textContent = "▶ Play"; return; }
    stepTo(1);
    $("#stPlay").textContent = "❚❚ Pause";
    stTimer = setInterval(() => { if (stN >= 5) { clearInterval(stTimer); stTimer = 0; $("#stPlay").textContent = "▶ Play"; return; } stepTo(stN + 1); }, REDUCE ? 900 : 2600);
  }

  /* ---------------------------------------------------------------- 14 · why rename instead of blanking out */
  CHARTS.renamebars = {
    grow: true, dur: 900,
    draw(el, t = 1) {
      const { svg, w, h } = frame(el);
      const m = { l: 44, r: 10, t: 34, b: 64 }, y = lin(0, 1, h - m.b, m.t);
      gridY(svg, y, [0, 0.25, 0.5, 0.75, 1], m.l, w - m.r, (v) => v.toFixed(2));
      T(svg, 12, (m.t + h - m.b) / 2, "F1", "axlbl", { transform: `rotate(-90 12 ${(m.t + h - m.b) / 2})`, "text-anchor": "middle" });
      const G = [["Single-hop", 0.96, 0.17, "+0.79", "[+0.74, +0.84]"], ["Two-hop", 0.67, 0.1, "+0.57", "[+0.51, +0.64]"]];
      const gw = (w - m.l - m.r) / 2, bw = Math.min(70, gw * 0.3);
      S("rect", { x: m.l + 4, y: 8, width: 12, height: 12, rx: 3, style: "fill:var(--teal)" }, svg); T(svg, m.l + 22, 18, "Rename (DARK)", "lbl-s");
      S("rect", { x: m.l + 140, y: 8, width: 12, height: 12, rx: 3, style: "fill:var(--g3)" }, svg); T(svg, m.l + 158, 18, "One blank", "lbl-s");
      G.forEach(([g, a, b, d, ci], i) => {
        const cx = m.l + gw * i + gw / 2;
        [[a, "var(--teal)"], [b, "var(--g3)"]].forEach(([v, col], k) => {
          const x = cx - bw - 4 + k * (bw + 8), top = y(v * t);
          S("rect", { x, y: top, width: bw, height: y(0) - top, rx: 6, style: `fill:${col}` }, svg);
          if (t > 0.9) T(svg, x + bw / 2, top - 8, v.toFixed(2), "lbl-b", { "text-anchor": "middle" });
        });
        T(svg, cx, h - m.b + 20, g, "lbl", { "text-anchor": "middle", style: "font-weight:650" });
        if (t > 0.9) {
          T(svg, cx, h - 14, `Δ ${d}`, "lbl-b", { "text-anchor": "end", style: "fill:var(--teal);font-size:18px" });
          T(svg, cx + 6, h - 14, ci, "lbl-s", { "text-anchor": "start" });
        }
      });
    },
  };
  let nbTimer = 0;
  function askNB(i, flash = true) {
    $$("#nbSeg button").forEach((b) => b.setAttribute("aria-pressed", +b.dataset.i === i));
    const devs = ["porch camera", "hall lamp", "desk plug"];
    $("#nbQ").textContent = "User " + "ABC"[i];
    $("#nbB").textContent = devs[i];
    $$("#renamewhy .blank .nb-r").forEach((r) => { r.classList.remove("hit", "amb"); if (flash) { void r.offsetWidth; r.classList.add("amb"); } });
    $$("#renamewhy .names .nb-r").forEach((r) => { r.classList.toggle("hit", +r.dataset.i === i); r.classList.remove("amb"); });
  }

  /* ---------------------------------------------------------------- 17 · Table II ↔ prior map */
  function t2view(v) {
    $$("#t2seg button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === v));
    $("#t2t").hidden = v !== "t"; $$("#prior .t2m").forEach((e) => (e.hidden = v !== "m"));
    if (v === "m") { renderPrior(); draw("prior", true); }
  }
  function pickPrior(id) {
    t2view("m");
    state.prior = id;
    renderPrior(); draw("prior");
    $$("#t2 tr[data-id]").forEach((r) => r.classList.toggle("sel", r.dataset.id === id));
  }

  /* ---------------------------------------------------------------- page entry */
  const enter = (id, fn) => { const old = ON_ENTER[id]; ON_ENTER[id] = () => { old?.(); fn(); }; };
  ON_ENTER.sources = () => { countIn($("#sources")); later(() => playSource("camera"), 500); };
  ON_ENTER.fixes2 = () => { $$("#fixes2 .fx2").forEach((c) => c.classList.remove("go")); later(playFixes2, 700); };
  ON_ENTER.record2 = () => { $$("#record2 .r3").forEach((c) => c.classList.remove("go")); later(playRecord2, 500); };
  ON_ENTER.steps = () => stepTo(1);
  ON_ENTER.renamewhy = () => { askNB(1, false); later(() => askNB(1), 900); };
  ON_ENTER.data = () => countIn($("#data"));
  enter("prior", () => t2view("t"));
  enter("prior", () => $$("#t2 tr[data-id]").forEach((r) => r.classList.toggle("sel", r.dataset.id === state.prior)));
  enter("frontier", () => countIn($("#frontier")));
  ON_ENTER.cost = () => { renderCost(); initWaffles(); };
  enter("when", () => countIn($("#when")));

  /* ---------------------------------------------------------------- wiring (runs before init) */
  $$("#srcGrid .ptile").forEach((b) => b.addEventListener("click", () => playSource(b.dataset.d)));
  $("#fx2Play").addEventListener("click", playFixes2);
  $("#r3Play").addEventListener("click", playRecord2);
  $$("#record2 .r3").forEach((c) => c.addEventListener("click", () => { c.classList.remove("go"); void c.offsetWidth; c.classList.add("go"); countIn(c); }));
  $$("#stCards .stc").forEach((b) => b.addEventListener("click", () => { if (stTimer) playSteps(); stepTo(+b.dataset.s); }));
  $("#stPlay").addEventListener("click", playSteps);
  $("#stPrev").addEventListener("click", () => { if (stTimer) playSteps(); stepTo(stN - 1); });
  $("#stNext").addEventListener("click", () => { if (stTimer) playSteps(); stepTo(stN + 1); });
  $$("#nbSeg button").forEach((b) => b.addEventListener("click", () => askNB(+b.dataset.i)));
  $$("#t2 tr[data-id]").forEach((r) => {
    r.addEventListener("click", () => pickPrior(r.dataset.id));
    r.addEventListener("keydown", (e) => { if (e.key === "Enter") pickPrior(r.dataset.id); });
  });
  $$("#t2seg button").forEach((b) => b.addEventListener("click", () => t2view(b.dataset.v)));
  // page 8: two examples, company support (tested) and home router (same rule, not tested)
  $$("#sceneSeg button").forEach((b) => b.addEventListener("click", () => {
    state.scene = +b.dataset.sc;
    $$("#sceneSeg button").forEach((x) => x.setAttribute("aria-pressed", x === b));
    $$("#threat .plug").forEach((p) => (p.hidden = +p.dataset.scene !== state.scene));
    draw("threat");
  }));
  NOTES.threat = ["First example, the home router: the home's devices report to the router, the local processor that only builds the prompt and sends it to the LLM. DARK runs on the router, so only User A leaves the home; the map and the key stay at home. Same rule, but we did not test this setting.",
    "Second example, press 'Company support': this is the setting we tested. The engineer's question and the operation log go through DARK inside the company before anything is sent.",
    ...(NOTES.threat || [])];
  $$(".dv-go").forEach((b) => b.addEventListener("click", () => go(state.page + 1)));
  stepTo(1);
}
