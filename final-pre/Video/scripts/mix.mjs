// Mix voice + music + sfx → public/audio/mix.wav at −16 LUFS integrated, true peak ≤ −1.5 dBTP.
// Music is ducked under speech (sentence spans from timing.json) and rises in the pauses; sfx are ducked a little.
import fs from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
const LIB = "C:/Users/Yuki/.claude/skills/motion-showreel/scripts/lib/synth.mjs";
const { loadAudio, writeWav, SR } = await import(pathToFileURL(LIB).href);

const T = JSON.parse(fs.readFileSync("src/data/timing.json", "utf8"));
const FPS = T.fps;
const db = (x) => Math.pow(10, x / 20);
const MUSIC_GAP = db(-3), MUSIC_DUCK = db(-15), SFX_GAP = db(-1), SFX_DUCK = db(-5);
const ATTACK = 0.25, RELEASE = 0.6, PAD = 0.15;

const voice = loadAudio("public/audio/voice.wav");
const music = loadAudio("build/music.wav");
const sfx = loadAudio("build/sfx.wav");
const len = voice.L.length;

// speech spans → duck envelope (0 = gap, 1 = speech), with smooth ramps
const spans = [];
for (const b of T.beats) for (const s of b.sentences) spans.push([(b.from + s.speechStart) / FPS - PAD, (b.from + s.end) / FPS + PAD]);
const env = new Float32Array(len);
for (const [a, e] of spans) {
  const i0 = Math.max(0, Math.round((a - ATTACK) * SR)), i1 = Math.min(len, Math.round((e + RELEASE) * SR));
  for (let i = i0; i < i1; i++) {
    const t = i / SR;
    const v = t < a ? (t - (a - ATTACK)) / ATTACK : t > e ? 1 - (t - e) / RELEASE : 1;
    const sm = 0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, Math.min(1, v)));
    if (sm > env[i]) env[i] = sm;
  }
}
const L = new Float32Array(len), R = new Float32Array(len);
for (let i = 0; i < len; i++) {
  const d = env[i];
  const gm = MUSIC_GAP + (MUSIC_DUCK - MUSIC_GAP) * d, gs = SFX_GAP + (SFX_DUCK - SFX_GAP) * d;
  L[i] = voice.L[i] + (music.L[i] ?? 0) * gm + (sfx.L[i] ?? 0) * gs;
  R[i] = voice.R[i] + (music.R[i] ?? 0) * gm + (sfx.R[i] ?? 0) * gs;
}
// fade the very end so nothing is cut off
const F = Math.round(1.5 * SR);
for (let i = 0; i < F; i++) { const g = i / F; L[len - 1 - i] *= g; R[len - 1 - i] *= g; }
writeWav("build/mix_raw.wav", L, R);

const ln = (inp, af) => spawnSync("ffmpeg", ["-hide_banner", "-i", inp, "-af", af, "-f", "null", "-"], { encoding: "utf8" }).stderr;
const j = JSON.parse(ln("build/mix_raw.wav", "loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json").match(/\{[\s\S]*\}/)[0]);
const af2 = `loudnorm=I=-16:TP=-1.5:LRA=11:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true`;
execFileSync("ffmpeg", ["-y", "-i", "build/mix_raw.wav", "-af", af2, "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le", "public/audio/mix.wav"], { stdio: "ignore" });
const v = JSON.parse(ln("public/audio/mix.wav", "loudnorm=I=-16:TP=-1.5:print_format=json").match(/\{[\s\S]*\}/)[0]);
console.log("mix.wav integrated", v.input_i, "LUFS, true peak", v.input_tp, "dBTP");
// how loud the bed is in the pauses vs under speech (sanity)
const seg = (a, d) => +(ln("public/audio/mix.wav", `atrim=${a}:${a + d},volumedetect`).match(/mean_volume: (-?[\d.]+)/) || [0, 0])[1];
console.log("mean dB: speech 6.0–9.5 s", seg(6, 3.5), "| pause 21.0–24.5 s", seg(21, 3.5));
