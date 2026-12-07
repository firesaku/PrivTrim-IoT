// Lay out the narration: fixed pauses (user asked for shorter pauses, ~4:30 total), real clip durations from TTS.
// Writes src/data/timing.json and public/audio/voice.wav (−16 LUFS, TP ≤ −1 dBTP).
import fs from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
const FPS = 30;
const nar = JSON.parse(fs.readFileSync("src/data/narration.json", "utf8"));
const dur = (f) => +execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString().trim();
const LEAD = 1.0, GAP = 2.3, END_HOLD = 3.5; // seconds: before first sentence, between sentences, after a chapter's last sentence
let t = 0; const beats = []; const clips = [];
for (const b of nar.beats) {
  const ds = b.sentences.map((_, i) => dur(`build/tts/${b.id}_${i}.mp3`));
  const n = ds.length;
  const minHold = b.id === "B8" ? 1.5 + 5.5 + 0.3 : END_HOLD; // B8: short hold, then the 5.5 s end card
  const gap = GAP;
  let cur = LEAD; const sents = [];
  for (let i = 0; i < n; i++) {
    const words = JSON.parse(fs.readFileSync(`build/tts/${b.id}_${i}.words.json`, "utf8"));
    const s0 = Math.round((t + cur) * FPS) / FPS; // frame-aligned absolute start
    clips.push({ file: `build/tts/${b.id}_${i}.mp3`, at: s0 });
    const last = words[words.length - 1];
    sents.push({
      i, text: b.sentences[i].display_text,
      start: Math.round((s0 - t) * FPS),
      speechStart: Math.round((s0 - t + words[0].start) * FPS),
      end: Math.round((s0 - t + last.start + last.dur) * FPS),
      words: words.map((w) => ({ text: w.text, start: Math.round((s0 - t + w.start) * FPS), end: Math.round((s0 - t + w.start + w.dur) * FPS) })),
    });
    cur = s0 - t + ds[i] + (i < n - 1 ? gap : 0);
  }
  const len = cur + minHold;
  const frames = Math.round(len * FPS);
  beats.push({ id: b.id, from: Math.round(t * FPS), frames, sentences: sents });
  t += frames / FPS;
}
const total = beats.reduce((a, b) => a + b.frames, 0);
fs.writeFileSync("src/data/timing.json", JSON.stringify({ fps: FPS, total, beats }, null, 1));
console.log("total frames", total, "=", (total / FPS).toFixed(2), "s");
for (const b of beats) console.log(b.id, (b.from / FPS).toFixed(1), (b.frames / FPS).toFixed(1), "last speech end", (b.sentences.at(-1).end / FPS).toFixed(1));
// mix
const args = ["-y", "-f", "lavfi", "-t", String(total / FPS), "-i", "anullsrc=r=48000:cl=mono"];
clips.forEach((c) => args.push("-i", c.file));
const parts = clips.map((c, k) => `[${k + 1}]aresample=48000,adelay=${Math.round(c.at * 1000)}:all=1[a${k}]`);
const mix = `[0]${clips.map((_, k) => `[a${k}]`).join("")}amix=inputs=${clips.length + 1}:normalize=0:duration=first[m]`;
fs.mkdirSync("build", { recursive: true });
execFileSync("ffmpeg", [...args, "-filter_complex", parts.join(";") + ";" + mix, "-map", "[m]", "-ac", "1", "build/voice_raw.wav"], { stdio: "ignore" });
const ln = (inp, af) => spawnSync("ffmpeg", ["-hide_banner", "-i", inp, "-af", af, "-f", "null", "-"], { encoding: "utf8" }).stderr;
const j = JSON.parse(ln("build/voice_raw.wav", "loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json").match(/\{[\s\S]*\}/)[0]);
const af2 = `loudnorm=I=-16:TP=-1.5:LRA=11:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true`;
fs.mkdirSync("public/audio", { recursive: true });
execFileSync("ffmpeg", ["-y", "-i", "build/voice_raw.wav", "-af", af2, "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le", "public/audio/voice.wav"], { stdio: "ignore" });
const v = JSON.parse(ln("public/audio/voice.wav", "loudnorm=I=-16:TP=-1.5:print_format=json").match(/\{[\s\S]*\}/)[0]);
console.log("voice.wav integrated", v.input_i, "LUFS, true peak", v.input_tp, "dBTP");
