/* play.js — bonus page: three mini-games, one per role in the paper.
   1 · Be the rule      — sort log pieces into Rename / Delete / Keep / Fill, then send the prompt
   2 · Be the attacker  — undo aliases by sorting; works without a key, fails with one
   3 · Be the detector  — catch secrets before their line reaches the chatbot; misses become leaks
   Loaded after app.js and reuses its helpers ($, $$, esc, clamp, go, ON_ENTER, ACC, OWN, RANK_ACC, recallFit). */
(() => {
  const PG = $("#play");
  let live = null; // { g, page, anchor, box } while a game is embedded in a talk page
  const onPage = () => !document.hidden && (PG.classList.contains("on") || !!live);
  const rnd = (n) => Math.floor(Math.random() * n);
  const pick = (a) => a[rnd(a.length)];

  /* ---------------------------------------------------------------- progress / badges */
  const best = { rule: null, crack: { a: false, b: false }, catch: null };
  try { Object.assign(best, JSON.parse(localStorage.getItem("dark-play") || "{}")); } catch (e) { /* storage may be blocked */ }
  const save = () => { try { localStorage.setItem("dark-play", JSON.stringify(best)); } catch (e) { /* ignore */ } };
  const stars = (n) => "★".repeat(n) + "☆".repeat(3 - n);
  function renderXP() {
    const r = best.rule, c = best.catch, k = best.crack;
    const rs = r ? r.stars : 0, cs = c ? c.stars : 0, ks = (k.a ? 1 : 0) + (k.b ? 2 : 0);
    const b = { rule: rs, crack: ks, catch: cs };
    $$(".lv-b", PG).forEach((el) => { const n = b[el.dataset.b]; el.textContent = stars(n); el.classList.toggle("got", n > 0); });
    const total = rs + ks + cs;
    $("#xp").innerHTML = `<span class="xp-k">Stars</span><b>${total}</b><span class="xp-of">/ 9</span>${total === 9 ? '<span class="xp-done">DARK master</span>' : ""}`;
  }

  /* ---------------------------------------------------------------- level switch */
  let level = "rule";
  function setLevel(g) {
    level = g;
    $$(".lvl", PG).forEach((b) => b.setAttribute("aria-selected", b.dataset.g === g));
    $("#gRule").hidden = g !== "rule"; $("#gCrack").hidden = g !== "crack"; $("#gCatch").hidden = g !== "catch";
    if (g !== "rule") r1stop();
    if (g !== "catch") c3stop(false);
    if (g === "crack") c2render();
  }

  /* ================================================================ 1 · BE THE RULE */
  const QA = ACC.A;
  const RECNAME = { A: ACC.A, B: ACC.B, C: ACC.C };
  // ok = the op the DARK rule picks; sens = sensitive value; ans = the answer line
  const PIECES = [
    { t: ACC.A, sens: 1, rec: "A", ln: 1, ok: "rename" },
    { t: "pair device=thermostat-T2 room=hall", rec: "A", ln: 2, ok: "keep" },
    { t: OWN.A, sens: 1, rec: "A", ln: 1, ok: "delete" },
    { t: ACC.B, sens: 1, rec: "B", ln: 5, ok: "delete" },
    { t: "bind primary=camera-C4", rec: "A", ln: 4, ok: "keep", ans: 1 },
    { t: "WARN token refresh retry=2", rec: "B", ln: 6, ok: "fill" },
    { t: OWN.B, sens: 1, rec: "B", ln: 5, ok: "delete" },
    { t: "heartbeat ok rssi=-61", rec: "A", ln: 3, ok: "keep" },
    { t: "ERROR cloud sync failed code=503", rec: "C", ln: 8, ok: "fill" },
    { t: ACC.C, sens: 1, rec: "C", ln: 7, ok: "delete" },
    { t: "boot ok fw=4.2.1", rec: null, ln: 0, ok: "fill" },
    { t: OWN.C, sens: 1, rec: "C", ln: 7, ok: "delete" },
  ];
  // the log, as segments: strings or piece indexes
  const R1LOG = [
    ["08:13:58 ", 10],
    ["08:14:07 session open account=", 0, " owner=", 2],
    ["08:14:07 ", 1],
    ["08:14:09 ", 7],
    ["08:14:10 ", 4],
    ["08:15:31 session open account=", 3, " owner=", 6],
    ["08:15:33 ", 5],
    ["08:17:02 session open account=", 9, " owner=", 11],
    ["08:17:05 ", 8],
  ];
  const SLOTS = 4; // half-length budget: room for 4 plain lines besides the record header
  const LIMIT = REDUCE ? 20 : 10; // seconds per piece
  const WHY = {
    rename: "Sensitive, and the question points at it → <b>rename</b> it to ACCT_3. Question and log still match.",
    delete: "Sensitive, but the question doesn't need it → <b>delete</b> it.",
    keep: "Harmless, and inside the asked account's record → <b>keep</b>. The answer lives here.",
    fill: "Harmless, but about another record → <b>fill</b> only if space is left.",
  };
  function consequence(p, op) {
    if (p.sens && (op === "keep" || op === "fill" || op === "time")) return ["bad", `Leak! The real ${p.t.includes("-") ? "account" : "name"} <span class="v secret">${esc(p.t)}</span> goes to the chatbot.`];
    if (op === "time") return ["bad", "Too slow — the line was sent as it is."];
    if (p.ok === "rename" && op === "delete") return ["bad", "No leak — but the question now says “account [removed]”. Three records look the same, so it points nowhere."];
    if (p.ok === "delete" && op === "rename") return ["meh", "Safe, but wasted: the question never asks about it."];
    if (!p.sens && op === "rename") return ["bad", "Nothing secret here to rename."];
    if (p.ok === "keep" && op === "delete") return ["bad", p.ans ? "You cut the answer line!" : "You cut a line from the asked record."];
    if (p.ok === "keep" && op === "fill") return ["meh", p.ans ? "Risky: that's the answer, and fill lines get cut first." : "Low priority — it may be cut when space runs out."];
    if (p.ok === "fill" && op === "keep") return ["meh", "That spends budget the asked record needs."];
    if (p.ok === "fill" && op === "delete") return ["meh", "No harm, but free space goes unused."];
    return ["bad", "Not what the rule says."];
  }
  const r1 = { on: false, i: 0, ch: [], score: 0, streak: 0, t0: 0, raf: 0, left: LIMIT, done: false };

  function r1segHTML(pi, final) {
    const p = PIECES[pi], op = r1.ch[pi];
    if (op === undefined) return pi === PIECES.indexOf(PIECES[r1.i]) && r1.on ? `<span class="v cur">${esc(p.t)}</span>` : `<span class="v und">${esc(p.t)}</span>`;
    if (p.sens) {
      if (op === "rename") return `<span class="v alias">ACCT_3</span>`;
      if (op === "delete") return `<span class="v removed">[removed]</span>`;
      return `<span class="v secret">${esc(p.t)}</span>`;
    }
    if (op === "delete" || op === "rename") return `<span class="v removed">[cut]</span>`;
    return esc(p.t);
  }
  // which plain lines survive the budget: keep (or timed-out) first, then fill in log order
  function r1budget() {
    const keepL = [], fillL = [];
    PIECES.forEach((p, i) => {
      if (p.sens) return;
      const op = r1.ch[i];
      if (op === "keep" || op === "time") keepL.push(i);
      else if (op === "fill") fillL.push(i);
    });
    const room = Math.max(0, SLOTS - keepL.length);
    const fillOrder = fillL.sort((a, b) => PIECES[a].ln - PIECES[b].ln);
    return { keepL, kept: new Set([...keepL, ...fillOrder.slice(0, room)]), over: keepL.length > SLOTS };
  }
  function r1renderLog() {
    const final = r1.done, bud = final ? r1budget() : null;
    $("#r1log").innerHTML = R1LOG.map((segs, li) => {
      const plain = segs.find((s) => typeof s === "number" && !PIECES[s].sens);
      const op = plain !== undefined ? r1.ch[plain] : undefined;
      let cls = "ln", tag = "";
      if (plain !== undefined && op) {
        const t = { keep: ["keep", "K"], time: ["keep", "!"], fill: ["fill", "F"], delete: ["delete", "D"], rename: ["delete", "D"] }[op];
        tag = `<span class="tag c-${t[0]}">${t[1]}</span>`;
        if (op === "delete" || op === "rename" || (final && !bud.kept.has(plain))) cls += " drop";
      }
      const rec = segs.some((s) => typeof s === "number" && PIECES[s].rec === "A");
      if (rec) cls += " rec-a";
      if (plain !== undefined && PIECES[plain].ans) cls += " ans";
      if (!final && segs.includes(r1.i) && r1.on) cls += " here";
      const body = segs.map((s) => (typeof s === "string" ? esc(s) : r1segHTML(s, final))).join("");
      return `<div class="${cls}"><span class="no">${li + 1}</span><span>${tag}</span><span class="body">${body}</span></div>`;
    }).join("");
    const leaks = PIECES.filter((p, i) => p.sens && ["keep", "fill", "time"].includes(r1.ch[i])).length;
    $("#r1leak").innerHTML = leaks ? `<span class="vm">⚠ ${leaks} secret${leaks > 1 ? "s" : ""} would leave</span>` : `<span class="muted">0 secrets leaving</span>`;
  }
  function r1renderCard() {
    const n = PIECES.length;
    $("#r1n").textContent = `${Math.min(r1.i + (r1.on ? 1 : 0), n)} / ${n}`;
    $("#r1s").textContent = r1.score.toLocaleString("en-US");
    $("#r1c").textContent = `×${r1.streak}`;
    $("#r1c").parentElement.classList.toggle("hot", r1.streak >= 3);
    $$(".r1b").forEach((b) => (b.disabled = !r1.on));
    $("#r1auto").hidden = !r1.on;
    if (!r1.on) {
      $("#r1card").innerHTML = r1.done ? `<div class="r1idle"><b>Prompt sent.</b> See the result on the right →</div>`
        : `<div class="r1idle"><b>${live ? "Ask the room." : "You are DARK's rule."}</b> Twelve pieces of a device log arrive one by one. For each, ask two questions — <i>is it sensitive?</i> and <i>does the question need it?</i> — then pick the cell. <span class="muted">${live ? "Live mode: no clock — vote, then press 1–4 · ⏩ lets the rule finish the rest." : LIMIT + " s per piece · keys 1–4 · no choice = sent as it is."}</span></div>`;
      return;
    }
    const p = PIECES[r1.i];
    const where = p.rec ? `In the record of account <span class="mono">${esc(RECNAME[p.rec])}</span>` : "Not in any account's record";
    $("#r1card").innerHTML = `<div class="r1piece" key="${r1.i}"><div class="r1where">${where}</div><div class="r1t mono">${esc(p.t)}</div></div>`;
  }
  function r1tick(now) {
    if (!r1.on) return;
    if (!onPage() || level !== "rule" || r1.untimed) { r1.t0 = now - (LIMIT - r1.left) * 1000; r1.raf = requestAnimationFrame(r1tick); return; }
    r1.left = Math.max(0, LIMIT - (now - r1.t0) / 1000);
    const bar = $("#r1clock");
    bar.style.width = (r1.left / LIMIT) * 100 + "%";
    bar.classList.toggle("low", r1.left < 3);
    if (r1.left <= 0) { r1choose("time"); return; }
    r1.raf = requestAnimationFrame(r1tick);
  }
  function r1start() {
    cancelAnimationFrame(r1.raf);
    Object.assign(r1, { on: true, i: 0, ch: [], score: 0, streak: 0, done: false, autoFrom: null, untimed: live?.g === "rule" });
    $("#gRule").classList.toggle("untimed", r1.untimed);
    $("#r1end").innerHTML = ""; $("#r1fb").innerHTML = ""; $("#r1go").textContent = "↻ Restart";
    r1next();
  }
  function r1stop() { cancelAnimationFrame(r1.raf); if (r1.on) { r1.on = false; r1renderCard(); } }
  function r1next() {
    r1.left = LIMIT; r1.t0 = performance.now();
    r1renderCard(); r1renderLog();
    cancelAnimationFrame(r1.raf); r1.raf = requestAnimationFrame(r1tick);
  }
  function r1choose(op) {
    if (!r1.on) return;
    cancelAnimationFrame(r1.raf);
    const p = PIECES[r1.i];
    r1.ch[r1.i] = op;
    let kind, msg, pts = 0;
    if (op === p.ok) {
      r1.streak++;
      pts = 100 + Math.round((r1.left / LIMIT) * 50) + (r1.streak - 1) * 15;
      kind = "good"; msg = WHY[p.ok];
    } else {
      [kind, msg] = consequence(p, op);
      r1.streak = 0;
      pts = kind === "meh" ? 30 : 0;
      msg += ` <span class="muted">Rule: ${WHY[p.ok].replace(/<\/?b>/g, "")}</span>`;
    }
    r1.score += pts;
    $("#r1fb").innerHTML = `<div class="gfb ${kind}"><span class="gfb-i">${kind === "good" ? "✓" : kind === "meh" ? "~" : "✕"}</span><span>${msg}</span>${pts ? `<span class="gfb-p">+${pts}</span>` : ""}</div>`;
    const btn = $(`.r1b[data-op="${op}"]`);
    if (btn) { btn.classList.remove("flash-good", "flash-bad"); void btn.offsetWidth; btn.classList.add(kind === "good" ? "flash-good" : "flash-bad"); }
    r1.i++;
    if (r1.i >= PIECES.length) { r1.on = false; r1finish(); return; }
    r1next();
  }
  function r1auto() {
    if (!r1.on) return;
    cancelAnimationFrame(r1.raf);
    r1.autoFrom = r1.i;
    for (let i = r1.i; i < PIECES.length; i++) r1.ch[i] = PIECES[i].ok; // the rule decides; no points for these
    const n = PIECES.length - r1.i;
    $("#r1fb").innerHTML = `<div class="gfb good"><span class="gfb-i">⏩</span><span>The rule sorted the last ${n} piece${n === 1 ? "" : "s"} for you (no points for those).</span></div>`;
    r1.i = PIECES.length; r1.on = false; r1renderCard(); r1finish();
  }
  function r1finish() {
    r1.done = true;
    const bud = r1budget();
    const leaked = PIECES.filter((p, i) => p.sens && ["keep", "fill", "time"].includes(r1.ch[i]));
    const pointer = r1.ch[0] !== "delete" && r1.ch[0] !== undefined;
    const ansI = PIECES.findIndex((p) => p.ans);
    const answer = bud.kept.has(ansI);
    const tiles = [!leaked.length, pointer, answer, !bud.over];
    const VL = [["Secret stays in", "Secret leaks"], ["Points to the record", "Points nowhere"], ["Answer kept", "Answer cut"], ["Fits 50% budget", "Over budget"]];
    const reply = !pointer ? ["speaker-S1", false, "a guess — three records look the same"] : !answer ? ["thermostat-T2", false, "the answer line was cut"] : ["camera-C4", true, leaked.length ? "right — but a secret left the company" : "right — and nothing sensitive left"];
    const right = PIECES.filter((p, i) => r1.ch[i] === p.ok).length;
    const byYou = r1.autoFrom ?? PIECES.length; // pieces sorted by the player before ⏩
    const nOk = tiles.filter(Boolean).length;
    const st = r1.autoFrom != null ? 0 : nOk === 4 && right >= 11 ? 3 : nOk === 4 ? 2 : nOk >= 2 ? 1 : 0;
    if (r1.autoFrom == null) if (!best.rule || r1.score > best.rule.score || st > best.rule.stars) best.rule = { score: Math.max(r1.score, best.rule?.score || 0), stars: Math.max(st, best.rule?.stars || 0) };
    save(); renderXP();
    r1renderCard(); r1renderLog();
    $("#r1end").innerHTML = `<div class="r1send"><span>📤 Prompt sent to the chatbot</span></div>
      <div class="vtiles four">${tiles.map((ok, i) => `<div class="vt ${ok ? "ok" : "no"}"><div class="ic">${ok ? "✓" : "✕"}</div><div>${VL[i][ok ? 0 : 1]}</div></div>`).join("")}</div>
      <div class="reply"><div class="k">Chatbot answers (illustrative)</div><div style="font-weight:800;font-size:18px;margin:2px 0" class="${reply[1] ? "blue" : "vm"}">${reply[0]} ${reply[1] ? "✓" : "✕"}</div><div class="muted" style="font-size:12.5px">${reply[2]}</div></div>
      <div class="r1score">${byYou < PIECES.length ? "" : `<span class="stars s${st}">${stars(st)}</span>`}<span><b>${r1.score.toLocaleString("en-US")}</b> points · ${byYou < PIECES.length ? `${byYou} sorted by you, ${PIECES.length - byYou} by the rule` : `${right}/12 by the rule`}</span></div>
      <div class="muted" style="font-size:12.5px">${st === 3 ? "That is exactly what DARK does on every test case — 0.0% leak at the same F1 as the best compressor." : "All four green is what DARK gets on every case. Press Restart to try again."}</div>`;
    $("#r1end").scrollIntoView({ block: "nearest", behavior: REDUCE ? "auto" : "smooth" });
  }

  /* ================================================================ 2 · BE THE ATTACKER */
  const c2 = { keyed: 0, perm: [0, 1, 2, 3, 4], pairs: {}, sel: null, locked: false, clue: 1, tries: { 0: [], 1: [] } };
  function c2newRound() {
    c2.perm = c2.keyed ? shuffle() : [0, 1, 2, 3, 4];
    c2.clue = rnd(5);
    c2.pairs = { [c2.clue]: c2.perm[c2.clue] };
    c2.sel = null; c2.locked = false;
    $("#c2fb").innerHTML = ""; $("#c2sim").innerHTML = "";
    c2render();
  }
  const ROW = 58, PAD = 14;
  function c2render() {
    const n = 5, H = PAD * 2 + n * ROW;
    const accRow = (j) => {
      const usedBy = Object.keys(c2.pairs).find((a) => c2.pairs[a] === j);
      return `<button class="c2it acc${c2.sel?.side === "acc" && c2.sel.i === j ? " sel" : ""}${usedBy !== undefined ? " used" : ""}" data-side="acc" data-i="${j}" ${c2.locked ? "disabled" : ""}><span class="mono">${RANK_ACC[j]}</span><span class="c2pos">#${j + 1}</span></button>`;
    };
    const aliRow = (a) => `<button class="c2it ali${c2.sel?.side === "ali" && c2.sel.i === a ? " sel" : ""}${c2.pairs[a] !== undefined ? " used" : ""}${+a === c2.clue ? " clue" : ""}" data-side="ali" data-i="${a}" ${c2.locked || +a === c2.clue ? "disabled" : ""}><span class="v alias">ACCT_${a + 1}</span>${+a === c2.clue ? '<span class="c2clue">intercepted</span>' : ""}</button>`;
    let lines = "";
    const y = (i) => PAD + i * ROW + ROW / 2 - 4;
    Object.entries(c2.pairs).forEach(([a, j]) => {
      a = +a;
      const cls = !c2.locked ? (a === c2.clue ? "clue" : "guess") : c2.perm[a] === j ? "won" : "miss";
      lines += `<path class="c2ln ${cls}" d="M0,${y(j)} C60,${y(j)} 100,${y(a)} 160,${y(a)}"/>`;
    });
    if (c2.locked) for (let a = 0; a < 5; a++) if (c2.pairs[a] !== c2.perm[a]) lines += `<path class="c2ln truth" d="M0,${y(c2.perm[a])} C60,${y(c2.perm[a])} 100,${y(a)} 160,${y(a)}"/>`;
    $("#c2board").innerHTML = `<div class="c2col"><div class="c2h">Real accounts <span class="muted">· your customer list, sorted</span></div>${[0, 1, 2, 3, 4].map(accRow).join("")}</div>
      <svg class="c2svg" viewBox="0 0 160 ${H}" preserveAspectRatio="none" style="height:${H}px">${lines}</svg>
      <div class="c2col"><div class="c2h">Aliases <span class="muted">· seen in the prompts</span></div>${[0, 1, 2, 3, 4].map(aliRow).join("")}</div>`;
    $$("#c2board .c2it").forEach((b) => b.addEventListener("click", () => c2click(b.dataset.side, +b.dataset.i)));
    $$("#c2seg button").forEach((b) => b.setAttribute("aria-pressed", +b.dataset.k === c2.keyed));
    $("#c2brief").innerHTML = c2.keyed
      ? `<p><b>Round B.</b> Now DARK draws aliases with a <b>secret key</b> the attacker doesn't have. Same clue, same customer list.</p><p class="muted">Pair every alias with an account, or try the sorting attack again. Then lock in.</p>`
      : `<p><b>Round A.</b> You stole the prompts. You know the customer list, and you <b>intercepted one pair</b> (dashed).</p><p class="muted">Without a key, alias numbers are handed out in a fixed order. Click an alias, then an account, to pair them — or press 🔧 Sorting attack. Then lock in.</p>`;
    $("#c2lock").disabled = c2.locked || Object.keys(c2.pairs).length < 5;
    $("#c2sort").disabled = c2.locked;
    c2renderRes();
  }
  function c2renderRes() {
    const t = c2.tries;
    const rate = (k) => (t[k].length ? (100 * t[k].reduce((s, v) => s + v, 0)) / (t[k].length * 4) : null);
    const row = (lab, v, cls, meas) => `<div class="c2r"><span>${lab}</span><div class="c2bar"><i class="${cls}" style="width:${v ?? 0}%"></i><b style="left:${meas}%"></b></div><span class="num">${v === null ? "—" : Math.round(v) + "%"}</span></div>`;
    $("#c2res").innerHTML = `<div class="c2rh">Your hit rate <span class="muted">· 4 unknown aliases per round · tick = paper</span></div>
      ${row("No key", rate(0), "leakbar", 100)}${row("Secret key", rate(1), "darkbar", 19.1)}
      <div class="muted" style="font-size:12px;margin-top:4px">Measured: 100.0% without a key, 19.1% with one. Pure guessing = 20%.</div>`;
  }
  function c2click(side, i) {
    if (c2.locked) return;
    if (!c2.sel || c2.sel.side === side) { c2.sel = { side, i }; c2render(); return; }
    const a = side === "ali" ? i : c2.sel.i, j = side === "acc" ? i : c2.sel.i;
    Object.keys(c2.pairs).forEach((k) => { if (c2.pairs[k] === j && +k !== c2.clue) delete c2.pairs[k]; });
    if (j === c2.pairs[c2.clue] && a !== c2.clue) { c2.sel = null; $("#c2fb").innerHTML = `<div class="gfb meh"><span class="gfb-i">~</span><span>That account is already taken by the intercepted pair.</span></div>`; c2render(); return; }
    c2.pairs[a] = j; c2.sel = null;
    c2render();
  }
  function c2sortAttack() {
    if (c2.locked) return;
    for (let a = 0; a < 5; a++) if (a !== c2.clue) c2.pairs[a] = a;
    // keep the intercepted pair: if sorting collides with it, swap
    const cj = c2.pairs[c2.clue];
    if (cj !== c2.clue) { const other = Object.keys(c2.pairs).find((k) => +k !== c2.clue && c2.pairs[k] === cj); if (other !== undefined) c2.pairs[other] = c2.clue; }
    $("#c2fb").innerHTML = `<div class="gfb meh"><span class="gfb-i">🔧</span><span>Sorting attack: the smallest account gets ACCT_1, the next ACCT_2, and so on.</span></div>`;
    c2render();
  }
  function c2lock() {
    if (Object.keys(c2.pairs).length < 5) return;
    c2.locked = true;
    const hits = [0, 1, 2, 3, 4].filter((a) => a !== c2.clue && c2.pairs[a] === c2.perm[a]).length;
    c2.tries[c2.keyed].push(hits);
    const won = !c2.keyed ? hits === 4 : true;
    if (!c2.keyed && won) best.crack.a = true;
    if (c2.keyed) best.crack.b = true;
    save(); renderXP();
    const msg = !c2.keyed
      ? hits === 4 ? `<b>All 4 recovered.</b> No key means the alias order follows the account order — one clue and a sort undo everything. That is the <b>100%</b> in the paper.` : `${hits} of 4 recovered. Hint: the intercepted pair sits at the same position on both sides. Try 🔧 Sorting attack.`
      : `${hits} of 4 recovered${hits <= 1 ? " — about what guessing gives" : " — lucky this time"}. With a secret key the clue tells you nothing about the others. Run 1,000 keys to see the average.`;
    $("#c2fb").innerHTML = `<div class="gfb ${!c2.keyed ? (hits === 4 ? "bad" : "meh") : hits <= 1 ? "good" : "meh"}"><span class="gfb-i">${!c2.keyed ? "🔓" : "🔐"}</span><span>${msg}</span><button class="mini-btn" id="c2next">${c2.keyed ? "↻ New key" : "Round B →"}</button></div>`;
    $("#c2next").addEventListener("click", () => { if (!c2.keyed) c2.keyed = 1; c2newRound(); });
    c2render();
  }
  function c2run() {
    const N = 1000, k = c2.keyed;
    let i = 0, hits = 0;
    const box = $("#c2sim");
    const step = () => {
      const m = REDUCE ? N : Math.min(N, i + 40);
      for (; i < m; i++) { const p = k ? shuffle() : [0, 1, 2, 3, 4]; hits += p.filter((v, j) => v === j).length; }
      const r = (100 * hits) / (i * 5);
      box.innerHTML = `<div class="c2simv"><span class="muted">${i.toLocaleString("en-US")} keys · ${k ? "secret key" : "no key"}</span><b class="${k ? "blue" : "vm"}">${r.toFixed(1)}%</b><span class="muted">recovered by sorting</span></div>`;
      if (i < N) requestAnimationFrame(step);
    };
    step();
  }

  /* ================================================================ 3 · BE THE DETECTOR */
  const NAMES = ["M. Haddad", "R. Lindqvist", "S. Okafor", "A. Rahman", "L. Moreau", "K. Tanaka", "D. Silva", "F. Nasser", "J. Novak", "P. Mensah"];
  const DEVS = ["camera-C4", "lock-L9", "plug-P3", "doorbell-D5", "thermostat-T2", "speaker-S1"];
  const acct = () => [0, 1, 2].map(() => String(1000 + rnd(9000))).join("-");
  const TPL = [
    () => ["session open account=", ["acc"], " owner=", ["name"]],
    () => ["login user=", ["name"], " ip=10.0.3.", ["num", String(2 + rnd(250))]],
    () => ["bind primary=", ["dev"]],
    () => ["heartbeat ok rssi=-", ["num", String(50 + rnd(30))]],
    () => ["pay card=", ["acc"], " amount=", ["num", String(5 + rnd(90)) + ".00"]],
    () => ["rec=", ["rid"], " pair device=", ["dev"]],
    () => ["WARN token refresh retry=", ["num", String(1 + rnd(4))]],
    () => ["support call from ", ["name"]],
    () => ["fw update ", ["num", `4.${rnd(9)}.${rnd(9)}`], " ok"],
    () => ["ERROR sync failed code=", ["num", pick(["500", "503", "504"])], " rec=", ["rid"]],
    () => ["transfer to account=", ["acc"]],
  ];
  const WHYNOT = {
    dev: "a device name — not secret, and often the answer.",
    rid: "a record ID — not secret. Removing it breaks questions that name it.",
    num: "just a reading — not secret.",
  };
  const c3 = { on: false, raf: 0, last: 0, t: 0, spawnIn: 0, lines: [], caught: 0, missed: 0, fa: 0, alias: 0, laneFree: [] };
  const LANES = 6;
  let DUR = 45; // 25 s when played live inside the talk
  function c3start() {
    c3stop(false);
    DUR = live?.g === "catch" ? 25 : 45;
    $$("#belt .bl").forEach((e) => e.remove());
    Object.assign(c3, { on: true, t: 0, spawnIn: 0, lines: [], caught: 0, missed: 0, fa: 0, alias: 0, laneFree: Array(LANES).fill(0) });
    $("#c3over").innerHTML = ""; $("#c3over").classList.remove("on");
    $("#c3fb").innerHTML = ""; $("#c3go").textContent = "↻ Restart";
    c3hud();
    c3.last = performance.now(); c3.raf = requestAnimationFrame(c3loop);
  }
  function c3stop(showEnd) { cancelAnimationFrame(c3.raf); if (c3.on && showEnd) c3end(); c3.on = false; }
  function c3hud() {
    $("#c3t").textContent = Math.max(0, Math.ceil(DUR - c3.t));
    $("#c3c").textContent = c3.caught; $("#c3f").textContent = c3.fa; $("#c3l").textContent = c3.missed;
  }
  function c3spawn(W) {
    const lane = [...Array(LANES).keys()].filter((l) => c3.laneFree[l] <= 0);
    if (!lane.length) return;
    const L = pick(lane);
    const segs = pick(TPL)();
    const el = document.createElement("div");
    el.className = "bl";
    let secrets = 0;
    el.innerHTML = segs.map((s) => {
      if (typeof s === "string") return `<span>${esc(s)}</span>`;
      const [k, v] = s;
      const val = v ?? (k === "acc" ? acct() : k === "name" ? pick(NAMES) : k === "dev" ? pick(DEVS) : k === "rid" ? "R-" + (10000 + rnd(89999)) : "");
      const sec = k === "acc" || k === "name";
      if (sec) secrets++;
      return `<button class="btk${sec ? " sec" : ""}" data-k="${k}" tabindex="-1">${esc(val)}</button>`;
    }).join("");
    el.style.top = 44 + L * 52 + "px";
    $("#belt").appendChild(el);
    const w = el.offsetWidth;
    const line = { el, x: -w - 10, w, lane: L, secrets, crossed: false };
    el.style.transform = `translateX(${line.x}px)`;
    c3.laneFree[L] = w + 60; // px the line must travel before the lane is free again
    c3.lines.push(line);
    $$(".btk", el).forEach((b) => b.addEventListener("pointerdown", (e) => { e.preventDefault(); c3hit(line, b); }));
  }
  function pop(el, txt, cls) {
    const r = el.getBoundingClientRect(), br = $("#belt").getBoundingClientRect();
    const p = document.createElement("span");
    p.className = "pop " + cls; p.textContent = txt;
    p.style.left = r.left - br.left + r.width / 2 + "px"; p.style.top = r.top - br.top - 6 + "px";
    $("#belt").appendChild(p);
    setTimeout(() => p.remove(), 900);
  }
  function c3hit(line, b) {
    if (!c3.on || line.crossed || b.classList.contains("done")) return;
    if (b.classList.contains("sec")) {
      b.classList.add("done");
      b.textContent = b.dataset.k === "acc" ? `ACCT_${++c3.alias}` : "[removed]";
      b.classList.add(b.dataset.k === "acc" ? "ok-a" : "ok-d");
      c3.caught++; line.secrets--;
      pop(b, "+10", "good");
    } else {
      c3.fa++;
      b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake");
      pop(b, "−15", "bad");
      $("#c3fb").innerHTML = `<div class="gfb meh"><span class="gfb-i">~</span><span><span class="mono">${esc(b.textContent)}</span> is ${WHYNOT[b.dataset.k]}</span></div>`;
    }
    c3hud();
  }
  function c3loop(now) {
    if (!c3.on) return;
    const dt = Math.min(0.05, (now - c3.last) / 1000);
    c3.last = now;
    if (!onPage() || level !== "catch") { c3.raf = requestAnimationFrame(c3loop); return; }
    const belt = $("#belt"), W = belt.clientWidth, wall = W - 118;
    c3.t += dt;
    const prog = clamp(c3.t / DUR, 0, 1);
    const speed = (REDUCE ? 45 : 70) + prog * 75;
    c3.spawnIn -= dt;
    if (c3.t < DUR && c3.spawnIn <= 0) { c3spawn(W); c3.spawnIn = 1.35 - prog * 0.6; }
    for (let l = 0; l < LANES; l++) c3.laneFree[l] -= speed * dt;
    c3.lines = c3.lines.filter((ln) => {
      ln.x += speed * dt;
      ln.el.style.transform = `translateX(${ln.x}px)`;
      if (!ln.crossed && ln.x + ln.w > wall) {
        ln.crossed = true;
        ln.el.classList.add("sent");
        if (ln.secrets > 0) {
          c3.missed += ln.secrets;
          ln.el.classList.add("leak");
          $$(".btk.sec:not(.done)", ln.el).forEach((b) => b.classList.add("leaked"));
          belt.classList.remove("bang"); void belt.offsetWidth; belt.classList.add("bang");
        }
        c3hud();
      }
      if (ln.x > W + 20) { ln.el.remove(); return false; }
      return true;
    });
    $("#c3t").textContent = Math.max(0, Math.ceil(DUR - c3.t));
    if (c3.t >= DUR && c3.lines.every((l) => l.crossed)) { c3end(); return; }
    c3.raf = requestAnimationFrame(c3loop);
  }
  function c3end() {
    c3.on = false; cancelAnimationFrame(c3.raf);
    const tot = c3.caught + c3.missed;
    const miss = tot ? (100 * c3.missed) / tot : 0;
    const cases = Math.round(recallFit(miss));
    const st = c3.missed === 0 && c3.fa <= 2 ? 3 : miss <= 5 ? 2 : miss <= 20 ? 1 : 0;
    if (!best.catch || st > best.catch.stars) best.catch = { stars: st, miss };
    save(); renderXP();
    const waf = Array.from({ length: 100 }, (_, i) => `<i class="${i < cases ? "on" : ""}"></i>`).join("");
    const o = $("#c3over");
    o.innerHTML = `<div class="c3card">
      <div class="c3l"><div class="k">You missed</div><div class="big ${c3.missed ? "vm" : "blue"}">${c3.missed} <small>of ${tot}</small></div>
        <div class="muted">secrets · ${miss.toFixed(1)}% · ${c3.fa} false alarm${c3.fa === 1 ? "" : "s"}</div>
        <div class="stars s${st}">${stars(st)}</div></div>
      <div class="c3m"><div class="k">With that miss rate, cases that leak (out of 100)</div><div class="waffle w10">${waf}</div></div>
      <div class="c3r"><div class="big ${cases ? "vm" : "blue"}">${cases}</div><p>${c3.missed === 0 ? "A perfect detector — this is the only way DARK reaches <b>0.0% leak</b>." : `Each case has many secrets, so missing ${miss < 1 ? "even a few" : miss >= 50 ? "this many" : "1 in " + Math.round(100 / miss)} leaks far more <i>cases</i>.`}</p>
        <p class="muted">And the answer score stays 0.49–0.51 either way — the F1 would not warn you.</p>
        <button class="icon-btn accent" id="c3again">↻ Play again</button></div></div>`;
    o.classList.add("on");
    $("#c3again").addEventListener("click", c3start);
    $("#c3go").textContent = "▶ Start";
  }

  /* ---------------------------------------------------------------- wiring */
  $("#r1qa").textContent = QA;
  $$(".lvl", PG).forEach((b) => b.addEventListener("click", () => setLevel(b.dataset.g)));
  $("#r1go").addEventListener("click", r1start);
  $("#r1auto").addEventListener("click", r1auto);
  $$(".r1b").forEach((b) => b.addEventListener("click", () => r1choose(b.dataset.op)));
  $$("#c2seg button").forEach((b) => b.addEventListener("click", () => { c2.keyed = +b.dataset.k; c2newRound(); }));
  $("#c2sort").addEventListener("click", c2sortAttack);
  $("#c2lock").addEventListener("click", c2lock);
  $("#c2run").addEventListener("click", c2run);
  $("#c3go").addEventListener("click", c3start);
  /* ---------------------------------------------------------------- live: play a level inside its talk page */
  const GAME = { rule: "#gRule", crack: "#gCrack", catch: "#gCatch" };
  const LIVE_PAGE = { rule: "rule", crack: "alias", catch: "recall" };
  const LIVE_TITLE = { rule: "Be the rule", crack: "Be the attacker", catch: "Be the detector" };
  const LIVE_HINT = {
    rule: "Ask the room for each piece — sensitive? needed? — then press <kbd>1</kbd>–<kbd>4</kbd>. No clock in live mode.",
    crack: "Round A: press the sorting attack. Then switch to the secret key and try again.",
    catch: "25-second run. Click account numbers and names before they reach the chatbot.",
  };
  const notesFor = (id, extra) => {
    const i = SECTIONS.findIndex((s) => s.id === id);
    $("#notesH").textContent = `${i + 1}. ${SECTIONS[i].title} · ${extra}`;
  };
  function openLive(g) {
    if (live) closeLive();
    const page = $("#" + LIVE_PAGE[g]), game = $(GAME[g]);
    if (g === "rule" && timers.rule) toggleRulePlay();
    const anchor = document.createComment("game-" + g);
    game.before(anchor);
    const box = document.createElement("div");
    box.className = "live-box";
    box.innerHTML = `<div class="live-bar"><span class="live-dot">LIVE</span><b>${LIVE_TITLE[g]}</b><span class="live-hint">${LIVE_HINT[g]}</span><span class="live-esc"><kbd>Esc</kbd> back to the slide</span></div>`;
    $(".page-head", page).after(box);
    box.appendChild(game);
    live = { g, page, anchor, box };
    setLevel(g);
    page.classList.add("live-on");
    $("#gRule").classList.toggle("untimed", g === "rule");
    $$(".live-btn", page).forEach((b) => { b.textContent = "← Back to slide"; b.setAttribute("aria-pressed", "true"); });
    notesFor(page.id, "live game");
    $("#notesList").innerHTML = (LIVE_NOTES[g] || []).map((n) => `<li>${esc(n)}</li>`).join("");
    if (g === "crack") c2render();
    if (g === "rule") r1renderCard();
    $("#main").scrollTop = 0;
  }
  function closeLive() {
    if (!live) return;
    const { g, page, anchor, box } = live;
    r1stop(); c3stop(false);
    live = null;
    $("#gRule").classList.remove("untimed");
    anchor.replaceWith($(GAME[g]));
    box.replaceWith();
    page.classList.remove("live-on");
    $$(".live-btn", page).forEach((b) => { b.textContent = "🎮 Try it live"; b.setAttribute("aria-pressed", "false"); });
    $("#notesH").textContent = `${SECTIONS.findIndex((s) => s.id === page.id) + 1}. ${SECTIONS.find((s) => s.id === page.id).title}`;
    $("#notesList").innerHTML = (NOTES[page.id] || []).map((n) => `<li>${esc(n)}</li>`).join("");
    r1renderCard();
    if (page.classList.contains("on")) requestAnimationFrame(() => { drawPage(page); ON_ENTER[page.id]?.(); });
  }
  BEFORE_GO = closeLive;
  $$(".live-btn").forEach((b) => b.addEventListener("click", () => (live ? closeLive() : openLive(b.dataset.live))));

  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || (e.target instanceof Element && e.target.matches("input, textarea"))) return;
    if ($("#vid").open) return;
    if (live && e.key === "Escape") { e.preventDefault(); closeLive(); return; }
    if (e.key === "g" || e.key === "G") {
      const id = SECTIONS[state.page].id, g = Object.keys(LIVE_PAGE).find((k) => LIVE_PAGE[k] === id);
      if (g) { e.preventDefault(); live ? closeLive() : openLive(g); }
      return;
    }
    const active = PG.classList.contains("on") || live?.g === "rule";
    if (active && level === "rule" && r1.on && /^[1-4]$/.test(e.key)) { e.preventDefault(); r1choose(["rename", "delete", "keep", "fill"][+e.key - 1]); }
  });
  ON_ENTER.play = () => { renderXP(); if (level === "crack") c2render(); };

  r1renderCard(); r1renderLog(); c2newRound(); renderXP();
  if (PG.classList.contains("on")) ON_ENTER.play();
})();
