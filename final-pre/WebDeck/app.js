// DARK talk dashboard v3: 22 visual pages for a 25-minute talk. No dependencies.
"use strict";

/* ================================================================== helpers */
const NS = "http://www.w3.org/2000/svg";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
function S(tag, a = {}, p) {
  const e = document.createElementNS(NS, tag);
  for (const k in a) if (a[k] != null) e.setAttribute(k, a[k]);
  if (p) p.appendChild(e);
  return e;
}
function T(p, x, y, str, cls = "lbl", a = {}) {
  const t = S("text", { x, y, class: cls, ...a }, p);
  const lines = String(str).split("\n");
  if (lines.length === 1) t.textContent = str;
  else lines.forEach((l, i) => { S("tspan", { x, dy: i ? "1.2em" : 0 }, t).textContent = l; });
  return t;
}
const lin = (d0, d1, r0, r1) => (v) => r0 + ((v - d0) / (d1 - d0)) * (r1 - r0);
const MINUS = "−";
const sg = (v, nd = 4) => (v > 0 ? "+" : v < 0 ? MINUS : "") + Math.abs(v).toFixed(nd);
const pct = (v, nd = 1) => v.toFixed(nd) + "%";
const ciTxt = (lo, hi, nd = 4) => `[${sg(lo, nd)}, ${sg(hi, nd)}]`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const fmtTick = (v, nd = 1) => (Math.abs(v) < 1e-9 ? "0" : (v < 0 ? MINUS : "") + Math.abs(v).toFixed(nd));
const range = (a, b, s) => { const r = []; for (let v = a; v <= b + 1e-9; v += s) r.push(+v.toFixed(6)); return r; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches;
const ease = (p) => 1 - Math.pow(1 - p, 3);

function barPath(x, y, w, h, r = 4) {
  if (h <= 0.5) return "";
  r = Math.min(r, w / 2, h);
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}
function hbarPath(x0, y, len, h, r = 4) {
  const a = Math.abs(len);
  if (a <= 0.5) return "";
  r = Math.min(r, a, h / 2);
  const e = x0 + len, s = len >= 0 ? -1 : 1;
  return `M${x0},${y}H${e + s * r}Q${e},${y} ${e},${y + r}V${y + h - r}Q${e},${y + h} ${e + s * r},${y + h}H${x0}Z`;
}
function tbl(head, rows, hl = () => false) {
  return `<table class="data"><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows
    .map((r, i) => `<tr class="${hl(r, i) ? "hl" : ""}">${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}

/* ================================================================== tooltip */
const tip = $("#tip");
const trow = (k, v) => `<div class="r"><span>${k}</span><span>${v}</span></div>`;
function placeTip(x, y) {
  const pad = 14, r = tip.getBoundingClientRect();
  let tx = x + pad, ty = y + pad;
  if (tx + r.width > innerWidth - 8) tx = x - r.width - pad;
  if (ty + r.height > innerHeight - 8) ty = y - r.height - pad;
  tip.style.left = tx + "px"; tip.style.top = ty + "px";
}
function showTip(ev, html) { tip.innerHTML = html; tip.classList.add("on"); placeTip(ev.clientX, ev.clientY); }
function hideTip() { tip.classList.remove("on"); }
function bindTip(el, html, label) {
  const h = () => (typeof html === "function" ? html() : html);
  el.addEventListener("pointerenter", (e) => showTip(e, h()));
  el.addEventListener("pointermove", (e) => placeTip(e.clientX, e.clientY));
  el.addEventListener("pointerleave", hideTip);
  el.setAttribute("tabindex", "0");
  if (label) el.setAttribute("aria-label", label);
  el.addEventListener("focus", () => { const b = el.getBoundingClientRect(); tip.innerHTML = h(); tip.classList.add("on"); placeTip(b.left + b.width / 2, b.top + b.height / 2); });
  el.addEventListener("blur", hideTip);
}

/* ================================================================== charts: frame + animation */
const CHARTS = {};
const anims = new WeakMap();
function frame(el) {
  el.innerHTML = "";
  const w = Math.max(el.clientWidth, 200), h = Math.max(el.clientHeight, 80);
  const svg = S("svg", { viewBox: `0 0 ${w} ${h}`, width: w, height: h }, el);
  return { svg, w, h };
}
function drawChart(el, animate) {
  const c = CHARTS[el.dataset.chart];
  if (!c || !c.draw || el.offsetParent === null || el.clientWidth < 60 || el.clientHeight < 40) return;
  cancelAnimationFrame(anims.get(el));
  if (!animate || REDUCE || !c.grow) { c.draw(el, 1); return; }
  const t0 = performance.now(), dur = c.dur || 750;
  const step = (now) => {
    if (el.offsetParent === null || el.clientWidth < 60) return;
    const p = clamp((now - t0) / dur, 0, 1); c.draw(el, ease(p)); if (p < 1) anims.set(el, requestAnimationFrame(step));
  };
  anims.set(el, requestAnimationFrame(step));
}
const drawPage = (page, animate = false) => $$(".chart", page).forEach((el) => drawChart(el, animate));
const draw = (name, animate = false) => $$(`.chart[data-chart="${name}"]`).forEach((el) => drawChart(el, animate));

function gridY(svg, y, ticks, x0, x1, fmt) {
  ticks.forEach((t) => { S("line", { x1: x0, x2: x1, y1: y(t), y2: y(t), class: "gridline" }, svg); T(svg, x0 - 8, y(t) + 4, fmt(t), "tick", { "text-anchor": "end" }); });
}
function gridX(svg, x, ticks, y0, y1, fmt, ly) {
  ticks.forEach((t) => { S("line", { x1: x(t), x2: x(t), y1: y0, y2: y1, class: "gridline" }, svg); T(svg, x(t), ly, fmt(t), "tick", { "text-anchor": "middle" }); });
}

/* Rounded value callout. kind: ink | dark | leak | soft | sdark. anchor: start | middle | end */
function pill(p, x, y, str, kind = "ink", anchor = "middle", a = {}) {
  const g = S("g", { class: "pill pill-" + kind, ...a }, p);
  const t = T(g, x, y + 4.2, str, "pill-t", { "text-anchor": anchor });
  const len = t.getComputedTextLength ? t.getComputedTextLength() : str.length * 7;
  const bw = len + 18, bx = anchor === "middle" ? x - bw / 2 : anchor === "end" ? x - len - 9 : x - 9;
  g.insertBefore(S("rect", { x: bx, y: y - 10.5, width: bw, height: 21, rx: 10.5, class: "pill-bg" }), t);
  return g;
}
/* Monotone cubic through points [[x,y],...] (x increasing): smooth without overshoot. */
function smooth(P) {
  const n = P.length;
  if (n < 3) return P.map((p, i) => `${i ? "L" : "M"}${p[0]},${p[1]}`).join("");
  const dx = [], s = [], m = [];
  for (let i = 0; i < n - 1; i++) { dx[i] = P[i + 1][0] - P[i][0]; s[i] = (P[i + 1][1] - P[i][1]) / dx[i]; }
  m[0] = s[0]; m[n - 1] = s[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = s[i - 1] * s[i] <= 0 ? 0 : (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / s[i - 1] + (dx[i] + 2 * dx[i - 1]) / s[i]);
  let d = `M${P[0][0]},${P[0][1]}`;
  for (let i = 0; i < n - 1; i++) d += `C${P[i][0] + dx[i] / 3},${P[i][1] + (m[i] * dx[i]) / 3} ${P[i + 1][0] - dx[i] / 3},${P[i + 1][1] - (m[i + 1] * dx[i]) / 3} ${P[i + 1][0]},${P[i + 1][1]}`;
  return d;
}
/* Pulsing ring + soft halo behind the hero point (DARK). */
function heroGlow(p, cx, cy, kind = "dark", r = 30) {
  S("circle", { cx, cy, r, class: "halo-" + kind }, p);
  if (REDUCE) return;
  const c = S("circle", { cx, cy, r: 9, class: "pulse", style: kind === "leak" ? "stroke:var(--leak)" : "" }, p);
  S("animate", { attributeName: "r", values: "9;24", dur: "2.2s", repeatCount: "indefinite" }, c);
  S("animate", { attributeName: "stroke-opacity", values: ".7;0", dur: "2.2s", repeatCount: "indefinite" }, c);
}

/* Interval chart. rows {k, sub, v, lo, hi, cls, hollow, ns, bold}. o {dom, ticks, labelW, valCol, style, xLabel, tickNd, valueNd} */
function forest(el, rows, o, t = 1) {
  const { svg, w, h } = frame(el);
  const m = { l: o.labelW ?? 170, r: o.valCol ? o.valCol + 12 : 14, t: o.top ?? 8, b: 40 };
  const x = lin(o.dom[0], o.dom[1], m.l, w - m.r);
  const rh = (h - m.t - m.b) / rows.length;
  gridX(svg, x, o.ticks, m.t, h - m.b, (v) => fmtTick(v, o.tickNd ?? 2), h - m.b + 16);
  S("line", { x1: x(0), x2: x(0), y1: m.t - 4, y2: h - m.b, class: "baseline" }, svg);
  if (o.xLabel) T(svg, (m.l + w - m.r) / 2, h - 6, o.xLabel, "axlbl", { "text-anchor": "middle" });
  rows.forEach((d, i) => {
    const cy = m.t + rh * i + rh / 2, v = d.v * t, lo = d.lo * t, hi = d.hi * t, sc = d.cls.replace("f-", "s-");
    if (i) S("line", { x1: 0, x2: w, y1: m.t + rh * i, y2: m.t + rh * i, class: "s-g3", "stroke-width": 0.8, "stroke-opacity": 0.6 }, svg);
    T(svg, 0, cy + (d.sub ? -2 : 4), d.k, d.bold ? "lbl-b" : "lbl");
    if (d.sub) T(svg, 0, cy + 13, d.sub, "lbl-s");
    if (o.style === "bar") {
      const bh = Math.min(rh * 0.52, 30);
      S("path", { d: hbarPath(x(0), cy - bh / 2, x(v) - x(0), bh), class: d.cls + " hb" }, svg);
    }
    S("line", { x1: x(lo), x2: x(hi), y1: cy, y2: cy, class: sc + " cap", "stroke-width": 11 }, svg);
    S("line", { x1: x(lo), x2: x(hi), y1: cy, y2: cy, class: sc, "stroke-width": 1.6, "stroke-linecap": "round" }, svg);
    if (o.style !== "bar") {
      const c = S("circle", { cx: x(v), cy, r: 7, class: (d.hollow ? "f-card " + sc : d.cls + " s-card lift"), "stroke-width": d.hollow ? 2.2 : 2 }, svg);
    }
    const nd = o.valueNd ?? 4, right = d.v >= 0;
    const tx = o.valCol ? w : right ? x(d.hi) + 9 : x(d.lo) - 9;
    const anchor = o.valCol ? "end" : right ? "start" : "end";
    if (t > 0.95) {
      T(svg, tx, cy - 1, sg(d.v, nd) + (d.ns ? "  n.s." : ""), "lbl-b", { "text-anchor": anchor });
      T(svg, tx, cy + 13, ciTxt(d.lo, d.hi, nd), "lbl-s", { "text-anchor": anchor });
    }
    bindTip(S("rect", { x: -6, y: m.t + rh * i + 1, width: w + 12, height: rh - 2, rx: 8, class: "hit" }, svg),
      `<div class="h">${esc(d.k)}</div>` + trow("Estimate", sg(d.v, nd)) + trow("95% CI", ciTxt(d.lo, d.hi, nd)), d.k);
  });
}

/* ================================================================== state */
const state = {
  page: 0, qt: "all", build: 4, show: { native: false, abl: false }, sel: "Quito-X",
  demo: "orig", step: 5, cell: "rename", heatSort: { col: 7, dir: -1 }, rec: 2, reader: 0,
  budget: 3, when: "split", threat: 0, scene: 1, prior: "DARK", dev: "thermostat", job: 0,
};
const armById = Object.fromEntries(ARMS.map((a) => [a.id, a]));
const timers = { dev: [], demo: 0, rule: 0, atk: 0, job: 0 };

/* ================================================================== 1 · title count-up */
function countUp() {
  $$(".hk .v").forEach((el) => {
    const from = +el.dataset.from, to = +el.dataset.to, f = el.dataset.fmt;
    const fmt = (v) => (f === "pct1" ? pct(v) : f === "pct0" ? Math.round(v) + "%" : f === "sg4" ? sg(v, 4) : Math.round(v).toLocaleString());
    if (REDUCE) { el.textContent = fmt(to); return; }
    const t0 = performance.now(), dur = 1400;
    const step = (now) => { const p = Math.min(1, (now - t0) / dur); el.textContent = fmt(from + (to - from) * ease(p)); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}

/* ================================================================== 2 · devices + pipeline */
// Made-up example people (the real test set uses synthetic account IDs, e-mails and phone numbers).
const ACC = { A: "Alan", B: "Bob", C: "Carol" };
const OWN = { A: "alan@example.com", B: "bob@example.com", C: "carol@example.com" };
const DEVICES = [
  ["speaker", "Smart speaker", "08:02 speaker: played the news · "],
  ["camera", "Camera", "08:03 camera: motion on the porch · "],
  ["doorbell", "Video doorbell", "08:05 doorbell: someone rang · "],
  ["lock", "Smart lock", "08:06 lock: unlocked with the keypad · "],
  ["thermostat", "Thermostat", "08:07 thermostat: set to 21.5 °C · "],
  ["lights", "Hub & lights", "08:09 lights: evening scene on · "],
  ["plug", "Smart plug", "08:10 plug: power on, 41 W · "],
  ["router", "Wi-Fi router", "08:11 router: a new device joined · "],
];
function renderDevices() {
  $("#devGrid").innerHTML = DEVICES.map(([k, n]) =>
    `<button class="devbtn" data-d="${k}" aria-pressed="${k === state.dev}"><img src="assets/crop_${k}.jpg" alt=""><span>${esc(n)}</span></button>`).join("");
  $$("#devGrid .devbtn").forEach((b) => b.addEventListener("click", () => playDevice(b.dataset.d)));
}
function playDevice(k) {
  state.dev = k;
  timers.dev.forEach(clearTimeout); timers.dev = [];
  $$("#devGrid .devbtn").forEach((b) => b.setAttribute("aria-pressed", b.dataset.d === k));
  const d = DEVICES.find((x) => x[0] === k);
  $("#pipeDev").src = `assets/crop_${k}.jpg`;
  const stg = $$("#pipe .stg"), arr = $$("#pipe .arr");
  stg.forEach((s) => s.classList.remove("lit")); arr.forEach((a) => a.classList.remove("go"));
  const line = d[2], acct = "customer: " + ACC.A, full = line + acct;
  $("#pipeScreen").innerHTML = `08:01 hub: online\n08:01 router: renewed\n${esc(line.slice(0, 22))}…\n<span class="s">${acct}</span>`;
  $("#pipeQ").innerHTML = `Which device belongs to <span class="s">${ACC.A}</span>?`;
  const ll = $("#logLine");
  let i = 0;
  stg[0].classList.add("lit");
  const type = () => {
    i = REDUCE ? full.length : i + 2;
    const a = full.slice(0, Math.min(i, line.length)), b = i > line.length ? full.slice(line.length, i) : "";
    ll.innerHTML = esc(a) + (b ? `<span class="s">${esc(b)}</span>` : "") + (i < full.length ? '<span class="cur"></span>' : "");
    if (i < full.length) timers.dev.push(setTimeout(type, 22));
  };
  type();
  const gap = REDUCE ? 0 : 450;
  for (let s = 0; s < arr.length; s++) {
    timers.dev.push(setTimeout(() => arr[s].classList.add("go"), gap * (s + 1) - (REDUCE ? 0 : 200)));
    timers.dev.push(setTimeout(() => stg[s + 1].classList.add("lit"), gap * (s + 1) + (REDUCE ? 0 : 250)));
  }
}

/* ================================================================== 3 · threat model */
CHARTS.threat = {
  draw(el) {
    const { svg, w, h } = frame(el);
    const dark = state.threat === 1, home = state.scene === 1;
    const bx = 10, bw = w * 0.74, by = 24, bh = h - 40;
    const defs = S("defs", {}, svg);
    const mk = S("marker", { id: "ah", viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto" }, defs);
    S("path", { d: "M0,0L10,5L0,10z", class: "f-g1" }, mk);
    S("rect", { x: bx, y: by, width: bw, height: bh, rx: 18, style: "fill:var(--dark-soft);opacity:.55" }, svg);
    S("rect", { x: bx, y: by, width: bw, height: bh, rx: 18, fill: "none", class: "s-dark", "stroke-width": 2, "stroke-dasharray": "8 6" }, svg);
    T(svg, bx + 18, by + 28, home ? "Inside the home" : "Inside the company", "lbl-b t-dark", { style: "font-size:16px" });
    const ox = bx + bw + 34, ow = w - ox - 10;
    S("rect", { x: ox, y: by, width: ow, height: bh, rx: 18, style: "fill:var(--leak-soft)" }, svg);
    T(svg, ox + ow - 16, by + bh - 14, "Outside", "lbl-b t-leak", { style: "font-size:16px", "text-anchor": "end" });
    const nodes = home ? [["thermostat", "Home devices"], ["router", "Router (local processor)"]] : [["thermostat", "Home devices"], ["cloud", "Cloud server"], [null, "Operation logs"], ["operator", "Engineer"]];
    const nw = Math.min(118, (bw - 60) / 5 - 26), nh = nw * 0.75, ny = by + 88;
    const last = nodes.length - 1, step = (bw - 60 - nw) / nodes.length, cx = (i) => bx + 30 + i * step;
    nodes.forEach(([img, name], i) => {
      const x = cx(i);
      if (img) {
        const cp = S("clipPath", { id: "cp" + i }, defs); S("rect", { x, y: ny, width: nw, height: nh, rx: 10 }, cp);
        S("image", { href: `assets/crop_${img}.jpg`, x, y: ny, width: nw, height: nh, preserveAspectRatio: "xMidYMid slice", "clip-path": `url(#cp${i})` }, svg);
      } else {
        S("rect", { x, y: ny, width: nw, height: nh, rx: 10, style: "fill:#0f1720" }, svg);
        for (let k = 0; k < 5; k++) S("rect", { x: x + 10, y: ny + 12 + k * (nh - 20) / 5, width: nw * (0.45 + 0.1 * (k % 3)), height: 5, rx: 2, style: `fill:${k === 2 ? "var(--leak)" : "#5c7a66"}` }, svg);
      }
      T(svg, x + nw / 2, ny + nh + 22, name, "lbl", { "text-anchor": "middle", style: "font-weight:650" });
      if (i < last) S("path", { d: `M${x + nw + 6},${ny + nh / 2}H${cx(i + 1) - 8}`, class: "s-g1", "stroke-width": 2, "marker-end": "url(#ah)" }, svg);
    });
    // the plug-in slot: between the engineer and the company boundary, right before the prompt is sent
    const dx = cx(nodes.length), dy = ny - 6, dh = nh + 12;
    if (dark) {
      S("rect", { x: dx - 6, y: dy, width: nw + 12, height: dh, rx: 14, class: "f-dark grad" }, svg);
      T(svg, dx + nw / 2, dy + dh / 2 - 2, "DARK", "lbl-b", { "text-anchor": "middle", style: "fill:#fff;font-size:22px" });
      T(svg, dx + nw / 2, dy + dh / 2 + 18, "plug-in", "lbl", { "text-anchor": "middle", style: "fill:#fff;font-size:13px" });
      T(svg, dx + nw / 2, ny + nh + 22, "DARK runs here", "lbl-b t-dark", { "text-anchor": "middle" });
      T(svg, dx + nw / 2, ny + nh + 40, "🔑 map + key stay here", "lbl-s", { "text-anchor": "middle" });
    } else {
      S("rect", { x: dx - 6, y: dy, width: nw + 12, height: dh, rx: 14, fill: "none", class: "s-g2", "stroke-width": 2, "stroke-dasharray": "6 5" }, svg);
      T(svg, dx + nw / 2, dy + dh / 2 + 5, "no filter", "lbl", { "text-anchor": "middle", style: "fill:var(--muted)" });
      T(svg, dx + nw / 2, ny + nh + 22, "empty slot", "lbl", { "text-anchor": "middle", style: "fill:var(--muted)" });
    }
    const lx = ox + ow / 2 - nw / 2;
    S("rect", { x: lx, y: ny, width: nw, height: nh, rx: 12, class: "f-card s-leak", "stroke-width": 2 }, svg);
    T(svg, lx + nw / 2, ny + nh / 2 + 8, "LLM", "lbl-b", { "text-anchor": "middle", style: "font-size:24px" });
    T(svg, lx + nw / 2, ny + nh + 22, "LLM provider", "lbl", { "text-anchor": "middle", style: "font-weight:650" });
    // question + log: engineer -> slot (always carries Alan), slot -> chatbot (Alan or User A)
    const yy = ny + nh / 2;
    const lane = (x0, x1, safe, label, chip) => {
      const pathD = `M${x0},${yy}H${x1}`;
      S("path", { d: pathD, class: safe ? "s-dark" : "s-leak", "stroke-width": 3 }, svg);
      for (let k = 0; k < 2; k++) {
        const c = S("circle", { r: 5.5, class: safe ? "f-dark" : "f-leak" }, svg);
        if (!REDUCE) S("animateMotion", { dur: "1.8s", repeatCount: "indefinite", begin: `${-k * 0.9}s`, path: pathD }, c);
        else { c.setAttribute("cx", x0 + ((x1 - x0) * (k + 1)) / 3); c.setAttribute("cy", yy); }
      }
      const cw = chip.length * 8.4 + 20, chx = (x0 + x1) / 2 - cw / 2, chy = ny - 46;
      S("rect", { x: chx, y: chy, width: cw, height: 28, rx: 8, class: safe ? "f-dark" : "f-leak" }, svg);
      T(svg, chx + cw / 2, chy + 19, chip, "lbl-b", { "text-anchor": "middle", style: "fill:#fff;font-family:var(--mono);font-size:13px" });
      T(svg, (x0 + x1) / 2, chy - 8, label, safe ? "lbl-b t-dark" : "lbl-b t-leak", { "text-anchor": "middle" });
    };
    lane(cx(last) + nw + 6, dx - 10, false, "question + log", ACC.A);
    lane(dx + nw + 10, lx - 8, dark, dark ? "User A leaves" : "Alan leaves", dark ? "User A" : ACC.A);
    // the answer comes back to the engineer
    const ry = ny + nh + 62, ex = cx(last) + nw / 2;
    S("path", { d: `M${lx + nw / 2},${ny + nh + 30}V${ry}H${ex}V${ny + nh + 30}`, fill: "none", class: "s-g2", "stroke-width": 2, "stroke-dasharray": "5 5", "marker-end": "url(#ah)" }, svg);
    T(svg, (ex + dx + nw / 2) / 2, ry + 17, "answer comes back: porch camera", "lbl-s", { "text-anchor": "middle", style: "font-weight:650" });
  },
};

/* ================================================================== 4 · demo */
const LOG = [
  { rec: null, s: ["08:13 hub: started"] },
  { rec: "A", s: ["08:14 customer: ", { a: "A" }, "  e-mail: ", { o: "A" }] },
  { rec: "A", s: ["08:14 room: living room"] },
  { rec: "A", s: ["08:14 plan: basic"] },
  { rec: "A", s: ["08:14 status: online"] },
  { rec: "A", ans: true, s: ["08:14 device: porch camera"] },
  { rec: "B", s: ["08:15 customer: ", { a: "B" }, "  e-mail: ", { o: "B" }] },
  { rec: "B", s: ["08:15 room: hallway"] },
  { rec: "B", s: ["08:15 warning: login retry"] },
  { rec: "B", s: ["08:15 device: hall lamp"] },
  { rec: "C", s: ["08:17 customer: ", { a: "C" }, "  e-mail: ", { o: "C" }] },
  { rec: "C", s: ["08:17 room: office"] },
  { rec: "C", s: ["08:17 error: cloud sync failed"] },
  { rec: "C", s: ["08:17 device: desk plug"] },
  { rec: null, s: ["08:17 hub: online"] },
  { rec: null, s: ["08:18 hub: online"] },
];
// shorten = keep lines that "look important" (errors, warnings, customers) until half the length; dark = filled in by pack(50) below
const SHORT_ORDER = [12, 8, 1, 6, 10, 0, 2, 7, 11, 3, 14, 15, 9, 13, 4, 5];
const KEEP = { shorten: new Set(), dark: new Set() };
const STEPS = ["Find secrets", "Rename Alan", "Delete other secrets", "Keep Alan's record", "Fill to 50%"];

function segHTML(seg, mode, step = 5) {
  const isA = seg.a === "A", raw = seg.a ? ACC[seg.a] : OWN[seg.o];
  if (mode === "orig" || mode === "shorten") return `<span class="v secret">${raw}</span>`;
  if (mode === "mask") return `<span class="v masked">${"█".repeat(raw.length > 10 ? 9 : 6)}</span>`;
  if (isA && step >= 2) return `<span class="v alias" data-c="rename">User A</span>`;
  if (!isA && step >= 3) return `<span class="v removed" data-c="delete">[removed]</span>`;
  return `<span class="v secret${step === 1 ? " found" : ""}">${raw}</span>`;
}
const tok = (s) => (s.match(/[A-Za-z]+|\d+|[^\sA-Za-z\d]/g) || []).length;
function lineTokens(line, mode, step = 5) {
  return line.s.reduce((n, seg) => {
    if (typeof seg === "string") return n + tok(seg);
    if (mode === "mask") return n + 1;
    if (mode === "dark" && ((seg.a === "A" && step >= 2) || (seg.a !== "A" && step >= 3))) return n + 3;
    return n + tok(seg.a ? ACC[seg.a] : OWN[seg.o]);
  }, 0);
}
const TOTAL_TOK = LOG.reduce((n, l) => n + lineTokens(l, "orig"), 0);
{ let used = 0; const B = TOTAL_TOK * 0.5; SHORT_ORDER.forEach((i) => { const t = lineTokens(LOG[i], "orig"); if (used + t <= B) { KEEP.shorten.add(i); used += t; } }); }
const keepSet = (mode, step) => (mode === "shorten" ? KEEP.shorten : mode === "dark" && step >= 5 ? KEEP.dark : null);
function lineCells(i) {
  const l = LOG[i], cells = new Set();
  l.s.forEach((seg) => { if (typeof seg !== "string") cells.add(seg.a === "A" ? "rename" : "delete"); });
  cells.add(l.rec === "A" ? "keep" : "fill");
  return cells;
}
function tagFor(i, kept) {
  const l = LOG[i];
  if (l.s.some((g) => g.a === "A")) return ["rename", "R"];
  if (l.rec === "A") return ["keep", "K"];
  return kept ? ["fill", "F"] : null;
}
function renderLog(box, mode, opts = {}) {
  const step = opts.step ?? 5, keep = keepSet(mode, step);
  box.innerHTML = LOG.map((l, i) => {
    const kept = !keep || keep.has(i);
    const body = l.s.map((seg) => (typeof seg === "string" ? esc(seg) : segHTML(seg, mode, step))).join("");
    let tag = "";
    if (mode === "dark" && opts.tags) { const t = tagFor(i, kept); if (t) tag = `<span class="tag c-${t[0]}">${t[1]}</span>`; }
    const cls = ["ln"];
    if (!kept) cls.push("drop");
    if (mode === "dark" && l.rec === "A" && step >= 4) cls.push("rec-a");
    if (l.ans) cls.push("ans");
    if (opts.cell && !lineCells(i).has(opts.cell)) cls.push("dim");
    return `<div class="${cls.join(" ")}"><span class="no">${i + 1}</span><span>${tag}</span><span class="body">${body}</span></div>`;
  }).join("");
  if (opts.cell === "rename" || opts.cell === "delete") $$(".v", box).forEach((v) => { if (v.dataset.c === opts.cell) v.style.outline = "2px solid var(--ink)"; });
}
function questionHTML(mode, step = 5) {
  const v = mode === "dark" && step >= 2 ? `<span class="v alias">User A</span>` : segHTML({ a: "A" }, mode, mode === "dark" ? Math.min(step, 1) : 5);
  return `Which device belongs to ${v}?`;
}
const REPLY = { orig: ["porch camera", true, "right — but Alan's name left"], mask: ["hall lamp", false, "a guess between 3 records"], shorten: ["living room", false, "the device line was cut"], dark: ["porch camera", true, "right — nothing sensitive left"] };
function verdictFor(mode, step) {
  if (mode === "orig") return [0, 1, 1, 0];
  if (mode === "mask") return [1, 0, 1, 0];
  if (mode === "shorten") return [0, 1, 0, 1];
  return [step >= 3 ? 1 : 0, 1, 1, step >= 5 ? 1 : 0];
}
const VLAB = [["Secret stays in", "Secret leaks"], ["Points to the record", "Points nowhere"], ["Answer kept", "Answer cut"], ["Fits 50% budget", "Over budget"]];
function renderDemo() {
  const m = state.demo, st = m === "dark" ? state.step : 5;
  $("#demoQ").innerHTML = questionHTML(m, st);
  renderLog($("#demoLog"), m, { step: st });
  const keep = keepSet(m, st);
  const used = LOG.reduce((n, l, i) => n + (!keep || keep.has(i) ? lineTokens(l, m, st) : 0), 0);
  const share = (used / TOTAL_TOK) * 100, v = verdictFor(m, st);
  const showReply = m !== "dark" || st >= 5, r = REPLY[m];
  $("#demoVerdict").innerHTML = `<div class="vtiles">${v.map((ok, i) =>
    `<div class="vt ${ok ? "ok" : "no"}"><div class="ic" aria-hidden="true">${ok ? "✓" : "✕"}</div><div>${VLAB[i][ok ? 0 : 1]}</div></div>`).join("")}</div>
    <div class="budget"><div style="display:flex;justify-content:space-between;font-size:13px"><span class="muted">Prompt length</span><b class="num">${Math.round(share)}%</b></div>
      <div class="bar"><i style="width:${Math.min(share, 100)}%;background:${share > 50.5 ? "var(--leak)" : "var(--dark)"}"></i><b></b></div></div>
    <div class="reply"><div class="k">Model says (illustrative)</div>${showReply ? `<div style="font-weight:800;font-size:18px;margin:2px 0" class="${r[1] ? "blue" : "vm"}">${r[0]} ${r[1] ? "✓" : "✕"}</div><div class="muted" style="font-size:12.5px">${r[2]}</div>` : '<div class="muted">…</div>'}</div>`;
  $$("#demoSeg button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.m === m));
  $("#demoSteps").innerHTML = m === "dark" ? STEPS.map((s, i) => `<button data-s="${i + 1}" class="${i + 1 < st ? "done" : i + 1 === st ? "cur" : ""}">${i + 1} · ${s}</button>`).join("") : "";
  $$("#demoSteps button").forEach((b) => b.addEventListener("click", () => { stopDemo(); state.step = +b.dataset.s; renderDemo(); }));
}
function stopDemo() { clearInterval(timers.demo); timers.demo = 0; $("#demoPlay").textContent = "▶ Watch DARK work"; }
function playDemo() {
  if (timers.demo) { stopDemo(); return; }
  state.demo = "dark"; state.step = 0; renderDemo();
  $("#demoPlay").textContent = "❚❚ Pause";
  timers.demo = setInterval(() => { state.step++; renderDemo(); if (state.step >= 5) stopDemo(); }, REDUCE ? 400 : 1500);
}

/* ================================================================== 3b · one value, two jobs */
const JOBREC = [["A", "porch camera"], ["B", "hall lamp"], ["C", "desk plug"]];
const JOBMODE = [
  { tok: (k) => ACC[k], cls: "leak", leaves: "the real name leaves", reply: ["porch camera", true], jobs: [0, 1], st: ["✕ leaks", "✓ finds record 1"], out: ["Keep it", "the question works, but the secret leaks."] },
  { tok: () => "█████", cls: "mask", leaves: "nothing secret leaves", reply: ["hall lamp?", false], jobs: [1, 0], st: ["✓ stays inside", "✕ points nowhere"], out: ["Hide it", "nothing leaks, but the question breaks."] },
  { tok: (k) => "User " + k, cls: "alias", leaves: "only the stand-in leaves", reply: ["porch camera", true], jobs: [1, 1], st: ["✓ stays inside", "✓ finds record 1"], out: ["Rename it", "both jobs are done."] },
];
function svgChip(p, x, y, str, kind, fs = 14) {
  const ww = kind === "mask" ? fs * 3.4 : str.length * fs * 0.6 + 20, hh = fs + 12;
  const fill = { leak: "f-leak", alias: "f-dark", mask: "f-ink" }[kind] || "f-card";
  S("rect", { x, y: y - hh / 2, width: ww, height: hh, rx: hh / 2, class: fill }, p);
  if (kind !== "mask") T(p, x + ww / 2, y + fs * 0.36, str, "lbl-b", { "text-anchor": "middle", style: `fill:#fff;font-size:${fs}px` });
  return ww;
}
CHARTS.jobs = {
  draw(el) {
    const { svg, w, h } = frame(el), M = JOBMODE[state.job], mask = state.job === 1;
    const iw = Math.round(w * 0.66), ox = iw + 22, ow = w - ox, cx = ox + ow / 2;
    S("rect", { x: 1, y: 26, width: iw - 2, height: h - 28, rx: 14, fill: "none", class: "s-dark", "stroke-width": 1.5, "stroke-dasharray": "6 5" }, svg);
    T(svg, 12, 16, "Inside the company", "lbl-b t-dark");
    S("rect", { x: ox, y: 26, width: ow, height: h - 28, rx: 14, style: "fill:var(--leak-soft)" }, svg);
    T(svg, cx, 16, "Chatbot · outside", "lbl-b t-leak", { "text-anchor": "middle" });
    // the question
    const qx = 16, qy = 76, qw = iw - 32;
    S("rect", { x: qx, y: qy - 24, width: qw, height: 48, rx: 24, class: "f-card s-g3", "stroke-width": 1.4 }, svg);
    const qt = T(svg, qx + 18, qy + 6, "Which device belongs to", "lbl", { style: "font-size:16px" });
    const tx = qx + 18 + qt.getComputedTextLength() + 8, cw = svgChip(svg, tx, qy, M.tok("A"), M.cls, 15);
    T(svg, tx + cw + 5, qy + 6, "?", "lbl", { style: "font-size:16px" });
    // three records
    const rw = (iw - 32 - 24) / 3, ry = 168, rh = 132;
    JOBREC.forEach(([k, dev], i) => {
      const rx = 16 + i * (rw + 12), hit = !mask && k === "A";
      S("rect", { x: rx, y: ry, width: rw, height: rh, rx: 12, class: hit ? "s-dark" : "f-card s-g3", "stroke-width": hit ? 3 : 1.2, style: hit ? "fill:var(--dark-soft)" : null }, svg);
      T(svg, rx + 12, ry + 22, "record " + (i + 1), "lbl-s", { style: "font-weight:700" });
      T(svg, rx + 12, ry + 50, "customer", "lbl-s");
      svgChip(svg, rx + 12, ry + 72, M.tok(k), M.cls, 12);
      T(svg, rx + 12, ry + 112, dev, "lbl", { style: `font-weight:${k === "A" ? 800 : 600};${k === "A" ? "fill:var(--good)" : ""}` });
    });
    // pointer arrows
    const sx = tx + cw / 2, sy = qy + 20;
    (mask ? [0, 1, 2] : [0]).forEach((i) => {
      const ex = 16 + i * (rw + 12) + rw / 2, ey = ry - 6, my = (sy + ey) / 2;
      const p = S("path", { d: `M${sx},${sy} C${sx},${my} ${ex},${my} ${ex},${ey}`, fill: "none", class: mask ? "s-leak" : "s-dark", "stroke-width": 2.6, "stroke-dasharray": "7 6", "stroke-linecap": "round" }, svg);
      if (!REDUCE) S("animate", { attributeName: "stroke-dashoffset", from: 26, to: 0, dur: "0.8s", repeatCount: "indefinite" }, p);
      S("circle", { cx: ex, cy: ey, r: 4, class: mask ? "f-leak" : "f-dark" }, svg);
      if (mask) T(svg, ex + 10, ey - 6, "?", "lbl-b t-leak", { style: "font-size:18px" });
    });
    if (!mask) T(svg, iw - 14, (sy + ry) / 2 + 6, "points at record 1", "lbl-b t-dark", { "text-anchor": "end" });
    T(svg, 16, h - 14, mask ? "Which record? All three look the same, so the pointer is lost." : state.job === 0 ? "The real name points at record 1 …" : "User A points at record 1, and is not a real name.", "lbl-s", { style: "font-weight:650" });
    // what leaves, and the reply
    const pd = `M${qx + qw - 4},${qy} L${cx - 30},${92}`;
    S("path", { d: pd, fill: "none", class: mask ? "s-g2" : state.job === 0 ? "s-leak" : "s-dark", "stroke-width": 2 }, svg);
    for (let k = 0; k < 3; k++) {
      const c = S("circle", { r: 6, class: { leak: "f-leak", mask: "f-ink", alias: "f-dark" }[M.cls] }, svg);
      if (!REDUCE) S("animateMotion", { dur: "1.8s", repeatCount: "indefinite", begin: `${-k * 0.6}s`, path: pd }, c);
      else { c.setAttribute("cx", cx - 40); c.setAttribute("cy", 90); }
    }
    S("circle", { cx, cy: 92, r: 30, class: "f-leak" }, svg);
    T(svg, cx, 99, "LLM", "lbl-b", { "text-anchor": "middle", style: "fill:#fff;font-size:18px" });
    T(svg, cx, 152, "it sees", "lbl-s", { "text-anchor": "middle" });
    const tw = M.cls === "mask" ? 15 * 3.4 : M.tok("A").length * 15 * 0.6 + 20;
    svgChip(svg, cx - tw / 2, 176, M.tok("A"), M.cls, 15);
    T(svg, cx, 226, "it answers", "lbl-s", { "text-anchor": "middle" });
    T(svg, cx, 252, M.reply[0] + (M.reply[1] ? "  ✓" : "  ✕"), "lbl-b", { "text-anchor": "middle", style: `font-size:17px;fill:${M.reply[1] ? "var(--good)" : "var(--bad)"}` });
    T(svg, cx, h - 14, M.leaves, state.job === 0 ? "lbl-b t-leak" : "lbl-b t-dark", { "text-anchor": "middle" });
  },
};
function renderJobs(flash = true) {
  const M = JOBMODE[state.job];
  $$("#jobSeg button").forEach((b) => b.setAttribute("aria-pressed", +b.dataset.j === state.job));
  ["#job1", "#job2"].forEach((id, k) => {
    const el = $(id), ok = M.jobs[k];
    el.className = "job " + (ok ? "ok" : "no");
    $(".job-st", el).textContent = M.st[k];
    if (flash && !REDUCE) { void el.offsetWidth; el.classList.add("flip"); }
  });
  const o = $("#jobOut");
  o.className = "job-out " + (state.job === 2 ? "ok" : "no");
  o.innerHTML = `<b>${M.out[0]}:</b> ${M.out[1]}`;
  if (flash && !REDUCE) { void o.offsetWidth; o.classList.add("jpop"); }
  draw("jobs");
}
function stopJobs() { clearInterval(timers.job); timers.job = 0; const b = $("#jobPlay"); if (b) b.textContent = "▶ Play all three"; }
function playJobs() {
  if (timers.job) { stopJobs(); return; }
  state.job = 0; renderJobs();
  $("#jobPlay").textContent = "❚❚ Pause";
  timers.job = setInterval(() => { state.job++; renderJobs(); if (state.job >= 2) stopJobs(); }, REDUCE ? 900 : 2600);
}

/* ================================================================== 7b · fit: what "fill" means */
function lineOps(i) {
  const l = LOG[i], segs = l.s.filter((g) => typeof g !== "string"), ops = [];
  if (segs.some((g) => g.a === "A")) ops.push("rename");
  if (segs.some((g) => g.a !== "A")) ops.push("delete");
  ops.push(l.rec === "A" ? "keep" : "fill");
  return ops;
}
const OPL = { rename: "R", delete: "D", keep: "K", fill: "F" };
function pack(b) {
  const budget = Math.round((TOTAL_TOK * b) / 100), toks = LOG.map((l) => lineTokens(l, "dark", 3));
  const rec = [], fill = [], out = [];
  let used = 0;
  // the prompt never exceeds the budget: a record longer than the budget is cut, so its last lines (often the answer) are lost
  LOG.forEach((l, i) => { if (l.rec !== "A") return; if (used + toks[i] <= budget) { rec.push(i); used += toks[i]; } else out.push(i); });
  const over = out.length > 0, ansCut = out.some((i) => LOG[i].ans);
  if (!over) LOG.forEach((l, i) => { if (l.rec === "A") return; if (used + toks[i] <= budget) { fill.push(i); used += toks[i]; } else out.push(i); });
  else LOG.forEach((l, i) => { if (l.rec !== "A") out.push(i); });
  return { budget, toks, rec, fill, out, used, over, ansCut };
}
{ const P = pack(50); KEEP.dark = new Set([...P.rec, ...P.fill]); }
const fitT = [];
function renderFit(animate = false) {
  fitT.forEach(clearTimeout); fitT.length = 0;
  const b = +$("#fitB").value, P = pack(b), W = (n) => (n / TOTAL_TOK) * 100;
  $("#fitOut").innerHTML = `<b>${b}%</b> of the log = ${P.budget} tokens`;
  $("#fitList").innerHTML = LOG.map((l, i) => {
    const body = l.s.map((seg) => (typeof seg === "string" ? esc(seg) : segHTML(seg, "dark", 3))).join("");
    const tags = lineOps(i).map((o) => `<span class="tag c-${o}" title="${o}">${OPL[o]}</span>`).join("");
    return `<div class="fl" data-i="${i}"><span class="fl-t">${tags}</span><span class="fl-b">${body}</span><span class="fl-n">${P.toks[i]}</span></div>`;
  }).join("");
  $("#fitBar").innerHTML = `<div class="fb-zone" style="width:${b}%"><span>budget ${b}%</span></div>` +
    [...P.rec, ...P.fill].map((i) => `<i class="fb-blk ${LOG[i].rec === "A" ? "rec" : "fill"}" data-i="${i}" style="width:${W(P.toks[i])}%" title="line ${i + 1}: ${P.toks[i]} tokens"></i>`).join("");
  const steps = $$("#fitSteps li"), row = (i) => $(`#fitList .fl[data-i="${i}"]`), blk = (i) => $(`#fitBar .fb-blk[data-i="${i}"]`);
  const put = (i, cls) => { row(i).classList.add("in", cls); blk(i)?.classList.add("on"); };
  const sum = () => {
    $("#fitSum").innerHTML = `<b>${P.rec.length}</b> record lines + <b>${P.fill.length}</b> fill lines = <b>${P.used}</b> of ${P.budget} tokens · <b>${P.out.length}</b> lines left out` +
      (P.over ? `<div class="fit-warn">⚠ Alan's record alone is longer than this budget, so it is cut${P.ansCut ? " — and the answer line goes with it" : ""}. That is failure mode 1 on page 22.</div>` : "");
  };
  steps.forEach((s) => s.classList.remove("on"));
  $("#fitSum").innerHTML = "";
  if (!animate || REDUCE) { P.rec.forEach((i) => put(i, "rec")); P.fill.forEach((i) => put(i, "fill")); P.out.forEach((i) => row(i).classList.add("out")); steps.forEach((s) => s.classList.add("on")); sum(); return; }
  let t = 250;
  fitT.push(setTimeout(() => steps[0].classList.add("on"), t));
  P.rec.forEach((i) => fitT.push(setTimeout(() => put(i, "rec"), (t += 320))));
  fitT.push(setTimeout(() => steps[1].classList.add("on"), (t += 400)));
  P.fill.forEach((i) => fitT.push(setTimeout(() => put(i, "fill"), (t += 420))));
  fitT.push(setTimeout(() => steps[2].classList.add("on"), (t += 450)));
  P.out.forEach((i) => fitT.push(setTimeout(() => row(i).classList.add("out"), (t += 140))));
  fitT.push(setTimeout(sum, t + 250));
}

/* ================================================================== 5 · fixes */
const FIX = [
  { t: "Black out", sub: "Masking + LLMLingua-2", f1: 0.1712, leak: 0.0, v: "Safe — but points nowhere" },
  { t: "Shorten", sub: "Quito-X · best compressor", f1: 0.4831, leak: 98.1, v: "Good answers — secret leaks" },
  { t: "DARK", sub: "ours", f1: 0.4937, leak: 0.0, v: "Good answers — nothing leaks", ours: true },
];
const RC = 2 * Math.PI * 70;
function renderFixes() {
  $("#fixCols").innerHTML = FIX.map((f, i) => `<button class="card fx ${f.ours ? "ours" : ""}" data-i="${i}">
    <h3 class="${f.ours ? "blue" : ""}">${f.t}</h3><div class="sub">${f.sub}</div>
    <div class="ring"><svg viewBox="0 0 170 170"><circle class="bg" cx="85" cy="85" r="70"/><circle class="fg" cx="85" cy="85" r="70" stroke-dasharray="${RC}" stroke-dashoffset="${RC}"/></svg>
      <div class="val"><div>${pct(f.leak)}<small>cases leak</small></div></div></div>
    <div class="f1"><div class="row"><span>Answer quality (F1)</span><strong>${f.f1.toFixed(3)}</strong></div><div class="tr"><i></i><b style="left:${(0.6081 / 0.7) * 100}%" title="send everything: 0.608"></b></div></div>
    <div class="verdict-t ${f.ours ? "blue" : f.leak > 1 ? "vm" : ""}">${f.v}</div></button>`).join("");
  $$("#fixCols .fx").forEach((c) => c.addEventListener("click", () => revealFix(+c.dataset.i, !c.classList.contains("shown"))));
}
function revealFix(i, on) {
  const c = $(`#fixCols .fx[data-i="${i}"]`), f = FIX[i];
  c.classList.toggle("shown", on);
  $(".ring .fg", c).setAttribute("stroke-dashoffset", on ? RC * (1 - f.leak / 100) : RC);
  $(".f1 .tr i", c).style.width = on ? (f.f1 / 0.7) * 100 + "%" : "0";
}

/* ================================================================== 6 · prior work map */
CHARTS.prior = {
  grow: true, dur: 600,
  draw(el, t = 1) {
    const { svg, w, h } = frame(el);
    const m = { l: 44, r: 6, t: 6, b: 40 }, qw = (w - m.l - m.r) / 2, qh = (h - m.t - m.b) / 2;
    [[0, 0, "Compressors", "keep the pointer, leak the secret", "var(--leak-soft)"], [1, 0, "", "", "var(--dark-soft)"], [0, 1, "", "keeps neither", "var(--grid)"], [1, 1, "Masking", "keeps the secret, loses the pointer", "var(--grid)"]]
      .forEach(([cx, cy, lbl, sub, fill]) => {
        S("rect", { x: m.l + cx * qw + 4, y: m.t + cy * qh + 4, width: qw - 8, height: qh - 8, rx: 16, style: `fill:${fill}` }, svg);
        if (lbl) T(svg, m.l + cx * qw + 22, m.t + cy * qh + 32, lbl, "lbl-b", { style: "font-size:16px" });
        if (sub) T(svg, m.l + cx * qw + 22, m.t + cy * qh + (lbl ? 51 : 32), sub, "lbl-s");
      });
    T(svg, m.l + qw * 0.5, h - 12, "Secret leaks", "axlbl", { "text-anchor": "middle", style: "font-weight:650" });
    T(svg, m.l + qw * 1.5, h - 12, "Secret stays inside", "axlbl", { "text-anchor": "middle", style: "font-weight:650" });
    T(svg, 16, m.t + qh * 0.5, "Pointer kept", "axlbl", { "text-anchor": "middle", transform: `rotate(-90 16 ${m.t + qh * 0.5})`, style: "font-weight:650" });
    T(svg, 16, m.t + qh * 1.5, "Pointer lost", "axlbl", { "text-anchor": "middle", transform: `rotate(-90 16 ${m.t + qh * 1.5})`, style: "font-weight:650" });
    const groups = { "0-1": [], "1-0": [], "1-1": [] };
    PRIOR.forEach((p) => groups[`${p.secret}-${p.pointer}`].push(p));
    const pick = (id) => { state.prior = id; renderPrior(); draw("prior"); };
    const place = (list, qx, qy, cols, y0) => list.forEach((p, i) => {
      const rows = Math.ceil(list.length / cols), step = Math.min(46, (qh - y0 - 14) / rows), chh = clamp(step - 7, 20, 36);
      const cw = (qw - 44 - (cols - 1) * 10) / cols, c = i % cols, r = Math.floor(i / cols);
      const x = m.l + qx * qw + 22 + c * (cw + 10), y = m.t + qy * qh + y0 + r * step;
      const sel = state.prior === p.id, g = S("g", { style: `opacity:${clamp(t * 1.8 - i * 0.1, 0, 1)};cursor:pointer` }, svg);
      const stroke = p.kind === "dark" ? "s-dark" : p.kind === "mask" ? "s-g1" : "s-leak";
      S("rect", { x, y, width: cw, height: chh, rx: chh / 2, class: (p.kind === "dark" ? "f-dark grad " : "f-card ") + stroke + " lift", "stroke-width": sel ? 3 : 1.2 }, g);
      T(g, x + cw / 2, y + chh / 2 + 5, p.name, "lbl", { "text-anchor": "middle", style: `font-weight:${sel ? 800 : 650};${p.kind === "dark" ? "fill:#fff" : ""}` });
      g.addEventListener("click", () => pick(p.id));
      g.addEventListener("keydown", (e) => { if (e.key === "Enter") pick(p.id); });
      bindTip(g, `<div class="h">${esc(p.name)}</div>${esc(p.what)}`, p.name);
    });
    place(groups["0-1"], 0, 0, 2, 70);
    T(svg, m.l + qw * 1.5, m.t + qh / 2 - 30, "keeps both", "lbl-b t-dark", { "text-anchor": "middle", style: "font-size:16px" });
    place(groups["1-1"], 1, 0, 1, qh / 2 - 16);
    place(groups["1-0"], 1, 1, 1, qh / 2 - 4);
  },
};
function renderPrior() {
  const p = PRIOR.find((x) => x.id === state.prior), a = armById[p.id];
  const bar = (v, max, col) => `<div style="height:14px;border-radius:7px;background:var(--grid);position:relative;margin-top:4px"><i style="position:absolute;left:0;top:0;bottom:0;width:${Math.max((v / max) * 100, 0.6)}%;background:${col};border-radius:7px;transition:width .5s"></i></div>`;
  $("#priorCard").innerHTML = `<div class="hero-card" style="gap:12px;height:100%">
    <div class="k">Selected</div>
    <div style="font-size:30px;font-weight:800" class="${p.kind === "dark" ? "blue" : ""}">${esc(p.name)}</div>
    <div class="muted" style="font-size:15px">${esc(p.what)}</div>
    <div style="margin-top:10px"><div style="display:flex;justify-content:space-between;align-items:baseline"><span>Answer quality (F1)</span><b class="num" style="font-size:24px">${a.f1.toFixed(3)}</b></div>${bar(a.f1, 0.7, p.kind === "dark" ? "var(--dark)" : "var(--g1)")}</div>
    <div><div style="display:flex;justify-content:space-between;align-items:baseline"><span>Cases that leak</span><b class="num ${a.leak > 1 ? "vm" : "blue"}" style="font-size:24px">${pct(a.leak)}</b></div>${bar(a.leak, 100, "var(--leak)")}</div>
    <div class="muted" style="font-size:12.5px;margin-top:auto">Click any box on the map</div></div>`;
}

/* ================================================================== 7 · rule */
function renderRule() {
  $("#ruleQ").innerHTML = questionHTML("dark");
  renderLog($("#ruleLog"), "dark", { tags: true, cell: state.cell });
  $$("#matrix .cell").forEach((c) => c.setAttribute("aria-pressed", c.dataset.c === state.cell));
}
function toggleRulePlay() {
  if (timers.rule) { clearInterval(timers.rule); timers.rule = 0; $("#rulePlay").textContent = "▶ Play"; return; }
  const order = ["rename", "delete", "keep", "fill"];
  $("#rulePlay").textContent = "❚❚ Pause";
  const next = () => { state.cell = order[(order.indexOf(state.cell) + 1) % 4]; renderRule(); };
  state.cell = "fill"; next();
  timers.rule = setInterval(next, 2600);
}

/* ================================================================== 8 · record */
const REC_LINES = [["customer: User A", "anchor"], ["room: living room", ""], ["plan: basic", ""], ["status: online", ""], ["device: porch camera", "answer"], ["e-mail: [removed]", ""]];
CHARTS.recdiag = {
  draw(el) {
    const { svg, w, h } = frame(el);
    const r = state.rec, lh = (h - 30) / REC_LINES.length;
    REC_LINES.forEach(([txt, role], i) => {
      const y = 6 + i * lh, prot = r === 2 || (r === 1 && role === "anchor"), risk = role === "answer" && !prot;
      S("rect", { x: 30, y, width: w - 34, height: lh - 6, rx: 7, style: `fill:${prot ? "var(--dark-soft)" : risk ? "var(--leak-soft)" : "var(--bg)"}`, class: prot ? "s-dark" : risk ? "s-leak" : "s-g3", "stroke-width": prot || risk ? 1.8 : 1, "stroke-dasharray": risk ? "5 4" : null }, svg);
      T(svg, 42, y + lh / 2 + 1, txt, "lbl", { style: `font-family:var(--mono);font-size:12px;${role === "answer" ? "font-weight:800" : ""}` });
      if (prot || risk) T(svg, 14, y + lh / 2 + 2, prot ? "🔒" : "⚠", "lbl", { "text-anchor": "middle" });
      if (role) T(svg, w - 12, y + lh / 2 + 1, role === "anchor" ? "name" : risk ? "may be cut" : "answer", risk ? "lbl-s t-leak" : "lbl-s", { "text-anchor": "end", style: "font-weight:700" });
    });
    T(svg, w / 2, h - 4, r === 2 ? "whole record protected" : r === 1 ? "only the name line protected" : "nothing protected", r === 2 ? "lbl-s t-dark" : "lbl-s", { "text-anchor": "middle", style: "font-weight:700" });
  },
};
let recAnim = 0;
function renderRecord(animate = true) {
  $$("#recOpts button").forEach((b) => b.setAttribute("aria-pressed", +b.dataset.r === state.rec));
  draw("recdiag");
  const target = RETAIN[state.rec].v, el = $("#recPct"), wf = $("#recWaffle");
  if (!wf.children.length) wf.innerHTML = Array.from({ length: 100 }, () => "<i></i>").join("");
  const from = animate ? parseFloat(el.dataset.v || "0") : target;
  cancelAnimationFrame(recAnim);
  const t0 = performance.now(), dur = animate && !REDUCE ? 700 : 1;
  const step = (now) => {
    const p = Math.min(1, (now - t0) / dur), v = from + (target - from) * ease(p);
    el.textContent = (p === 1 && target === 100 ? "100" : v.toFixed(1)) + "%";
    el.className = "big " + (state.rec === 2 ? "blue" : "");
    [...wf.children].forEach((c, i) => c.classList.toggle("blue", i < Math.round(v)));
    if (p < 1) recAnim = requestAnimationFrame(step); else el.dataset.v = target;
  };
  recAnim = requestAnimationFrame(step);
}
CHARTS.retain = { table: () => tbl(["Protected region", "Answer record kept (2,728 cases)"], RETAIN.map((d) => [d.label, pct(d.v)]), (r, i) => i === 2) };
CHARTS.ri = {
  draw(el) {
    const { svg, w, h } = frame(el);
    const lw = 230, cw = 110, top = 28, rh = (h - top - 4) / RI.length;
    const fx0 = lw + cw * 3 + 20, x = lin(0, 0.65, fx0, w - 70);
    ["Answer survives", "Accounts stay distinct", "Question matches"].forEach((t, j) => T(svg, lw + cw * j + cw / 2, 14, t, "lbl-s", { "text-anchor": "middle", style: "font-weight:650" }));
    T(svg, fx0, 14, "F1", "lbl-s", { style: "font-weight:650" });
    RI.forEach((d, i) => {
      const cy = top + rh * i + rh / 2;
      if (d.ours) S("rect", { x: -4, y: top + rh * i + 2, width: w + 4, height: rh - 4, rx: 8, style: "fill:var(--dark-soft)" }, svg);
      T(svg, 0, cy + 5, d.cfg.replace("… ", "↳ "), d.ours ? "lbl-b t-dark" : "lbl");
      [d.As, d.Ec, d.Mr].forEach((v, j) => {
        const cx = lw + cw * j + cw / 2;
        if (v === 100) T(svg, cx, cy + 6, "✓", "lbl-b", { "text-anchor": "middle", style: "fill:var(--good);font-size:18px" });
        else if (v === 0) T(svg, cx, cy + 6, "✕", "lbl-b", { "text-anchor": "middle", style: "fill:var(--bad);font-size:18px" });
        else T(svg, cx, cy + 5, Math.round(v) + "%", "lbl", { "text-anchor": "middle", style: "fill:var(--leak-ink);font-weight:700" });
      });
      const bh = Math.min(rh * 0.5, 18);
      S("path", { d: hbarPath(x(0), cy - bh / 2, x(0.65) - x(0), bh, bh / 2), class: "track" }, svg);
      S("path", { d: hbarPath(x(0), cy - bh / 2, x(d.f1) - x(0), bh, bh / 2), class: (d.ours ? "f-dark" : i === 0 ? "f-ink" : "f-g1") + " hb" }, svg);
      T(svg, x(d.f1) + 8, cy + 5, d.f1.toFixed(3), d.ours ? "lbl-b t-dark" : "lbl");
    });
  },
  table: () => tbl(["Configuration", "Answer survives", "Accounts distinct", "Question matches", "RI", "F1"], RI.map((d) => [d.cfg, d.As, d.Ec, d.Mr, d.RI, d.f1.toFixed(4)]), (r) => r[0] === "DARK"),
};

/* ================================================================== 9 · alias */
const RANK_ACC = ["Alan", "Bob", "Carol", "Dana", "Evan"], LET = "ABCDE";
const rank = { keyed: false, perm: [0, 1, 2, 3, 4], trials: 1, hits: 5, anim: 0, key: "" };
const hexKey = () => Array.from({ length: 8 }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("");
function shuffle() { const p = [0, 1, 2, 3, 4]; for (let i = 4; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } return p; }
function rankTrial() { rank.perm = rank.keyed ? shuffle() : [0, 1, 2, 3, 4]; rank.key = rank.keyed ? hexKey() : ""; rank.trials++; rank.hits += rank.perm.filter((p, i) => p === i).length; }
CHARTS.bipartite = {
  grow: true, dur: 650,
  draw(el, t = 1) {
    const { svg, w, h } = frame(el);
    const lx = 40, rx = w - 10, top = 56, rh = (h - top - 34) / 5, bw = 190, aw = 120;
    T(svg, lx, 22, "Real names, A → Z", "lbl-b");
    T(svg, rx, 22, "Stand-ins, A → E", "lbl-b", { "text-anchor": "end" });
    T(svg, (lx + bw + rx - aw) / 2, 22, rank.keyed ? "secret key: lines cross" : "no key: lines run straight", rank.keyed ? "lbl-b t-dark" : "lbl-b t-leak", { "text-anchor": "middle", style: "font-size:15px" });
    const ys = (i) => top + rh * i + rh / 2;
    RANK_ACC.forEach((a, i) => {
      const j = rank.perm[i], ok = i === j, x0 = lx + bw, x1 = rx - aw, y0 = ys(i), y1 = ys(j);
      const len = Math.hypot(x1 - x0, y1 - y0) * 1.2;
      const cd = `M${x0},${y0}C${(x0 + x1) / 2},${y0} ${(x0 + x1) / 2},${y1} ${x1},${y1}`;
      if (ok) S("path", { d: cd, class: "s-leak glow", "stroke-width": 12, "stroke-dasharray": len, "stroke-dashoffset": len * (1 - t) }, svg);
      S("path", { d: cd, fill: "none", class: ok ? "s-leak" : "s-g2", "stroke-width": ok ? 3.5 : 2, "stroke-linecap": "round", "stroke-dasharray": len, "stroke-dashoffset": len * (1 - t) }, svg);
      S("rect", { x: lx, y: y0 - 18, width: bw, height: 36, rx: 10, class: "f-card s-g3 lift", "stroke-width": 1.2 }, svg);
      T(svg, lx + bw / 2, y0 + 5, a, "lbl", { "text-anchor": "middle", style: "font-size:15px;font-weight:650" });
      if (t > 0.9) T(svg, lx - 10, y0 + 6, ok ? "✓" : "✕", "lbl-b", { "text-anchor": "end", style: `fill:${ok ? "var(--bad)" : "var(--muted)"};font-size:18px` });
    });
    for (let j = 0; j < 5; j++) {
      const y = ys(j);
      S("rect", { x: rx - aw, y: y - 18, width: aw, height: 36, rx: 10, class: "f-dark grad lift" }, svg);
      T(svg, rx - aw / 2, y + 5, "User " + LET[j], "lbl-b", { "text-anchor": "middle", style: "fill:#fff" });
    }
    T(svg, lx - 18, h - 6, "✓ = the attacker gets it right by matching row to row", "lbl-s");
  },
};
CHARTS.rank = {
  draw(el) {
    const { svg, w } = frame(el);
    const x = lin(0, 100, 0, w - 4), y0 = 26, bh = 16;
    const mean = rank.trials ? (rank.hits / (rank.trials * 5)) * 100 : 0;
    S("rect", { x: 0, y: y0, width: w - 4, height: bh, rx: 8, class: "track" }, svg);
    S("path", { d: hbarPath(0, y0, x(mean), bh, 8), class: (rank.keyed ? "f-dark" : "f-leak") + " hb" }, svg);
    T(svg, 0, 14, `${rank.trials.toLocaleString()} key${rank.trials === 1 ? "" : "s"} tried`, "lbl-s");
    S("line", { x1: x(20), x2: x(20), y1: y0 - 5, y2: y0 + bh + 5, class: "s-ink", "stroke-width": 2 }, svg);
    T(svg, x(20), y0 + bh + 20, "guessing 20%", "lbl-s", { "text-anchor": "middle" });
  },
};
function renderMapFlow() {
  const k = LET[rank.perm[0]];
  $("#mapFlow").innerHTML = `
  <div class="mf-st"><div class="mf-h">1 · Names in this log</div><div class="mf-chips">${RANK_ACC.map((n) => `<span class="v secret">${n}</span>`).join("")}</div></div>
  <span class="mf-ar" aria-hidden="true">→</span>
  <div class="mf-st"><div class="mf-h">2 · Hand out letters</div>${rank.keyed
    ? `<div class="mf-key on">🔑 secret key <code>${rank.key}</code></div><div class="muted">the key shuffles the order</div>`
    : `<div class="mf-key">no key</div><div class="muted">alphabetical: A, B, C …</div>`}</div>
  <span class="mf-ar" aria-hidden="true">→</span>
  <div class="mf-st wide"><div class="mf-h">3 · The map (new for every prompt)</div><div class="mf-map">${RANK_ACC.map((n, i) =>
    `<span class="mf-p" style="--d:${i * 80}ms"><span class="v secret">${n}</span>→<span class="v alias">User ${LET[rank.perm[i]]}</span></span>`).join("")}</div></div>
  <span class="mf-ar" aria-hidden="true">→</span>
  <div class="mf-st"><div class="mf-h">4 · Same map in question and log</div><div class="mf-q">Which device belongs to <span class="v alias">User ${k}</span>?</div>
    <div class="mf-q">log: customer <span class="v alias">User ${k}</span></div><div class="mf-lock">🔒 map + key stay in the company</div></div>`;
}
function renderRank(anim = false) {
  if (anim) renderMapFlow();
  const mean = rank.trials ? (rank.hits / (rank.trials * 5)) * 100 : 0;
  $("#rankBig").textContent = pct(mean);
  $("#rankBig").className = "big " + (rank.keyed ? "blue" : "vm");
  $$("#rankSeg button").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.k === +rank.keyed)));
  draw("rank");
  draw("bipartite", anim);
}
function runRank() {
  cancelAnimationFrame(rank.anim);
  rank.trials = 0; rank.hits = 0;
  const step = () => {
    for (let k = 0; k < 20 && rank.trials < 1000; k++) rankTrial();
    renderRank(false);
    if (rank.trials < 1000) rank.anim = requestAnimationFrame(step); else { draw("bipartite", true); renderMapFlow(); }
  };
  step();
}

/* ================================================================== 10 · setup */
const FLOW = [
  ["📄", "IoT log", "7,005", "median tokens", "Each test case starts from one long device log. The median length is 7,005 tokens."],
  ["❓", "Question", "1 name", "account or record ID", "The question names one account (1,500 cases) or one record ID (1,228 cases)."],
  ["✂", "Shorten", "50%", "of the log kept", "Every method must fit the same budget: half of the original length."],
  ["🤖", "Reader", "2 LLMs", "Qwen · Granite", "Qwen2.5-7B-Instruct answers. Granite-3.1-8B-Instruct is a second check."],
  ["✅", "Score", "F1 + leak", "two numbers", "F1 scores the answer. Leak means a protected value can be recovered from the prompt."],
];
function renderSetup(sel = 0) {
  $("#setupFlow").innerHTML = FLOW.map(([ic, n, v, s], i) => (i ? '<span class="fa">→</span>' : "") +
    `<button class="fb" data-i="${i}" aria-pressed="${i === sel}"><div class="ico">${ic}</div><b>${n}</b><div class="v">${v}</div><div class="s">${s}</div></button>`).join("");
  $("#setupInfo").textContent = FLOW[sel][4];
  $$("#setupFlow .fb").forEach((b) => b.addEventListener("click", () => renderSetup(+b.dataset.i)));
}
CHARTS.dataset = {
  grow: true,
  draw(el, t = 1) {
    const { svg, w, h } = frame(el);
    const m = { l: 140, r: 80, t: 22, b: 28 };
    const x = lin(0, 20000, m.l, w - m.r), rh = (h - m.t - m.b) / DATASET.length;
    T(svg, m.l, 12, "median tokens per case", "lbl-s");
    T(svg, w, 12, "cases", "lbl-s", { "text-anchor": "end" });
    gridX(svg, x, [0, 5000, 10000, 15000, 20000], m.t, h - m.b, (v) => (v ? v / 1000 + "k" : "0"), h - m.b + 16);
    DATASET.forEach((d, i) => {
      const cy = m.t + rh * i + rh / 2, bh = Math.min(rh * 0.6, 22);
      T(svg, 0, cy + 4, d.src, "lbl", { style: "font-family:var(--mono);font-size:12.5px" });
      S("path", { d: hbarPath(x(0), cy - bh / 2, x(20000) - x(0), bh, bh / 2), class: "track" }, svg);
      S("path", { d: hbarPath(x(0), cy - bh / 2, (x(d.tokens) - x(0)) * t, bh, bh / 2), class: "f-g1 hb" }, svg);
      if (t > 0.95) T(svg, x(d.tokens) + 6, cy + 4, d.tokens.toLocaleString(), "lbl-s");
      T(svg, w, cy + 5, d.cases.toLocaleString(), "lbl-b", { "text-anchor": "end" });
      bindTip(S("rect", { x: -6, y: m.t + rh * i + 1, width: w + 12, height: rh - 2, rx: 7, class: "hit" }, svg),
        `<div class="h">${d.src}</div>` + trow("Cases", d.cases) + trow("Median tokens", d.tokens.toLocaleString()) + trow("Records / case", d.records.toFixed(2)) + trow("Protected values / case", d.values.toFixed(1)), d.src);
    });
  },
  table: () => tbl(["Source", "Cases", "Median tokens", "Records/case", "Record (chars)", "Values/case"],
    DATASET.map((d) => [d.src, d.cases, d.tokens.toLocaleString(), d.records.toFixed(2), d.block.toLocaleString(), d.values.toFixed(1)]).concat([["overall", "2,728", "7,005", "4.27", "—", "12.8"]])),
};

/* ================================================================== 11 · frontier */
function visibleArms() {
  const b = state.build, s = state.show;
  return ARMS.filter((a) => {
    if (a.hidden) return false;
    if (state.qt !== "all" && !a.split) return false;
    return { full: true, pub: b >= 2, pubnative: b >= 2 && s.native, mask: b >= 3, masknative: b >= 3 && s.native, dark: b >= 4, abl: b >= 4 && s.abl }[a.fam];
  });
}
const armVal = (a) => (state.qt === "all" ? { f1: a.f1, leak: a.leak } : { f1: a.split[state.qt][0], leak: a.split[state.qt][1] });
function marker(g, fam, cx, cy, big) {
  switch (fam) {
    case "full": return S("path", { d: `M${cx},${cy - 7}l7,7l-7,7l-7,-7z`, class: "f-ink s-card", "stroke-width": 1.5 }, g);
    case "dark": return S("circle", { cx, cy, r: big ? 10 : 7, class: "f-dark s-card", "stroke-width": 2 }, g);
    case "pub": return S("circle", { cx, cy, r: big ? 8.5 : 6.5, class: "f-leak s-card", "stroke-width": 1.5 }, g);
    case "pubnative": return S("circle", { cx, cy, r: 5.5, class: "f-card s-leak", "stroke-width": 1.8 }, g);
    case "mask": return S("rect", { x: cx - 6.5, y: cy - 6.5, width: 13, height: 13, rx: 2, class: "f-g1 s-card", "stroke-width": 1.5 }, g);
    case "masknative": return S("rect", { x: cx - 5.5, y: cy - 5.5, width: 11, height: 11, rx: 2, class: "f-card s-g1", "stroke-width": 1.8 }, g);
    case "abl": return S("circle", { cx, cy, r: 5.5, class: "f-g3 s-g1", "stroke-width": 1.2 }, g);
  }
}
function legendHTML(items) {
  return items.map(([fam, label]) => {
    const svg = document.createElementNS(NS, "svg"); svg.setAttribute("viewBox", "-9 -9 18 18"); marker(svg, fam, 0, 0, false);
    return `<span>${svg.outerHTML}${label}</span>`;
  }).join("");
}
const armTip = (a) => { const v = armVal(a); return `<div class="h">${esc(a.id === "full" ? "Send everything" : a.name)}</div>` + trow("F1", v.f1.toFixed(4)) + trow("Leak", pct(v.leak)); };
CHARTS.frontier = {
  grow: true, dur: 500,
  draw(el, t = 1) {
    const arms = visibleArms();
    const { svg, w, h } = frame(el);
    const m = { l: 52, r: 18, t: 34, b: 46 };
    const ymax = state.qt === "needle" ? 0.8 : 0.7;
    const x = lin(-4, 104, m.l, w - m.r), y = lin(0, ymax, h - m.b, m.t);
    const y0 = h - m.b;
    S("rect", { x: x(6), y: m.t - 10, width: w - m.r - x(6), height: y0 - m.t + 10, class: "zone-leak" }, svg);
    S("rect", { x: x(-3), y: m.t - 10, width: x(3) - x(-3), height: y0 - m.t + 10, rx: 8, style: "fill:var(--dark-soft)" }, svg);
    pill(svg, x(-3) + 1, m.t - 22, "no leak", "sdark", "start");
    T(svg, w - m.r - 4, m.t - 18, "leak zone", "lbl-s t-leak", { "text-anchor": "end", style: "font-weight:700;letter-spacing:.08em;text-transform:uppercase;font-size:10.5px" });
    gridY(svg, y, range(0, ymax, 0.1), m.l, w - m.r, (v) => v.toFixed(1));
    gridX(svg, x, [0, 25, 50, 75, 100], y0, y0 + 4, (v) => v + "%", y0 + 18);
    T(svg, (m.l + w - m.r) / 2, h - 8, "Cases that leak a secret →", "axlbl", { "text-anchor": "middle" });
    T(svg, 14, (m.t + y0) / 2, "Answer quality (F1) →", "axlbl", { "text-anchor": "middle", transform: `rotate(-90 14 ${(m.t + y0) / 2})` });
    S("line", { x1: m.l, x2: w - m.r, y1: y0, y2: y0, class: "baseline" }, svg);
    const dark = armById.DARK, quito = armById["Quito-X"];
    const dv = armVal(dark), qv = armVal(quito);
    if (arms.includes(dark)) heroGlow(svg, x(dv.leak), y(dv.f1), "dark", 34 * t);
    if (arms.includes(quito) && arms.includes(dark) && t > 0.6) {
      const x1 = x(qv.leak) - 14, y1 = y(qv.f1), x2 = x(dv.leak) + 16, y2 = y(dv.f1), mx = (x1 + x2) / 2, my = Math.min(y1, y2) - 56;
      S("path", { d: `M${x1},${y1 - 8}Q${mx},${my} ${x2},${y2 - 8}`, fill: "none", class: "s-ink", "stroke-width": 1.4, "stroke-dasharray": "1 0", "marker-end": "url(#arrowInk)", style: "opacity:.75" }, svg);
      pill(svg, mx, Math.max(m.t + 2, (Math.min(y1, y2) + my) / 2 - 6), `leak ${pct(qv.leak)} → 0.0%`, "ink");
    }
    const pts = [], g = S("g", { style: `opacity:${t}` }, svg);
    [...arms].sort((a, b) => (a.fam === "dark") - (b.fam === "dark")).forEach((a) => {
      const v = armVal(a), cx = x(v.leak), cy = y(v.f1), gg = S("g", { class: "dimmable" }, g);
      if (a.id === state.sel) S("circle", { cx, cy, r: 15, fill: "none", class: "s-ink", "stroke-width": 1.4, "stroke-dasharray": "2 3" }, gg);
      const mk = marker(gg, a.fam, cx, cy, a.id === "DARK" || a.id === "Quito-X");
      if (a.fam === "dark" || a.fam === "pub" || a.fam === "full") mk.classList.add("lift");
      pts.push({ a, cx, cy, gg });
    });
    const lab = (id, dx, dy, anchor, kind, txt) => { const p = pts.find((q) => q.a.id === id); if (p) { if (kind) pill(svg, p.cx + dx, p.cy + dy, txt, kind, anchor); else T(svg, p.cx + dx, p.cy + dy + 4, txt, "lbl halo", { "text-anchor": anchor, style: "font-weight:650" }); } };
    if (t > 0.9) {
      lab("DARK", 18, 20, "start", "dark", "DARK · ours");
      lab("Quito-X", -18, -16, "end", "leak", "Quito-X");
      lab("full", -16, 0, "end", null, "Send everything");
      lab("mask_llmlingua2", 16, 0, "start", null, "Masking");
    }
    const xh = S("g", { class: "xh", visibility: "hidden" }, svg);
    const hx = S("line", {}, xh), hy = S("line", {}, xh);
    const px1 = S("g", {}, xh), py1 = S("g", {}, xh);
    const ov = S("rect", { x: m.l, y: m.t - 10, width: w - m.l - m.r, height: y0 - m.t + 14, class: "hit ov" }, svg);
    const near = (ev) => {
      const b = svg.getBoundingClientRect(), px = ((ev.clientX - b.left) / b.width) * w, py = ((ev.clientY - b.top) / b.height) * h;
      let best = null, bd = 30;
      pts.forEach((p) => { const d = Math.hypot(p.cx - px, p.cy - py); if (d < bd) { bd = d; best = p; } });
      return best;
    };
    const clear = () => { xh.setAttribute("visibility", "hidden"); svg.classList.remove("focus"); pts.forEach((q) => q.gg.classList.remove("on")); hideTip(); };
    ov.addEventListener("pointermove", (ev) => {
      const p = near(ev);
      if (!p) return clear();
      const v = armVal(p.a);
      Object.entries({ x1: m.l, x2: p.cx - 10, y1: p.cy, y2: p.cy }).forEach(([k, val]) => hx.setAttribute(k, val));
      Object.entries({ x1: p.cx, x2: p.cx, y1: p.cy + 10, y2: y0 }).forEach(([k, val]) => hy.setAttribute(k, val));
      px1.innerHTML = ""; py1.innerHTML = "";
      pill(py1, m.l - 4, p.cy, v.f1.toFixed(3), "ink", "end");
      pill(px1, p.cx, y0 + 16, pct(v.leak), "ink");
      xh.setAttribute("visibility", "visible");
      svg.classList.add("focus"); pts.forEach((q) => q.gg.classList.toggle("on", q === p));
      showTip(ev, armTip(p.a));
    });
    ov.addEventListener("pointerleave", clear);
    ov.addEventListener("click", (ev) => { const p = near(ev); if (p) { state.sel = p.a.id; draw("frontier"); renderHeat(); renderDetail(); } });
    const fams = [...new Set(arms.map((a) => a.fam))].filter((f) => FAM[f].legend);
    $("#frontierLegend").innerHTML = legendHTML(fams.map((f) => [f, f === "full" ? "Send everything" : FAM[f].label]));
  },
  table: () => tbl(["Method", "F1", "Leak"], visibleArms().map((a) => [a.id === "full" ? "Send everything" : a.name, armVal(a).f1.toFixed(4), pct(armVal(a).leak)]), (r) => r[0] === "DARK (ours)"),
};
const DUEL = {
  all: { d: 0.0107, lo: -0.0091, hi: 0.0304, n: "2,728", msg: "Within the noise" },
  multi: { d: -0.131, lo: -0.159, hi: -0.105, n: "1,500", msg: "Quito-X ahead — it sends the account in the clear" },
  needle: { d: 0.184, lo: 0.156, hi: 0.212, n: "1,228", msg: "DARK ahead" },
};
function renderDuel() {
  const q = state.qt, D = armById.DARK, Q = armById["Quito-X"];
  const dv = q === "all" ? [D.f1, D.leak] : D.split[q], qv = q === "all" ? [Q.f1, Q.leak] : Q.split[q], d = DUEL[q], nd = q === "all" ? 4 : 3;
  const row = (n, v, max, col, txt, cls) => `<div class="r"><span class="${cls}">${n}</span><span class="tr"><i style="width:${(v / max) * 100}%;background:${col}"></i></span><span class="v">${txt}</span></div>`;
  $("#duel").innerHTML = `<div class="duel">
    <div><div class="m">Answer quality (F1)</div>${row("DARK", dv[0], 0.8, "var(--dark)", dv[0].toFixed(3), "blue")}${row("Quito-X", qv[0], 0.8, "var(--g1)", qv[0].toFixed(3), "")}</div>
    <div><div class="m">Cases that leak</div>${row("DARK", Math.max(dv[1], 0.4), 100, "var(--leak)", pct(dv[1]), "blue")}${row("Quito-X", qv[1], 100, "var(--leak)", pct(qv[1]), "")}</div>
    <div class="d"><span class="muted">F1 gap, DARK − Quito-X · n = ${d.n}</span><b class="num">${sg(d.d, nd)}</b><span class="muted num" style="font-size:12.5px">95% CI ${ciTxt(d.lo, d.hi, nd)}</span><div style="font-weight:700;margin-top:4px" class="${d.d < 0 ? "vm" : "blue"}">${d.msg}</div></div></div>`;
}

/* ================================================================== 12 · per source */
function renderDetail() {
  const a = armById[state.sel], other = a.id === "DARK" ? armById.full : a, dk = armById.DARK;
  $("#detail").innerHTML = `<div class="det-h"><span class="nm">${esc(a.id === "full" ? "Send everything" : a.name)}</span><span class="fam-chip ${a.fam}">${FAM[a.fam].label.replace("… ", "")}</span></div>
    <div class="stats" style="margin-top:8px"><div class="stat"><div class="k">F1</div><div class="v">${a.f1.toFixed(3)}</div><div class="s">DARK 0.494</div></div>
    <div class="stat"><div class="k">Leak</div><div class="v ${a.leak > 1 ? "vm" : "blue"}">${pct(a.leak)}</div><div class="s">DARK 0.0%</div></div>
    <div class="stat"><div class="k">DARK higher on</div><div class="v">${a.id === "DARK" ? "—" : a.ps.filter((v, i) => dk.ps[i] > v).length + " / 6"}</div><div class="s">sources</div></div></div>`;
  $("#detailLegend").innerHTML = legendHTML([["dark", "DARK"], [other.fam, other.id === "full" ? "Send everything" : other.name]]);
  draw("persource");
}
CHARTS.persource = {
  draw(el) {
    const a = armById[state.sel], dark = armById.DARK, other = a.id === "DARK" ? armById.full : a;
    const { svg, w, h } = frame(el);
    const m = { l: 124, r: 16, t: 4, b: 30 };
    const x = lin(0, 0.9, m.l, w - m.r), rh = (h - m.t - m.b) / SOURCES.length;
    gridX(svg, x, [0, 0.3, 0.6, 0.9], m.t, h - m.b, (v) => v.toFixed(1), h - m.b + 16);
    SOURCES.forEach((s, i) => {
      const cy = m.t + rh * i + rh / 2, d0 = dark.ps[i], d1 = other.ps[i];
      T(svg, 0, cy + 4, s, "lbl", { style: "font-family:var(--mono);font-size:12px" });
      S("line", { x1: x(d0), x2: x(d1), y1: cy, y2: cy, class: d0 >= d1 ? "s-dark cap" : "s-g1 cap", "stroke-width": 8 }, svg);
      marker(svg, other.fam, x(d1), cy, false);
      marker(svg, "dark", x(d0), cy, false).classList.add("lift");
      bindTip(S("rect", { x: -6, y: m.t + rh * i + 1, width: w + 12, height: rh - 2, rx: 7, class: "hit" }, svg),
        `<div class="h">${s}</div>` + trow("DARK", d0.toFixed(4)) + trow(esc(other.id === "full" ? "Send everything" : other.name), d1.toFixed(4)), s);
    });
  },
};
const RAMP = {
  light: ["#f1f5fc", "#cde2fb", "#9ec5f4", "#6da7ec", "#3987e5", "#256abf", "#184f95", "#0d366b"],
  dark: ["#1e232b", "#1b2f4d", "#184f95", "#1c5cab", "#2a78d6", "#5598e7", "#86b6ef", "#cde2fb"],
};
const hex2rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const isDark = () => document.documentElement.dataset.theme === "dark";
function rampColor(t) {
  const st = RAMP[isDark() ? "dark" : "light"];
  t = clamp(t, 0, 1) * (st.length - 1);
  const i = Math.min(Math.floor(t), st.length - 2), f = t - i;
  const a = hex2rgb(st[i]), b = hex2rgb(st[i + 1]);
  const c = a.map((v, k) => Math.round(v + (b[k] - v) * f));
  const L = (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;
  return { bg: `rgb(${c.join(",")})`, fg: L > 0.55 ? "#14171c" : "#ffffff" };
}
function renderHeat() {
  const arms = ARMS.filter((a) => !a.hidden && a.fam !== "pubnative" && a.fam !== "masknative");
  const cols = [...SOURCES, "overall"], val = (a, j) => (j < 6 ? a.ps[j] : a.f1);
  const { col, dir } = state.heatSort;
  const rows = [...arms].sort((p, q) => dir * (val(p, col) - val(q, col)));
  $("#heat").innerHTML = `<table class="heat"><thead><tr><th>Method</th>${cols.map((c, j) =>
    `<th data-j="${j}" class="${j === col ? "sorted" : ""}">${c.replace("smartbench_tdcs", "smartbench").replace("_raw", " raw").replace("_", " ")}${j === col ? (dir < 0 ? " ▾" : " ▴") : ""}</th>`).join("")}</tr></thead><tbody>${rows.map((a) =>
    `<tr data-id="${esc(a.id)}" class="${a.id === state.sel ? "sel" : ""} ${a.id === "DARK" ? "ours" : ""}"><td class="nm">${esc(a.id === "full" ? "Send everything" : a.name)}</td>${cols.map((c, j) => {
      const v = val(a, j), rc = rampColor(v / 0.9);
      return `<td style="background:${rc.bg};color:${rc.fg}">${v.toFixed(2)}</td>`;
    }).join("")}</tr>`).join("")}</tbody></table>`;
  $$("#heat th[data-j]").forEach((th) => th.addEventListener("click", () => { const j = +th.dataset.j; state.heatSort = { col: j, dir: state.heatSort.col === j ? -state.heatSort.dir : -1 }; renderHeat(); }));
  $$("#heat tbody tr").forEach((tr) => tr.addEventListener("click", () => { state.sel = tr.dataset.id; renderHeat(); renderDetail(); }));
  $("#rampBar").style.background = `linear-gradient(90deg, ${RAMP[isDark() ? "dark" : "light"].join(",")})`;
}

/* ================================================================== 13 · cost */
const WF = [
  { reader: "Qwen2.5-7B", full: 0.6081, steps: [["Hide the account", -0.0931, -0.1085, -0.0780], ["Halve the length", -0.0213, -0.0394, -0.0031]], dark: 0.4937, tot: [-0.1144, -0.1319, -0.0971] },
  { reader: "Granite-3.1-8B", full: 0.5764, steps: [["Hide + halve", -0.1118, -0.1298, -0.0941]], dark: 0.4647, tot: [-0.1118, -0.1298, -0.0941] },
];
CHARTS.waterfall = {
  grow: true,
  draw(el, t = 1) {
    const d = WF[state.reader];
    const { svg, w, h } = frame(el);
    const m = { l: 46, r: 92, t: 28, b: 40 };
    const y = lin(0, 0.7, h - m.b, m.t);
    gridY(svg, y, [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7], m.l, w - m.r, (v) => v.toFixed(1));
    S("line", { x1: m.l, x2: w - m.r, y1: y(0), y2: y(0), class: "baseline" }, svg);
    const cats = ["Send everything", ...d.steps.map((s) => s[0]), "DARK"], n = cats.length, bw = (w - m.l - m.r) / n;
    let level = d.full, dbx = 0, dww = 0;
    cats.forEach((c, i) => {
      const bx = m.l + bw * i + bw * 0.2, ww = bw * 0.54;
      T(svg, bx + ww / 2, h - m.b + 22, c, "lbl", { "text-anchor": "middle", style: `font-weight:${i === n - 1 ? 750 : 600}` });
      if (i === 0 || i === n - 1) {
        const val = i === 0 ? d.full : d.dark, v = val * t;
        S("path", { d: barPath(bx, y(v), ww, y(0) - y(v), 10), class: (i === 0 ? "f-ink" : "f-dark") + " lift" }, svg);
        if (t > 0.9) pill(svg, bx + ww / 2, y(v) - 18, val.toFixed(4), i === 0 ? "ink" : "dark");
        if (i === n - 1) { dbx = bx; dww = ww; }
      } else {
        const [, dv, lo, hi] = d.steps[i - 1], top = level, bot = level + dv * t;
        S("rect", { x: bx, y: y(top), width: ww, height: Math.max(0, y(bot) - y(top)), rx: 6, class: "hatch-leak" }, svg);
        if (t > 0.9) {
          const ex = bx + ww + 12;
          S("line", { x1: ex, x2: ex, y1: y(top + lo), y2: y(top + hi), class: "s-leak cap", "stroke-width": 9 }, svg);
          S("line", { x1: ex, x2: ex, y1: y(top + lo), y2: y(top + hi), class: "s-leak", "stroke-width": 1.6, "stroke-linecap": "round" }, svg);
          pill(svg, bx + ww / 2, y(top + lo) + 26, sg(dv), "leak");
          T(svg, bx + ww / 2, y(top + lo) + 50, ciTxt(lo, hi), "lbl-s", { "text-anchor": "middle" });
        }
        level += dv;
      }
      if (i < n - 1 && t > 0.9) {
        const lv = i === 0 ? d.full : level;
        S("line", { x1: bx + ww, x2: bx + bw + bw * 0.2, y1: y(lv), y2: y(lv), class: "s-g1", "stroke-dasharray": "2 3", "stroke-width": 1.2 }, svg);
      }
    });
    if (t > 0.95) {
      const bx = dbx + dww + 18, ya = y(d.full), yb = y(d.dark);
      S("path", { d: `M${bx - 6},${ya}H${bx}V${yb}H${bx - 6}`, fill: "none", class: "s-ink", "stroke-width": 1.3, style: "opacity:.7" }, svg);
      S("line", { x1: dbx + dww, x2: bx - 6, y1: ya, y2: ya, class: "s-g1", "stroke-dasharray": "2 3", "stroke-width": 1.2 }, svg);
      pill(svg, bx + 10, (ya + yb) / 2, sg(d.tot[0], 3), "ink", "start");
      T(svg, bx + 10, (ya + yb) / 2 + 24, "total cost", "lbl-s", { style: "font-weight:650" });
    }
    if (state.reader === 1) T(svg, w - m.r, m.t - 14, "hiding vs halving was split on Qwen only", "lbl-s", { "text-anchor": "end" });
  },
  table: () => tbl(["Reader", "Send everything", "Step", "ΔF1", "95% CI", "DARK"], WF.flatMap((d) => d.steps.map((s) => [d.reader, d.full.toFixed(4), s[0], sg(s[1]), ciTxt(s[2], s[3]), d.dark.toFixed(4)]))),
};
CHARTS.reader = {
  draw(el) {
    const rows = COST.readers.map((r, i) => ({ k: r.reader.replace("-Instruct", ""), v: r.v, lo: r.lo, hi: r.hi, cls: state.reader === i ? "f-dark" : "f-g1" }));
    rows.push({ k: "Difference", v: COST.diff.v, lo: COST.diff.lo, hi: COST.diff.hi, cls: "f-g1", hollow: true });
    forest(el, rows, { dom: [-0.16, 0.06], ticks: [-0.15, -0.1, -0.05, 0, 0.05], labelW: 118, valCol: 64, style: "dot", tickNd: 2 });
  },
};
function renderCost() {
  const d = WF[state.reader];
  $$("#readerSeg button").forEach((b) => b.setAttribute("aria-pressed", +b.dataset.r === state.reader));
  $("#costBig").textContent = sg(d.tot[0]);
  $("#costCi").textContent = "95% CI " + ciTxt(d.tot[1], d.tot[2]);
  draw("waterfall", true); draw("reader");
}

/* ================================================================== 14 · extraction */
function initWaffles() {
  ["#wafA", "#wafB"].forEach((s) => { $(s).innerHTML = Array.from({ length: 100 }, () => "<i></i>").join(""); });
  $("#wafAn").textContent = "?"; $("#wafBn").textContent = "?";
}
function runAttack() {
  clearInterval(timers.atk);
  initWaffles();
  const A = [...$("#wafA").children], B = [...$("#wafB").children];
  const order = Array.from({ length: 100 }, (_, i) => i).sort(() => Math.random() - 0.5).slice(0, 36);
  let k = 0;
  const tick = () => {
    k++;
    const p = Math.min(1, k / 40);
    order.slice(0, Math.round(36 * p)).forEach((i) => A[i].classList.add("on"));
    B.slice(0, Math.round(100 * p)).forEach((c) => c.classList.add("blue"));
    $("#wafAn").textContent = pct(36.4 * p);
    $("#wafBn").textContent = "0.0%";
    if (k >= 40) clearInterval(timers.atk);
  };
  if (REDUCE) { k = 39; tick(); } else timers.atk = setInterval(tick, 40);
}

/* ================================================================== 15 · budget */
const BUD_STYLE = { DARK: ["s-dark", "f-dark", "circle", 3, "var(--dark)"], quad4_del: ["s-g1", "f-g1", "circle", 2, "var(--g1)"], BCL: ["s-g2", "f-g2", "square", 2, "var(--g2)"], ABL: ["s-g2", "f-g2", "tri", 2, "var(--g2)"] };
function budMarker(g, kind, cx, cy, f) {
  if (kind === "circle") return S("circle", { cx, cy, r: 5, class: f + " s-card", "stroke-width": 1.5 }, g);
  if (kind === "square") return S("rect", { x: cx - 5, y: cy - 5, width: 10, height: 10, rx: 1.5, class: f + " s-card", "stroke-width": 1.5 }, g);
  return S("path", { d: `M${cx},${cy - 6}l6,10.5h-12z`, class: f + " s-card", "stroke-width": 1.2 }, g);
}
CHARTS.budget = {
  grow: true, dur: 900,
  draw(el, t = 1) {
    const { svg, w, h } = frame(el);
    const m = { l: 46, r: 160, t: 34, b: 44 };
    const x = lin(0.05, 0.8, m.l, w - m.r), y = lin(0, 0.8, h - m.b, m.t), bi = state.budget;
    const sx = x(BUDGET.ratios[bi]);
    S("rect", { x: sx - 18, y: m.t, width: 36, height: h - m.t - m.b, rx: 10, style: "fill:var(--dark-soft)" }, svg);
    gridY(svg, y, [0, 0.2, 0.4, 0.6, 0.8], m.l, w - m.r, (v) => v.toFixed(1));
    BUDGET.ratios.forEach((r, i) => { if (i !== bi) T(svg, x(r), h - m.b + 17, Math.round(r * 100) + "%", "tick", { "text-anchor": "middle" }); });
    pill(svg, sx, h - m.b + 13, Math.round(BUDGET.ratios[bi] * 100) + "%", "dark");
    T(svg, (m.l + w - m.r) / 2, h - 2, "Share of the log kept →", "axlbl", { "text-anchor": "middle" });
    S("line", { x1: m.l, x2: w - m.r, y1: y(0), y2: y(0), class: "baseline" }, svg);
    S("line", { x1: m.l, x2: w - m.r, y1: y(BUDGET.full.f1), y2: y(BUDGET.full.f1), class: "s-ink", "stroke-dasharray": "6 5", "stroke-width": 1.2, style: "opacity:.6" }, svg);
    T(svg, w - m.r + 10, y(BUDGET.full.f1) + 4, "Send everything · 0.719", "lbl-s", { style: "font-weight:650" });
    const clipId = "bclip";
    const cp = S("clipPath", { id: clipId }, S("defs", {}, svg));
    S("rect", { x: 0, y: 0, width: m.l + (w - m.r - m.l) * t + 10, height: h }, cp);
    const g = S("g", { "clip-path": `url(#${clipId})` }, svg), ends = [];
    const dk = BUDGET.series.find((s) => s.id === "DARK"), dP = dk.v.map((v, i) => [x(BUDGET.ratios[i]), y(v)]);
    S("path", { d: smooth(dP) + `L${dP[dP.length - 1][0]},${y(0)}L${dP[0][0]},${y(0)}Z`, class: "area-dark" }, g);
    [...BUDGET.series].reverse().forEach((s) => {
      const [sc, fc, mk, sw] = BUD_STYLE[s.id], P = s.v.map((v, i) => [x(BUDGET.ratios[i]), y(v)]), ours = s.id === "DARK";
      if (ours) S("path", { d: smooth(P), class: sc + " glow", "stroke-width": 12 }, g);
      S("path", { d: smooth(P), fill: "none", class: sc, "stroke-width": ours ? 3.5 : sw, "stroke-linecap": "round", style: ours ? "" : "opacity:.85" }, g);
      s.v.forEach((v, i) => { const e = budMarker(g, mk, P[i][0], P[i][1], fc); if (ours) e.classList.add("lift"); });
      ends.push({ s, y: y(s.v[4]) });
    });
    const sv = BUDGET.series.map((s) => [s, y(s.v[bi])]).sort((a, b) => a[1] - b[1]);
    if (t > 0.95) {
      const ds = sv.find((q) => q[0].id === "DARK");
      S("circle", { cx: sx, cy: ds[1], r: 9, fill: "none", class: "s-dark", "stroke-width": 2 }, svg);
      pill(svg, sx, ds[1] - 22, dk.v[bi].toFixed(3), "dark");
      ends.sort((a, b) => a.y - b.y);
      for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 17) ends[i].y = ends[i - 1].y + 17;
      ends.forEach((e) => {
        const ours = e.s.id === "DARK", [, , , , col] = BUD_STYLE[e.s.id];
        S("circle", { cx: x(0.75) + 16, cy: e.y, r: 3.5, style: `fill:${col}` }, svg);
        T(svg, x(0.75) + 25, e.y + 4, e.s.name, ours ? "lbl-b t-dark" : "lbl-s", { style: ours ? "" : "font-weight:600" });
      });
    }
    const ov = S("rect", { x: m.l, y: m.t, width: w - m.l - m.r, height: h - m.t - m.b, class: "hit ov", style: "cursor:pointer" }, svg);
    ov.addEventListener("click", (ev) => {
      const b = svg.getBoundingClientRect(), px = ((ev.clientX - b.left) / b.width) * w;
      let k = 0; BUDGET.ratios.forEach((r, i) => { if (Math.abs(x(r) - px) < Math.abs(x(BUDGET.ratios[k]) - px)) k = i; });
      state.budget = k; $("#budP").value = k; renderBudget();
    });
    $("#budgetLegend").innerHTML = BUDGET.series.map((s) => {
      const [, fc, mk] = BUD_STYLE[s.id], sv = document.createElementNS(NS, "svg"); sv.setAttribute("viewBox", "-7 -7 14 14"); budMarker(sv, mk, 0, 0, fc);
      return `<span>${sv.outerHTML}${s.name}</span>`;
    }).join("");
  },
  table: () => tbl(["Method", ...BUDGET.ratios.map((r) => Math.round(r * 100) + "%")], BUDGET.series.map((s) => [s.name, ...s.v.map((v) => v.toFixed(4))]).concat([["tokens kept", ...BUDGET.tokens.map((t) => t.toLocaleString())]]), (r) => r[0] === "DARK"),
};
function renderBudget() {
  const i = state.budget;
  $("#budBig").textContent = Math.round(BUDGET.ratios[i] * 100) + "%";
  $("#budTok").textContent = BUDGET.tokens[i].toLocaleString() + " of 7,964 tokens";
  $("#budBars").innerHTML = BUDGET.series.map((s) => `<div class="r"><span class="${s.id === "DARK" ? "blue" : ""}" style="font-weight:650">${s.name}</span><span class="tr"><i style="width:${(s.v[i] / 0.75) * 100}%;background:${BUD_STYLE[s.id][4]}"></i></span><span class="v">${s.v[i].toFixed(3)}</span></div>`).join("");
  draw("budget");
}

/* ================================================================== 16 · when */
const SPLIT_ARMS = ["full", "Quito-X", "CPC", "LongLLMLingua", "Provence", "LexComp_preprint", "LLMLingua-2", "quad4_del", "mask_llmlingua2", "alias_budget", "budget_cluster"];
CHARTS.split = {
  grow: true,
  draw(el, t = 1) {
    const { svg, w, h } = frame(el);
    const lw = 220, gap = 40, top = 40, bot = 44;
    const pw = (w - lw - gap) / 2, rh = (h - top - bot) / SPLIT_ARMS.length;
    SPLIT_ARMS.forEach((id, i) => {
      const a = armById[id], cy = top + rh * i + rh / 2;
      if (i) S("line", { x1: 0, x2: w, y1: top + rh * i, y2: top + rh * i, class: "s-g3", "stroke-width": 0.8, "stroke-opacity": 0.6 }, svg);
      T(svg, 0, cy + 5, a.id === "full" ? "Send everything" : a.name.replace("Ablation · ", "Ablation: "), "lbl", { style: a.fam === "pub" ? "font-weight:650" : "" });
    });
    [["dm", "multi", "Question names an account · 1,500"], ["dn", "needle", "Question names a record ID · 1,228"]].forEach(([key, qt, title], p) => {
      const x0 = lw + p * (pw + gap), x = lin(-0.3, 0.55, x0, x0 + pw);
      S("rect", { x: x(0), y: top - 8, width: x0 + pw - x(0), height: h - bot - top + 8, rx: 8, style: "fill:var(--dark-soft);opacity:.55" }, svg);
      T(svg, x0 + pw / 2, 16, title, "lbl-b", { "text-anchor": "middle", style: "font-size:14.5px" });
      gridX(svg, x, [-0.2, 0, 0.2, 0.4], top - 6, h - bot, (v) => fmtTick(v, 1), h - bot + 16);
      S("line", { x1: x(0), x2: x(0), y1: top - 8, y2: h - bot, class: "baseline" }, svg);
      T(svg, x(0) - 8, h - 6, "← method ahead", "lbl-s", { "text-anchor": "end", style: "font-weight:650" });
      T(svg, x(0) + 8, h - 6, "DARK ahead →", "lbl-s t-dark", { style: "font-weight:750" });
      SPLIT_ARMS.forEach((id, i) => {
        const a = armById[id], d = a.split[key], cy = top + rh * i + rh / 2, sig = d[1] > 0 || d[2] < 0;
        const cls = a.fam === "full" ? "ink" : a.fam === "pub" ? "leak" : "g1";
        S("line", { x1: x(d[1] * t), x2: x(d[2] * t), y1: cy, y2: cy, class: "s-" + cls + " cap", "stroke-width": 10 }, svg);
        S("line", { x1: x(d[1] * t), x2: x(d[2] * t), y1: cy, y2: cy, class: "s-" + cls, "stroke-width": 1.6, "stroke-linecap": "round" }, svg);
        S("circle", { cx: x(d[0] * t), cy, r: 6.5, class: (sig ? "f-" + cls + " s-card lift" : "f-card s-" + cls), "stroke-width": 2 }, svg);
        bindTip(S("rect", { x: x0 - 4, y: top + rh * i + 1, width: pw + 8, height: rh - 2, rx: 7, class: "hit" }, svg),
          `<div class="h">${esc(a.id === "full" ? "Send everything" : a.name)}</div>` + trow("DARK − method", sg(d[0], 3)) + trow("95% CI", `[${sg(d[1], 3)}, ${sg(d[2], 3)}]`) +
          trow("Method F1", a.split[qt][0].toFixed(3)) + trow("Method leak", pct(a.split[qt][1])), a.name);
      });
    });
  },
  table: () => tbl(["Method", "Account Q: DARK − it", "Record-ID Q: DARK − it"], SPLIT_ARMS.map((id) => { const a = armById[id]; return [a.id === "full" ? "Send everything" : a.name, `${sg(a.split.dm[0], 3)} [${sg(a.split.dm[1], 3)}, ${sg(a.split.dm[2], 3)}]`, `${sg(a.split.dn[0], 3)} [${sg(a.split.dn[1], 3)}, ${sg(a.split.dn[2], 3)}]`]; })),
};
CHARTS.rename = {
  grow: true,
  draw(el, t = 1) {
    forest(el, RENAME.map((d) => ({ k: d.k, sub: `n = ${d.n.toLocaleString()}`, v: d.v, lo: d.lo, hi: d.hi, cls: d.grp === "none" ? "f-g1" : "f-dark", hollow: d.ns, ns: d.ns, bold: d.grp === "all" })),
      { dom: [-0.05, 0.9], ticks: [0, 0.25, 0.5, 0.75], labelW: 270, valCol: 130, style: "dot", tickNd: 2, xLabel: "F1 gain from renaming instead of deleting" }, t);
  },
  table: () => tbl(["Slice", "n", "ΔF1", "95% CI"], RENAME.map((d) => [d.k, d.n.toLocaleString(), sg(d.v) + (d.ns ? " (n.s.)" : ""), ciTxt(d.lo, d.hi)])),
};
function renderWhen() {
  const card = $("#whenCard"), w = state.when;
  $$("#whenSeg button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.w === w));
  $('#whenCard .chart[data-chart="split"]').hidden = w !== "split";
  $('#whenCard .chart[data-chart="rename"]').hidden = w !== "rename";
  card.dataset.table = w;
  if (card.classList.contains("show-table")) $(".tbl-view", card).innerHTML = CHARTS[w].table();
  $("#whenLegend").innerHTML = w === "split"
    ? legendHTML([["full", "Send everything"], ["pub", "Published compressor"], ["mask", "Masking / ablation"]]) + '<span class="muted">filled = clear gap · hollow = within the noise</span>'
    : '<span><i class="sw" style="background:var(--dark)"></i>question names the hidden account</span><span><i class="sw" style="background:var(--g1)"></i>question names nothing secret</span>';
  draw(w, true);
}

/* ================================================================== 17 · design (factorial) */
CHARTS.factorial = {
  grow: true,
  draw(el, t = 1) {
    const { svg, w, h } = frame(el);
    const F = FACTORIAL, m = { l: 50, r: 150, t: 20, b: 56 };
    const x = (i) => m.l + 170 + i * (w - m.l - m.r - 300), y = lin(0.2, 0.55, h - m.b, m.t);
    gridY(svg, y, [0.2, 0.3, 0.4, 0.5], m.l, w - m.r, (v) => v.toFixed(1));
    [0, 1].forEach((i) => S("line", { x1: x(i), x2: x(i), y1: m.t, y2: h - m.b, class: "s-g3", "stroke-width": 1, "stroke-dasharray": "2 4" }, svg));
    ["Keep a small window\n(account ± 2 lines)", "Keep the whole record"].forEach((s, i) => T(svg, x(i), h - m.b + 22, s, "lbl", { "text-anchor": "middle", style: "font-weight:650" }));
    T(svg, 12, (m.t + h - m.b) / 2, "F1 →", "axlbl", { transform: `rotate(-90 12 ${(m.t + h - m.b) / 2})`, "text-anchor": "middle" });
    if (t > 0.95) {
      const P = [x(0), y(F.alias[0]), x(1), y(F.alias[1]), x(1), y(F.del[1]), x(0), y(F.del[0])];
      S("path", { d: `M${P[0]},${P[1]}L${P[2]},${P[3]}L${P[4]},${P[5]}L${P[6]},${P[7]}Z`, style: "fill:var(--dark-soft);opacity:.7" }, svg);
    }
    [["Rename", F.alias, "s-dark", "f-dark", "dark"], ["Delete", F.del, "s-g1", "f-g1", "soft"]].forEach(([nm, v, sc, fc, pk]) => {
      const v1 = v[0] + (v[1] - v[0]) * t, x1 = x(0) + (x(1) - x(0)) * t;
      if (pk === "dark") S("line", { x1: x(0), x2: x1, y1: y(v[0]), y2: y(v1), class: sc + " glow", "stroke-width": 14 }, svg);
      S("line", { x1: x(0), x2: x1, y1: y(v[0]), y2: y(v1), class: sc, "stroke-width": 4, "stroke-linecap": "round" }, svg);
      S("circle", { cx: x(0), cy: y(v[0]), r: 9, class: fc + " s-card lift", "stroke-width": 2.5 }, svg);
      pill(svg, x(0) - 18, y(v[0]), v[0].toFixed(3), pk, "end");
      if (t > 0.95) {
        S("circle", { cx: x(1), cy: y(v[1]), r: 9, class: fc + " s-card lift", "stroke-width": 2.5 }, svg);
        pill(svg, x(1) + 18, y(v[1]), v[1].toFixed(3), pk, "start");
        T(svg, x(1) + 80, y(v[1]) + 5, nm, "lbl-b " + (pk === "dark" ? "t-dark" : ""), { style: "font-size:15px" });
      }
    });
    if (t > 0.95) {
      [[0, "+0.157"], [1, "+0.179"]].forEach(([i, s]) => {
        const xx = i === 0 ? x(0) - 96 : x(1) + 168, ya = y(F.alias[i]), yb = y(F.del[i]), d = i === 0 ? 6 : -6;
        S("path", { d: `M${xx + d},${ya}H${xx}V${yb}H${xx + d}`, fill: "none", class: "s-dark", "stroke-width": 1.6 }, svg);
        T(svg, xx - d * 1.4, (ya + yb) / 2 - 4, "rename", "lbl-s t-dark", { "text-anchor": i === 0 ? "end" : "start", style: "font-weight:650" });
        T(svg, xx - d * 1.4, (ya + yb) / 2 + 13, s, "lbl-b t-dark", { "text-anchor": i === 0 ? "end" : "start", style: "font-size:16px" });
      });
    }
  },
  table: () => tbl(["Region", "Rename", "Delete", "Rename − delete"], FACTORIAL.rows.map((r, i) => [r, FACTORIAL.alias[i].toFixed(4), FACTORIAL.del[i].toFixed(4), `${sg(FACTORIAL.aliasEffect[i][0])} ${ciTxt(FACTORIAL.aliasEffect[i][1], FACTORIAL.aliasEffect[i][2])}`])
    .concat([["Record − window", sg(FACTORIAL.blockEffect.alias[0]), sg(FACTORIAL.blockEffect.del[0]), `interaction ${sg(FACTORIAL.interaction[0])} ${ciTxt(FACTORIAL.interaction[1], FACTORIAL.interaction[2])}`]])),
};

/* ================================================================== 18 · recall */
const RECALL_K = (() => {
  let best = 1, be = Infinity;
  for (let k = 1; k <= 20; k += 0.01) {
    const e = RECALL.points.reduce((s, p) => s + (100 * (1 - Math.pow(1 - p.miss / 100, k)) - p.leak) ** 2, 0);
    if (e < be) { be = e; best = k; }
  }
  return best;
})();
const recallFit = (p) => 100 * (1 - Math.pow(1 - p / 100, RECALL_K));
const recallAt = (p) => { const m = RECALL.points.find((q) => q.miss === p); return m ? { v: m.leak, measured: true } : { v: recallFit(p), measured: false }; };
const oneIn = (p) => (p === 0 ? "none" : p === 1 ? "1 in 100" : p === 5 ? "1 in 20" : p === 10 ? "1 in 10" : `${p}%`);
function renderRecall() {
  const p = +$("#recallP").value, r = recallAt(p), n = Math.round(r.v);
  $("#recallOut").innerHTML = `<b>${oneIn(p)}</b> <span class="muted">${r.measured ? "· measured" : "· fitted curve"}</span>`;
  const wf = $("#waffle");
  if (!wf.children.length) wf.innerHTML = Array.from({ length: 100 }, () => "<i></i>").join("");
  [...wf.children].forEach((c, i) => c.classList.toggle("on", i < n));
  $("#recallBig").textContent = (r.measured ? "" : "≈ ") + n;
  draw("recall");
}
CHARTS.recall = {
  draw(el) {
    const { svg, w, h } = frame(el);
    const m = { l: 46, r: 20, t: 30, b: 44 };
    const x = lin(0, 10, m.l, w - m.r), y = lin(0, 70, h - m.b, m.t);
    gridY(svg, y, [0, 20, 40, 60], m.l, w - m.r, (v) => v + "%");
    gridX(svg, x, [0, 2, 4, 6, 8, 10], h - m.b, h - m.b + 4, (v) => v + "%", h - m.b + 18);
    T(svg, (m.l + w - m.r) / 2, h - 2, "Share of secrets the detector misses →", "axlbl", { "text-anchor": "middle" });
    const curve = range(0, 10, 0.1).map((p) => [x(p), y(recallFit(p))]);
    const cd = curve.map((q, i) => `${i ? "L" : "M"}${q[0]},${q[1]}`).join("");
    S("path", { d: cd + `L${x(10)},${y(0)}L${x(0)},${y(0)}Z`, class: "area-leak" }, svg);
    S("path", { d: cd, fill: "none", class: "s-leak", "stroke-width": 1.8, "stroke-dasharray": "6 5", "stroke-linecap": "round", style: "opacity:.75" }, svg);
    S("line", { x1: m.l, x2: w - m.r, y1: y(0), y2: y(0), class: "baseline" }, svg);
    T(svg, x(0.2), m.t - 14, "●  measured on 500 cases     ┅  fitted curve (illustrative)", "lbl-s", { style: "font-weight:600" });
    const p = +$("#recallP").value, r = recallAt(p);
    S("line", { x1: x(p), x2: x(p), y1: y(r.v) + 10, y2: h - m.b, class: "s-leak", "stroke-width": 1.4, "stroke-dasharray": "3 3" }, svg);
    S("line", { x1: m.l, x2: x(p) - 10, y1: y(r.v), y2: y(r.v), class: "s-leak", "stroke-width": 1.2, "stroke-dasharray": "3 3", style: "opacity:.6" }, svg);
    RECALL.points.forEach((q) => {
      if (q.leak > 0) S("circle", { cx: x(q.miss), cy: y(q.leak), r: 22, class: "halo-leak" }, svg);
      S("circle", { cx: x(q.miss), cy: y(q.leak), r: 7.5, class: "f-leak s-card lift", "stroke-width": 2.5 }, svg);
      if (q.miss !== p) T(svg, x(q.miss) + (q.miss === 10 ? -14 : 14), y(q.leak) - 10, pct(q.leak), "lbl-b t-leak halo", { "text-anchor": q.miss === 10 ? "end" : "start", style: "font-size:14px" });
    });
    if (!r.measured) S("circle", { cx: x(p), cy: y(r.v), r: 6, class: "f-card s-leak", "stroke-width": 2.5 }, svg);
    pill(svg, clamp(x(p), m.l + 40, w - m.r - 40), y(r.v) - 22, (r.measured ? "" : "≈ ") + pct(r.v, r.measured ? 1 : 0) + " leak", "leak");
    pill(svg, x(p), h - m.b + 14, p + "%", "leak");
    const ov = S("rect", { x: m.l, y: m.t, width: w - m.l - m.r, height: h - m.t - m.b, class: "hit ov", style: "cursor:ew-resize" }, svg);
    ov.addEventListener("click", (ev) => { const b = svg.getBoundingClientRect(), px = ((ev.clientX - b.left) / b.width) * w; $("#recallP").value = clamp(Math.round(((px - m.l) / (w - m.l - m.r)) * 20) / 2, 0, 10); renderRecall(); });
  },
  table: () => tbl(["Detector misses", "Cases with a leak (measured, n = 500)"], RECALL.points.map((p) => [oneIn(p.miss), pct(p.leak)])),
};

/* ================================================================== 19 · limits */
CHARTS.block = {
  grow: true,
  draw(el, t = 1) {
    const { svg, w, h } = frame(el);
    const m = { l: 46, r: 16, t: 18, b: 40 };
    const x = (i) => m.l + 90 + i * (w - m.l - m.r - 300), y = lin(0, 0.8, h - m.b, m.t);
    gridY(svg, y, [0, 0.2, 0.4, 0.6, 0.8], m.l, w - m.r, (v) => v.toFixed(1));
    S("line", { x1: m.l, x2: w - m.r, y1: y(0), y2: y(0), class: "baseline" }, svg);
    [0, 1].forEach((i) => S("line", { x1: x(i), x2: x(i), y1: m.t, y2: h - m.b, class: "s-g3", "stroke-width": 1, "stroke-dasharray": "2 4" }, svg));
    ["≤ 20 lines", "> 20 lines"].forEach((s, i) => T(svg, x(i), h - m.b + 18, s, "lbl", { "text-anchor": "middle", style: "font-weight:650" }));
    T(svg, 12, (m.t + h - m.b) / 2, "DARK F1", "axlbl", { transform: `rotate(-90 12 ${(m.t + h - m.b) / 2})`, "text-anchor": "middle" });
    [["s-dark", "f-dark", "t-dark", "Account Q"], ["s-g1", "f-g1", "", "Record-ID Q"]].forEach(([sc, fc, tc, nm], k) => {
      const d = BLOCK[k], v1 = d.small + (d.large - d.small) * t;
      const x1 = x(0) + (x(1) - x(0)) * t, pk = k === 0 ? "dark" : "soft";
      if (k === 0) S("line", { x1: x(0), x2: x1, y1: y(d.small), y2: y(v1), class: sc + " glow", "stroke-width": 14 }, svg);
      S("line", { x1: x(0), x2: x1, y1: y(d.small), y2: y(v1), class: sc, "stroke-width": 4, "stroke-linecap": "round" }, svg);
      S("circle", { cx: x(0), cy: y(d.small), r: 8, class: fc + " s-card lift", "stroke-width": 2.5 }, svg);
      pill(svg, x(0) - 18, y(d.small), d.small.toFixed(3), pk, "end");
      if (t > 0.95) {
        S("circle", { cx: x(1), cy: y(d.large), r: 8, class: fc + " s-card lift", "stroke-width": 2.5 }, svg);
        pill(svg, x(1) + 18, y(d.large), d.large.toFixed(3), pk, "start");
        T(svg, x(1) + 80, y(d.large) + 5, nm, "lbl-b " + tc);
      }
    });
  },
  table: () => tbl(["Question type", "Record ≤ 20 lines", "Record > 20 lines"], BLOCK.map((d) => [d.q, d.small.toFixed(3), d.large.toFixed(3)])),
};
function renderScope() {
  $("#scopeTiles").innerHTML = SCOPE.map((s, i) => `<div class="tile ${s.m ? "m" : "u"}" tabindex="0" data-i="${i}"><span class="ic">${s.m ? "✓" : "—"}</span><b>${esc(SCOPE_SHORT[i])}</b><span class="s">${s.m ? esc(s.m) : "not measured"}</span></div>`).join("");
  $$("#scopeTiles .tile").forEach((el) => {
    const s = SCOPE[+el.dataset.i];
    el.addEventListener("pointerenter", (e) => showTip(e, `<div class="h">${esc(s.c)}</div>${esc(s.b)}${s.m ? trow("Measured", esc(s.m)) : ""}`));
    el.addEventListener("pointermove", (e) => placeTip(e.clientX, e.clientY));
    el.addEventListener("pointerleave", hideTip);
  });
}

/* ================================================================== 20 · credits */
function renderCredits() {
  const names = { speaker: "Smart speaker", camera: "Camera", doorbell: "Video doorbell", lock: "Smart lock", thermostat: "Thermostat", lights: "Hub & lights", plug: "Smart plug", router: "Wi-Fi router", operator: "Engineer desk", cloud: "Data centre" };
  $("#credits").innerHTML = "Image credits — " + Object.entries(CREDITS).map(([k, c]) =>
    `${names[k] || k}: “${esc(c.title.replace(/^File:/, ""))}” by ${esc(c.author)}, ${esc(c.licence)} (<a href="${esc(c.page)}" target="_blank" rel="noopener">Commons</a>)`).join(" · ") +
    ". Cropped only. Brands visible in photos do not imply endorsement.";
}

/* ================================================================== navigation, notes */
const mmss = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;
function renderNav() {
  let last = null, html = "";
  SECTIONS.forEach((s, i) => {
    if (s.group !== last && s.group) html += `<div class="grp">${s.group}</div>`;
    last = s.group;
    html += `<button class="nav-item" data-i="${i}"><span class="n">${i + 1}</span><span class="t">${s.title}</span></button>`;
  });
  $("#navList").innerHTML = html;
  $$(".nav-item").forEach((b) => b.addEventListener("click", () => go(+b.dataset.i)));
}
const ON_ENTER = {
  title: countUp,
  devices: () => playDevice(state.dev),
  jobs: () => { state.job = 0; renderJobs(false); },
  fit: () => renderFit(true),
  demo: () => { state.demo = "orig"; renderDemo(); },
  fixes: () => FIX.forEach((_, i) => revealFix(i, false)),
  prior: () => renderPrior(),
  record: () => renderRecord(true),
  alias: () => renderRank(true),
  frontier: () => renderDuel(),
  persrc: () => renderDetail(),
  cost: () => renderCost(),
  extract: () => initWaffles(),
  budget: () => renderBudget(),
  when: () => renderWhen(),
  recall: () => renderRecall(),
};
let BEFORE_GO = null; // set by play.js: closes a live game before the page changes
function go(i) {
  i = clamp(i, 0, SECTIONS.length - 1);
  BEFORE_GO?.();
  state.page = i;
  const id = SECTIONS[i].id;
  $$(".page").forEach((p) => p.classList.toggle("on", p.id === id));
  $$(".nav-item").forEach((b) => { const k = +b.dataset.i; b.classList.toggle("on", k === i); b.classList.toggle("done", k < i); });
  $(".nav-item.on")?.scrollIntoView({ block: "nearest" });
  history.replaceState(null, "", "#" + id);
  $("#main").scrollTop = 0;
  $("#pgNum").textContent = `${i + 1} / ${SECTIONS.length}`;
  $("#pageBar").style.width = ((i + 1) / SECTIONS.length) * 100 + "%";
  $("#notesH").textContent = `${i + 1}. ${SECTIONS[i].title}`;
  $("#notesList").innerHTML = (NOTES[id] || []).map((n) => `<li>${esc(n)}</li>`).join("");
  hideTip();
  if (timers.rule) toggleRulePlay();
  stopDemo(); stopJobs(); fitT.forEach(clearTimeout);
  requestAnimationFrame(() => { drawPage($("#" + id), true); ON_ENTER[id]?.(); });
}
function toggleNotes() { const on = $("#notes").classList.toggle("on"); $("#btnNotes").setAttribute("aria-pressed", on); setTimeout(() => drawPage($(".page.on")), 280); }
function setTheme(t) {
  document.documentElement.dataset.theme = t;
  $("#btnTheme").setAttribute("aria-pressed", t === "dark");
  try { localStorage.setItem("dark-dash-theme", t); } catch (e) { /* storage may be blocked */ }
  renderHeat(); drawPage($(".page.on"));
}
function openClip(name) { const v = $("#vidEl"); v.src = `media/${name}.mp4`; v.poster = `media/${name}_poster.png`; $("#vid").showModal(); v.play().catch(() => {}); }
function closeClip() { $("#vidEl").pause(); $("#vid").close(); }

/* ================================================================== wiring */
function init() {
  try { const t = localStorage.getItem("dark-dash-theme"); if (t) document.documentElement.dataset.theme = t; } catch (e) { /* ignore */ }
  $("#btnTheme").setAttribute("aria-pressed", isDark());
  renderNav(); renderDevices(); renderDemo(); renderFixes(); renderPrior(); renderRule(); renderFit(false); renderMapFlow(); renderSetup(); renderHeat(); renderDetail(); renderScope(); renderCredits(); initWaffles();

  $("#startTalk").addEventListener("click", () => go(1));
  $$("#threatSeg button").forEach((b) => b.addEventListener("click", () => { state.threat = +b.dataset.t; $$("#threatSeg button").forEach((x) => x.setAttribute("aria-pressed", x === b)); draw("threat"); }));
  $$(".atk[data-go]").forEach((c) => c.addEventListener("click", () => go(SECTIONS.findIndex((s) => s.id === c.dataset.go))));
  $$("[data-goto]").forEach((c) => c.addEventListener("click", () => go(SECTIONS.findIndex((s) => s.id === c.dataset.goto))));
  $$("#jobSeg button").forEach((b) => b.addEventListener("click", () => { stopJobs(); state.job = +b.dataset.j; renderJobs(); }));
  $("#jobPlay").addEventListener("click", playJobs);
  $("#fitB").addEventListener("input", () => renderFit(false));
  $("#fitPlay").addEventListener("click", () => renderFit(true));
  $$("#demoSeg button").forEach((b) => b.addEventListener("click", () => { stopDemo(); state.demo = b.dataset.m; state.step = 5; renderDemo(); }));
  $("#demoPlay").addEventListener("click", playDemo);
  $("#revealAll").addEventListener("click", () => FIX.forEach((_, i) => setTimeout(() => revealFix(i, true), i * 350)));
  $("#hideAll").addEventListener("click", () => FIX.forEach((_, i) => revealFix(i, false)));
  $$("#matrix .cell").forEach((c) => c.addEventListener("click", () => { state.cell = c.dataset.c; renderRule(); }));
  $("#rulePlay").addEventListener("click", toggleRulePlay);
  $$("#recOpts button").forEach((b) => b.addEventListener("click", () => { state.rec = +b.dataset.r; renderRecord(true); }));
  $$("#rankSeg button").forEach((b) => b.addEventListener("click", () => { cancelAnimationFrame(rank.anim); rank.keyed = b.dataset.k === "1"; rank.trials = 0; rank.hits = 0; rankTrial(); renderRank(true); }));
  $("#rankNew").addEventListener("click", () => { cancelAnimationFrame(rank.anim); rankTrial(); renderRank(true); });
  $("#rankRun").addEventListener("click", runRank);
  $$("#buildSeg button").forEach((b) => b.addEventListener("click", () => { state.build = +b.dataset.b; $$("#buildSeg button").forEach((x) => x.setAttribute("aria-pressed", x === b)); draw("frontier", true); }));
  $$("#qtSeg button").forEach((b) => b.addEventListener("click", () => { state.qt = b.dataset.q; $$("#qtSeg button").forEach((x) => x.setAttribute("aria-pressed", x === b)); if (state.qt !== "all" && !armById[state.sel].split) state.sel = "Quito-X"; draw("frontier", true); renderDuel(); }));
  $$(".filters .chip").forEach((c) => c.addEventListener("click", () => { const f = c.dataset.f; state.show[f] = !state.show[f]; c.setAttribute("aria-pressed", state.show[f]); draw("frontier"); }));
  $$("#readerSeg button").forEach((b) => b.addEventListener("click", () => { state.reader = +b.dataset.r; renderCost(); }));
  $("#atkRun").addEventListener("click", runAttack);
  $("#budP").addEventListener("input", (e) => { state.budget = +e.target.value; renderBudget(); });
  $$("#whenSeg button").forEach((b) => b.addEventListener("click", () => { state.when = b.dataset.w; renderWhen(); }));
  $("#recallP").addEventListener("input", renderRecall);
  $$(".tbl-btn").forEach((b) => b.addEventListener("click", () => {
    const card = b.closest(".card"), on = card.classList.toggle("show-table");
    b.setAttribute("aria-pressed", on); b.textContent = on ? "Chart" : "Table";
    if (on) $(".tbl-view", card).innerHTML = CHARTS[card.dataset.table].table(); else drawPage(card);
  }));
  $$(".clip-btn").forEach((b) => b.addEventListener("click", () => openClip(b.dataset.clip)));
  // the online copy ships without the video clips: hide their buttons when the files are missing
  fetch("media/clip1_problem_poster.png", { method: "HEAD" }).then((r) => { if (!r.ok) throw 0; }).catch(() => { $$(".clip-btn").forEach((b) => (b.hidden = true)); SECTIONS.forEach((x) => delete x.clip); });
  $("#vidClose").addEventListener("click", closeClip);
  $("#vid").addEventListener("close", () => $("#vidEl").pause());
  $("#btnNotes").addEventListener("click", toggleNotes);
  $("#btnTheme").addEventListener("click", () => setTheme(isDark() ? "light" : "dark"));
  $("#btnFull").addEventListener("click", () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()));
  document.addEventListener("keydown", (e) => {
    if ((e.target instanceof Element && e.target.matches("input, textarea")) || e.ctrlKey || e.metaKey || e.altKey) return;
    if ($("#vid").open) { if (e.key === "Escape") closeClip(); return; }
    const k = e.key;
    if (k === "ArrowRight" || k === "PageDown") { e.preventDefault(); go(state.page + 1); }
    else if (k === "ArrowLeft" || k === "PageUp") { e.preventDefault(); go(state.page - 1); }
    else if (k === "Home") go(0);
    else if (k === "End") go(SECTIONS.length - 1);
    else if (k === "n" || k === "N") toggleNotes();
    else if (k === "d" || k === "D") setTheme(isDark() ? "light" : "dark");
    else if (k === "f" || k === "F") $("#btnFull").click();
    else if (k === "v" || k === "V") { const c = SECTIONS[state.page].clip; if (c) openClip(c); }
  });
  let rt = 0;
  new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(() => drawPage($(".page.on")), 120); }).observe($("#main"));
  const h = location.hash.slice(1), idx = SECTIONS.findIndex((s) => s.id === h);
  go(idx >= 0 ? idx : 0);
}
document.addEventListener("DOMContentLoaded", init); // deck.js (loaded last) sets up SECTIONS and ON_ENTER first
