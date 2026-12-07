// Build captions.srt from the display text, timed by TTS word boundaries (absolute, from timing.json).
// Cues: ≤ 2 lines, ≤ 42 chars/line, ≥ 1.2 s where the next cue allows it.
import fs from "node:fs";
const timing = JSON.parse(fs.readFileSync("src/data/timing.json", "utf8"));
const FPS = timing.fps;
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

function alignSentence(text, words, offsetF) {
  const toks = text.split(/\s+/).filter(Boolean);
  const out = [];
  let j = 0;
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i], n = norm(t);
    if (!n) { if (out.length) out[out.length - 1].text += " " + t; continue; } // dash etc. rides on previous
    if (j < words.length && norm(words[j].text) === n) {
      out.push({ text: t, start: words[j].start, end: words[j].end }); j++; continue;
    }
    // number written in digits vs. spoken words: consume until the next display token matches
    const nextN = toks.slice(i + 1).map(norm).find((x) => x);
    const s0 = j;
    while (j < words.length && norm(words[j].text) !== nextN) j++;
    const a = words[Math.min(s0, words.length - 1)], b = words[Math.max(s0, j - 1)];
    out.push({ text: t, start: a.start, end: b.end });
  }
  return out.map((o) => ({ ...o, start: (offsetF + o.start) / FPS, end: (offsetF + o.end) / FPS }));
}

function wrap2(text) {
  if (text.length <= 42) return [text];
  let best = null;
  for (let k = 1; k < text.length; k++) {
    if (text[k] !== " ") continue;
    const a = text.slice(0, k), b = text.slice(k + 1);
    if (a.length <= 42 && b.length <= 42) {
      const score = Math.abs(a.length - b.length);
      if (!best || score < best.score) best = { lines: [a, b], score };
    }
  }
  return best ? best.lines : null;
}

const cues = [];
for (const b of timing.beats) {
  for (const s of b.sentences) {
    const toks = alignSentence(s.text, s.words, b.from);
    // split into the fewest cues that each fit 2×42; among those, balance lengths and prefer punctuation breaks
    const segText = (x) => x.map((t) => t.text).join(" ");
    let best = null;
    for (let k = 1; k <= 5 && !best; k++) {
      const n = toks.length;
      const rec = (start, left, cuts) => {
        if (left === 1) {
          const all = [...cuts, n];
          let prev = 0, lens = [], punct = 0, ok = true;
          for (const c of all) {
            const seg = toks.slice(prev, c);
            if (!seg.length || wrap2(segText(seg)) === null) { ok = false; break; }
            lens.push(segText(seg).length);
            if (c < n && /[,;:—]$/.test(toks[c - 1].text)) punct++;
            prev = c;
          }
          if (!ok) return;
          const mean = lens.reduce((x, y) => x + y, 0) / lens.length;
          const score = lens.reduce((x, y) => x + (y - mean) ** 2, 0) / lens.length - 150 * punct;
          if (!best || score < best.score) best = { score, cuts: all };
          return;
        }
        for (let c = start + 1; c < n; c++) rec(c, left - 1, [...cuts, c]);
      };
      rec(0, k, []);
    }
    let prev = 0;
    for (const c of best.cuts) { cues.push(toks.slice(prev, c)); prev = c; }
  }
}
const fmt = (t) => {
  const ms = Math.round(t * 1000);
  const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000), s = Math.floor((ms % 60000) / 1000), r = ms % 1000;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")},${String(r).padStart(3, "0")}`;
};
const rows = cues.map((c, i) => {
  let start = c[0].start, end = c[c.length - 1].end + 0.25;
  const next = cues[i + 1] ? cues[i + 1][0].start - 0.05 : Infinity;
  if (end - start < 1.2) end = Math.min(start + 1.2, next);
  end = Math.min(end, next);
  return { start, end, lines: wrap2(c.map((t) => t.text).join(" ")) };
});
const srt = rows.map((r, i) => `${i + 1}\n${fmt(r.start)} --> ${fmt(r.end)}\n${r.lines.join("\n")}\n`).join("\n");
fs.mkdirSync("out", { recursive: true });
fs.writeFileSync("out/captions.srt", srt);
fs.writeFileSync("build/captions.json", JSON.stringify(rows, null, 1));
console.log(rows.length, "cues");
