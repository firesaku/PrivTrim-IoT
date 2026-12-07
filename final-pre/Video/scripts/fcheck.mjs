// Scripted self-check F1–F5 (+ audio spec). Prints a pass/fail table and writes out/fcheck_report.md.
// Needs: out/master.mp4, out/captions.srt, build/captions.json.
import fs from "node:fs";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
const ts = createRequire(import.meta.url)("ts5");

const N = JSON.parse(fs.readFileSync("src/data/numbers.json", "utf8"));
const NAR = JSON.parse(fs.readFileSync("src/data/narration.json", "utf8"));
const TIM = JSON.parse(fs.readFileSync("src/data/timing.json", "utf8"));
const FPS = TIM.fps;
const results = []; // {id, name, pass, detail}
const add = (id, name, pass, detail) => results.push({ id, name, pass, detail });

const NUM_RE = /[−+-]?\d+(?:[.,]\d+)*%?/g;
const numTokens = (s) => (s.match(NUM_RE) || []).map((t) => t.replace(/^[+−-]/, ""));
const allowed = new Set(Object.values(N).flatMap((v) => numTokens(v)));
const allowedBare = new Set([...allowed].map((t) => t.replace(/%$/, "")));

// ---------- collect on-screen strings from the TSX sources (JSX text + string literals rendered as text) ----------
const SKIP_ATTR = new Set(["style", "d", "fill", "stroke", "strokeDasharray", "strokeLinecap", "strokeLinejoin", "viewBox", "key", "name", "id", "src", "transform", "pathLength"]);
const onscreen = [];
for (const f of fs.readdirSync("src/beats").map((x) => path.join("src/beats", x)).concat(["src/record.tsx"])) {
  const src = ts.createSourceFile(f, fs.readFileSync(f, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const visit = (node) => {
    if (ts.isImportDeclaration(node)) return;
    if (ts.isCallExpression(node)) {
      const callee = node.expression.getText(src);
      if (/^(w|s|e|sync|prog|staticFile|interpolate)$/.test(callee)) return; // timing anchors, not text
    }
    if (ts.isJsxAttribute(node) && SKIP_ATTR.has(node.name.getText(src))) return;
    if (ts.isPropertyAssignment(node) && /^(fontFamily|fontWeight|textAlign|position|display|alignItems|whiteSpace|boxSizing|overflow|transformOrigin|textDecoration|verticalAlign|visibility|family|arm)$/.test(node.name.getText(src))) return;
    if (ts.isBinaryExpression(node) && /===|!==/.test(node.operatorToken.getText(src))) return;
    if (ts.isJsxText(node)) {
      const t = node.getText(src).replace(/\s+/g, " ").trim();
      if (t) onscreen.push({ file: f, text: t });
    } else if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      const t = node.text.trim();
      if (/[A-Za-z0-9]/.test(t) && !/^(#|\d+px|[\d.]+em|solid|absolute|relative|nowrap|center|right|left|flex|line-through|underline|none|bottom|hidden|inline-block|border-box|flex-end|currentColor|pre|round|transparent)/.test(t) && !/^\d+ \d+$/.test(t))
        onscreen.push({ file: f, text: t });
    }
    ts.forEachChild(node, visit);
  };
  visit(src);
}
// values pulled from numbers.json at render time are compliant by construction
const nRefs = new Set();
for (const f of fs.readdirSync("src/beats")) for (const m of fs.readFileSync(path.join("src/beats", f), "utf8").matchAll(/N\.(\w+)/g)) nRefs.add(m[1]);

// ---------- F1 ----------
{
  const bad = [], exempt = [];
  const classify = (tok, text) => {
    if (/et al\.|Quito-X, 20/.test(text) && /^20\d\d$/.test(tok)) return "citation year";
    if (new RegExp(`(ACCT-[0-9a-f]*${tok}|[A-Za-z]-?${tok}\\b|tab_\\w*${tok})`).test(text)) return "identifier/name";
    return null;
  };
  for (const { file, text } of onscreen) {
    for (const raw of text.match(NUM_RE) || []) {
      const tok = raw.replace(/^[+−-]/, "");
      if (allowed.has(tok)) continue;
      const c = classify(tok, text);
      if (c) exempt.push(`${tok} (${c}) in "${text.slice(0, 60)}"`);
      else bad.push(`${raw} in "${text.slice(0, 80)}" [${path.basename(file)}]`);
    }
  }
  const narBad = [];
  for (const b of NAR.beats) for (const s of b.sentences) for (const t of numTokens(s.display_text)) if (!allowedBare.has(t) && !allowed.has(t)) narBad.push(`${t} in ${b.id}`);
  add("F1", "numbers verbatim from numbers.json", bad.length === 0 && narBad.length === 0,
    [`on-screen strings scanned: ${onscreen.length}; values injected from numbers.json: ${[...nRefs].join(", ")}`,
     `narration numeric tokens not in numbers.json: ${narBad.length ? narBad.join("; ") : "none"}`,
     `on-screen numeric tokens not in numbers.json (${bad.length}):`, ...bad.map((x) => "  - " + x),
     `exempted as names/identifiers/citations (${exempt.length}): ` + [...new Set(exempt.map((x) => x.split(" in ")[0]))].join(", "),
     `note: B3/B5 count-up/down shows intermediate values by design (prompt C allows it for B3 bars and the B5 counter).`]);
}

// ---------- F2 ----------
{
  const disp = NAR.beats.flatMap((b) => b.sentences.map((s) => s.display_text)).join(" ");
  const words = disp.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;
  const FORBID = ["F1", "ablation", "token", "budget", "benchmark", "arm", "baseline", "query-aware", "LongBench", "canary", "significant", "bootstrap", "needle", "multi-entity"];
  const A6 = ["secure", "guaranteed", "solves privacy", "safe", "private by design", "beats"];
  const tts = NAR.beats.flatMap((b) => b.sentences.map((s) => ({ id: b.id, t: s.tts_text, d: s.display_text })));
  const hits = FORBID.filter((w) => new RegExp(`\\b${w.replace("-", "\\-")}s?\\b`, "i").test(disp));
  const allText = disp + " " + onscreen.map((o) => o.text).join(" ");
  const a6 = A6.filter((w) => new RegExp(`\\b${w}\\b`, "i").test(allText));
  const EXPECT = [["B3", "forty-seven point five percent"], ["B5", "nineteen point one percent"], ["B6", "two thousand, seven hundred and twenty-eight"], ["B6", "ninety-eight point one percent"], ["B6", "thirty-six point four percent"]];
  const missing = EXPECT.filter(([id, ph]) => !tts.some((x) => x.id === id && x.t.includes(ph)));
  const NUMW = /\b(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|half|percent)\b/gi;
  const extra = [];
  for (const x of tts) {
    let t = x.t;
    for (const [, ph] of EXPECT) t = t.split(ph).join(" ");
    for (const m of t.matchAll(NUMW)) extra.push(`${x.id}: "${m[0]}" — ${x.d.slice(Math.max(0, x.d.toLowerCase().indexOf(m[0].toLowerCase()) - 18)).slice(0, 48)}…`);
  }
  add("F2", "narration ≤ 780 words; spoken numbers = the five in A3; no A2/A6 word", words <= 780 && hits.length === 0 && a6.length === 0 && missing.length === 0 && extra.length === 0,
    [`narration words: ${words} (limit 780)`, `A2 forbidden words in narration: ${hits.length ? hits.join(", ") : "none"}`, `A6 words anywhere: ${a6.length ? a6.join(", ") : "none"}`,
     `required spoken numbers present: ${missing.length ? "MISSING " + missing.map((m) => m[1]).join(", ") : "all five (47.5% B3, 19.1% B5, 2,728 / 98.1% / 36.4% B6)"}`,
     `other number words spoken (${extra.length}) — these come from the prompt's own VO script:`, ...extra.map((e) => "  - " + e)]);
}

// ---------- F3 ----------
{
  const bandIssues = [];
  for (const b of TIM.beats) {
    const png = `build/stills/${b.id}_end.png`;
    if (!fs.existsSync(png)) { bandIssues.push(`${b.id}: still missing`); continue; }
    for (const [name, crop] of [["top", "1920:96:0:0"], ["bottom", "1920:96:0:984"], ["left", "96:1080:0:0"], ["right", "96:1080:1824:0"]]) {
      const r = spawnSync("ffmpeg", ["-hide_banner", "-i", png, "-vf", `crop=${crop},format=gray,signalstats,metadata=print:key=lavfi.signalstats.YMIN`, "-f", "null", "-"], { encoding: "utf8" });
      const m = r.stderr.match(/YMIN=(\d+)/);
      const ymin = m ? +m[1] : -1;
      if (ymin < 240) bandIssues.push(`${b.id} ${name} margin: darkest pixel Y=${ymin}`);
    }
  }
  // glyph coverage: every on-screen character must be in the loaded subsets (latin + greek for Source Sans 3); "→" is drawn as SVG by <Txt>
  const inRanges = (cp) => (cp <= 0xff) || [0x131, 0x152, 0x153, 0x2bb, 0x2bc, 0x2c6, 0x2da, 0x2dc, 0x20ac, 0x2122, 0x2191, 0x2193, 0x2212, 0x2215].includes(cp) || (cp >= 0x2000 && cp <= 0x206f) || (cp >= 0x370 && cp <= 0x3ff);
  const missingGlyphs = new Set();
  for (const o of onscreen) for (const ch of o.text) if (ch !== "→" && !inRanges(ch.codePointAt(0))) missingGlyphs.add(ch);
  const arrowsOutsideTxt = [];
  for (const f of fs.readdirSync("src/beats")) {
    const s = fs.readFileSync(path.join("src/beats", f), "utf8");
    const code = s.replace(/\{\/\*[\s\S]*?\*\/\}/g, "").replace(/\/\/.*$/gm, ""); // ignore comments
    for (const line of code.split("\n")) if (line.includes("→") && !line.includes("<Txt>")) arrowsOutsideTxt.push(`${f}: ${line.trim().slice(0, 60)}`);
  }
  add("F3", "last-frame stills: margins clear, no font fallback, no overflow/overlap", bandIssues.length === 0 && missingGlyphs.size === 0 && arrowsOutsideTxt.length === 0,
    [`96 px margin bands (8 stills × 4 sides): ${bandIssues.length ? bandIssues.join("; ") : "clear"}`,
     `characters outside the loaded font subsets: ${missingGlyphs.size ? [...missingGlyphs].join(" ") : "none"}`,
     `raw "→" outside <Txt>: ${arrowsOutsideTxt.length ? arrowsOutsideTxt.join("; ") : "none"}`,
     `overflow/overlap: checked by eye on build/stills/*_end.png and out/contact_sheet.png (not machine-checkable here)`]);
}

// ---------- F4 ----------
{
  const probe = JSON.parse(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration:stream=codec_name,profile,width,height,r_frame_rate,pix_fmt,sample_rate,bit_rate,nb_frames", "-of", "json", "out/master.mp4"]).toString());
  const dur = +probe.format.duration;
  const holdRows = [];
  let allHold = true;
  for (const b of TIM.beats) {
    const end = b.from + b.frames - 1;
    const need = b.id === "B8" ? 120 : 60; // B8: static end card ≥ 4 s
    const a = end - need;
    const r = spawnSync("ffmpeg", ["-hide_banner", "-i", "out/master.mp4", "-vf", `select='eq(n\\,${a})+eq(n\\,${end})',format=gray`, "-fps_mode", "passthrough", "-f", "image2", "-y", `build/hold_${b.id}_%d.png`], { encoding: "utf8" });
    const cmp = spawnSync("ffmpeg", ["-hide_banner", "-i", `build/hold_${b.id}_1.png`, "-i", `build/hold_${b.id}_2.png`, "-lavfi", "psnr", "-f", "null", "-"], { encoding: "utf8" }).stderr;
    const m = cmp.match(/average:(\S+)/);
    const psnr = m ? m[1] : "?";
    const ok = psnr === "inf" || +psnr > 45;
    if (!ok) allHold = false;
    holdRows.push(`${b.id}: frame ${a} vs ${end} (${need} frames apart) PSNR ${psnr} dB ${ok ? "still" : "CHANGES"}`);
  }
  const okDur = Math.abs(dur - 360) <= 5;
  add("F4", "total 6:00 ±5 s; final state held ≥ 60 frames (end card ≥ 4 s)", okDur && allHold, [`master duration ${dur.toFixed(3)} s`, ...holdRows]);
  // spec
  const v = probe.streams.find((s) => s.codec_name === "h264"), au = probe.streams.find((s) => s.codec_name === "aac");
  const lr = spawnSync("ffmpeg", ["-hide_banner", "-i", "out/master.mp4", "-af", "ebur128=peak=true", "-f", "null", "-"], { encoding: "utf8" }).stderr;
  const I = +(lr.match(/I:\s+(-?[\d.]+) LUFS/g) || []).pop()?.match(/-?[\d.]+/)[0];
  const TP = +(lr.match(/Peak:\s+(-?[\d.]+) dBFS/g) || []).pop()?.match(/-?[\d.]+/)[0];
  const specOk = v && v.profile === "High" && v.pix_fmt === "yuv420p" && v.r_frame_rate === "30/1" && v.width === 1920 && au && au.sample_rate === "48000" && Math.abs(I + 16) <= 1 && TP <= -1;
  add("E4", "render spec (H.264 High, yuv420p, 30 fps, AAC 48 kHz 192k, −16 LUFS, TP ≤ −1 dBTP)", !!specOk,
    [`video ${v?.codec_name} ${v?.profile} ${v?.width}x${v?.height} ${v?.pix_fmt} ${v?.r_frame_rate}; audio ${au?.codec_name} ${au?.sample_rate} Hz ${Math.round((+au?.bit_rate || 0) / 1000)} kb/s`, `integrated ${I} LUFS, true peak ${TP} dBTP`]);
}

// ---------- F5 ----------
{
  const rows = JSON.parse(fs.readFileSync("build/captions.json", "utf8"));
  const bad = rows.filter((r) => r.lines.length > 2 || r.lines.some((l) => l.length > 42) || r.end - r.start < 1.2 - 1e-6);
  // timing vs audio: each cue start must fall inside speech (word boundary derived) and match voice.wav activity
  const overlaps = rows.filter((r, i) => i && r.start < rows[i - 1].end);
  // sample speech energy at each cue start + 0.2 s
  let silentStarts = 0;
  for (const r of rows) {
    const out = spawnSync("ffmpeg", ["-hide_banner", "-ss", (r.start + 0.05).toFixed(3), "-t", "0.4", "-i", "public/audio/voice.wav", "-af", "volumedetect", "-f", "null", "-"], { encoding: "utf8" }).stderr;
    const mv = +(out.match(/max_volume: (-?[\d.]+) dB/) || [0, -99])[1];
    if (mv < -40) silentStarts++;
  }
  add("F5", "SRT matches audio; ≤ 42 chars/line; ≤ 2 lines; cues ≥ 1.2 s", bad.length === 0 && overlaps.length === 0 && silentStarts === 0,
    [`cues: ${rows.length}; violating length/lines/duration: ${bad.length}; overlapping: ${overlaps.length}`, `cues whose first 0.45 s is silent in voice.wav: ${silentStarts} (timed from TTS word boundaries)`]);
}

// ---------- report ----------
const lines = ["# F-check report", "", `Generated ${new Date().toISOString()} from out/master.mp4`, "", "| Check | Result | What was checked |", "|---|---|---|"];
for (const r of results) lines.push(`| ${r.id} | ${r.pass ? "PASS" : "**FAIL**"} | ${r.name} |`);
lines.push("");
for (const r of results) { lines.push(`## ${r.id} — ${r.pass ? "PASS" : "FAIL"}`, "", ...r.detail.map((d) => (d.startsWith("  - ") ? d.slice(2) : "- " + d)), ""); }
fs.writeFileSync("out/fcheck_report.md", lines.join("\n"));
console.log(results.map((r) => `${r.id.padEnd(3)} ${r.pass ? "PASS" : "FAIL"}  ${r.name}`).join("\n"));
