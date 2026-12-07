// Sound effects, one per visual event, from build/cues.json (made by scripts/cues.mjs from the same anchors as the beats).
// Material: soft, dry UI sounds in D (the music's key) so they sit inside the bed instead of on top of it.
// Build (from the Video folder): node <skill>/scripts/audio.mjs build scripts/audio/sfx.score.mjs --out build/sfx.wav --lufs -20
import fs from "node:fs";
const T = JSON.parse(fs.readFileSync("src/data/timing.json", "utf8"));
const CUES = JSON.parse(fs.readFileSync("build/cues.json", "utf8"));
export const DUR = T.total / T.fps;

const LADDER = ["D5", "E5", "F5", "G5", "A5", "C6", "D6"]; // ascending blips for the method tiles
const CELLS = ["D5", "F5", "A5", "C6"];

export default function score(S) {
  S.space({ room: 0.45, damp: 0.2 });
  const ui = S.bus("ui", { gain: 0.8, reverb: 0.12 });
  const air = S.bus("air", { gain: 0.6, reverb: 0.2, highpass: 200 });
  for (const c of CUES) {
    const t = c.t, k = c.k ?? 0;
    switch (c.kind) {
      case "whoosh": air.add(S.whoosh(0.55, { from: 260, to: 2600, peak: 0.55, seed: 41 + Math.round(t) }), Math.max(0, t - 0.3), { gain: 0.45 }); break;
      case "swipe": air.add(S.swipe(0.26, { up: true, seed: 71 + Math.round(t) }), t, { gain: 0.4 }); break;
      case "draw": air.add(S.swipe(0.4, { up: true, seed: 72 + Math.round(t) }), t, { gain: 0.28 }); break;
      case "pop": ui.add(S.pop(["A5", "D6", "F6"][k % 3], { decay: 0.06 }), t, { gain: 0.4 }); break;
      case "tick": ui.add(S.tick({ tone: 0.8 }), t, { gain: 0.3, pan: Math.sin(t * 3) * 0.3 }); break;
      case "type": ui.add(S.click({ tone: 1.2 + (k % 5) * 0.06, seed: 61 + k }), t, { gain: 0.22, pan: 0.2 }); break;
      case "click": ui.add(S.click({ tone: 0.9 }), t, { gain: 0.4 }); break;
      case "lock": ui.add(S.click({ tone: 0.6 }), t, { gain: 0.5 }); ui.add(S.rim({ tone: 0.8 }), t + 0.06, { gain: 0.35 }); break;
      case "key": ui.add(S.rim({ tone: 1.3 }), t, { gain: 0.35 }); ui.add(S.mallet("A6", 0.8, { material: "glock", bright: 0.4 }), t + 0.05, { gain: 0.22 }); break;
      case "mask": air.add(S.swipe(0.2, { up: false, seed: 73 }), t, { gain: 0.45 }); ui.add(S.rim({ tone: 0.6 }), t + 0.18, { gain: 0.3 }); break;
      case "flip": air.add(S.swipe(0.18, { up: true, seed: 74 }), t, { gain: 0.35 }); ui.add(S.pop("D6"), t + 0.25, { gain: 0.4 }); break;
      case "drop": air.add(S.downlifter(0.45, { from: 1800, to: 160 }), t, { gain: 0.32 }); ui.add(S.tom("D2", { decay: 0.25 }), t + 0.45, { gain: 0.5 }); break;
      case "blip": ui.add(S.blip(LADDER[k % LADDER.length], 0.05), t, { gain: 0.16 }); break;
      case "count": ui.add(S.tick({ tone: 0.7 + (k / 45) * 0.6 }), t, { gain: 0.14 }); break;
      case "land": ui.add(S.mallet(["D5", "F5", "A5"][k % 3], 0.9, { material: "marimba", bright: 0.5 }), t, { gain: 0.42 }); break;
      case "cell": ui.add(S.mallet(CELLS[k], 1.2, { material: "marimba", bright: 0.55 }), t, { gain: 0.5 }); break;
      case "dot": ui.add(S.pop(["D6", "E6", "F6", "A6"][k % 4], { decay: 0.04 }), t, { gain: 0.18, pan: (k / 20 - 0.5) * 0.8 }); break;
      case "shuffle":
        for (let j = 0; j < 5; j++) ui.add(S.click({ tone: 0.9 + j * 0.12, seed: 90 + j }), t + j * 0.05, { gain: 0.25, pan: (j - 2) * 0.2 });
        air.add(S.swipe(0.3, { up: true, seed: 75 }), t, { gain: 0.25 });
        break;
      case "success":
        ["D5", "A5", "D6"].forEach((n, j) => ui.add(S.mallet(n, 1.6, { material: "vibes", bright: 0.4, seed: 800 + j }), t + j * 0.07, { gain: 0.3 }));
        air.add(S.shimmer(1.2, { root: "D6", count: 6 }), t, { gain: 0.12 });
        break;
    }
  }
}
