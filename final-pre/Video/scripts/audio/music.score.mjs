// Music bed. Role: support the voice (it sits ~13 dB under speech in the mix), fill the pauses between sentences.
// Harmony: D dorian, one progression per chapter. Arc: layers accumulate B1 → B6 (fullest), thin out in B7,
// resolve to D major in B8. Motif: D–A–F–E on marimba/glock, varied per chapter.
// Each chapter is its own tempo grid (integer number of bars, ≈ 84 BPM ± 8 %) so chapter cuts land on a downbeat.
// Build (from the Video folder): node <skill>/scripts/audio.mjs build scripts/audio/music.score.mjs --out build/music.wav --lufs -20
import fs from "node:fs";
const T = JSON.parse(fs.readFileSync("src/data/timing.json", "utf8"));
export const DUR = T.total / T.fps;

const CH = {
  //      chords [root, quality] per bar (cycled)                       layers
  B1: { prog: [["D3", "m9"], ["Bb2", "maj7"]],                          layers: ["pad", "motif"] },
  B2: { prog: [["D3", "min"], ["Eb3", "maj7"], ["D3", "min"], ["C3", "sus2"]], layers: ["pad", "motif", "pulse", "shaker"] },
  B3: { prog: [["D3", "m9"], ["F2", "maj7"], ["C3", "add9"], ["Bb2", "maj7"]], layers: ["pad", "motif", "arp", "sub"] },
  B4: { prog: [["F2", "maj7"], ["G2", "add9"], ["A2", "min7"], ["C3", "maj7"]], layers: ["pad", "glock", "arp", "sub"] },
  B5: { prog: [["Bb2", "maj7"], ["C3", "add9"], ["D3", "m9"], ["F2", "maj7"]], layers: ["pad", "glock", "arp", "sub", "shaker"] },
  B6: { prog: [["D3", "m9"], ["Bb2", "maj7"], ["F2", "maj7"], ["C3", "add9"]], layers: ["pad", "motif", "arp", "sub", "shaker", "kick"] },
  B7: { prog: [["Bb2", "maj7"], ["A2", "min7"], ["G2", "min7"], ["A2", "7sus4"]], layers: ["pad", "pulse"] },
  B8: { prog: [["Bb2", "maj7"], ["C3", "add9"], ["D3", "add9"]],        layers: ["pad", "motif", "end"] },
};
const subNote = (n) => { while (n > 50) n -= 12; while (n < 38) n += 12; return n; }; // keep the sub between D2 and D3
const MOTIF = ["D5", "A5", "F5", "E5"];

export default function score(S) {
  S.space({ room: 0.6, damp: 0.35, width: 0.9 });
  const pad = S.bus("pad", { gain: 0.42, reverb: 0.3, highpass: 170, lowpass: 5200 });
  const mal = S.bus("mallet", { gain: 0.5, reverb: 0.28, delay: 0.12 });
  const low = S.bus("low", { gain: 0.5, highpass: 38 });
  const perc = S.bus("perc", { gain: 0.32 });

  for (const b of T.beats) {
    const c = CH[b.id];
    const t0 = b.from / T.fps, dur = b.frames / T.fps;
    const nBars = Math.max(2, Math.round(dur / (4 * 60 / 84)));
    const beat = dur / (nBars * 4); // local beat length
    const at = (bar, bt = 0) => t0 + (bar * 4 + bt) * beat;
    const has = (l) => c.layers.includes(l);
    const last = b.id === "B8";
    for (let bar = 0; bar < nBars; bar++) {
      const [root, q] = last ? c.prog[Math.min(bar, c.prog.length - 1)] : c.prog[bar % c.prog.length];
      const notes = S.chord(S.midi(root) + 12, q);
      const barLen = 4 * beat;
      // pad: soft vowel choir, long overlap
      if (has("pad")) pad.add(S.vox(notes, barLen * (last && bar === nBars - 1 ? 1.6 : 1.02), { vowel: "o", attack: 0.6, release: 1.4, seed: 121 + bar }), at(bar), { gain: 0.9 });
      // sub: root on beat 1 (and 3 in the fuller chapters)
      if (has("sub")) {
        low.add(S.sub(subNote(S.midi(root)), beat * 1.8, { harm: 0.25 }), at(bar), { gain: 0.55 });
        if (b.id === "B6") low.add(S.sub(subNote(S.midi(root)), beat * 1.6, { harm: 0.25 }), at(bar, 2), { gain: 0.4 });
      }
      // arpeggio: marimba eighths over the chord, a little humanised
      if (has("arp")) {
        const tones = [...notes, notes[1] + 12];
        for (let k = 0; k < 8; k++) {
          if (b.id !== "B6" && k % 2 === 1 && k !== 3) continue; // sparser outside the peak
          const n = tones[(k * 2 + bar) % tones.length] + 12;
          mal.add(S.mallet(n, 0.9, { material: "marimba", bright: 0.35, seed: 300 + k }), S.humanize(at(bar, k / 2), 6, k), { gain: 0.32, pan: ((k % 4) - 1.5) * 0.25 });
        }
      }
      // pulse: one low marimba note on every beat (tension in B2, quiet ticking in B7)
      if (has("pulse")) for (let k = 0; k < 4; k++) mal.add(S.mallet(S.midi(root) + 12, 0.5, { material: "marimba", bright: 0.2 }), at(bar, k), { gain: k === 0 ? 0.3 : 0.18 });
      if (has("shaker")) for (let k = 0; k < 8; k++) perc.add(S.shaker({ decay: 0.05 }), S.humanize(at(bar, k / 2), 5, 7 + k), { gain: k % 2 ? 0.35 : 0.2, pan: 0.3 });
      if (has("kick")) { perc.add(S.kick({ decay: 0.25, click: 0.2, drive: 0.1 }), at(bar), { gain: 0.55 }); perc.add(S.rim(), at(bar, 2), { gain: 0.35 }); }
    }
    // motif at the top of the chapter (and halfway in long chapters)
    const motifAt = (bar, material, transpose = 0, gain = 0.45) => MOTIF.forEach((n, k) => mal.add(S.mallet(S.midi(n) + transpose, 1.6, { material, bright: 0.5, seed: 500 + k }), at(bar, k * 0.75), { gain, pan: (k - 1.5) * 0.2 }));
    if (has("motif")) { motifAt(0, b.id === "B8" ? "vibes" : "marimba", 0, 0.42); if (nBars >= 12) motifAt(Math.floor(nBars / 2), "marimba", -12, 0.36); }
    if (has("glock")) { motifAt(0, "glock", 0, 0.28); if (nBars >= 10) motifAt(Math.floor(nBars / 2), "glock", 2, 0.22); }
    if (has("end")) {
      // resolution: the motif answers itself on D major, landing on the end card
      const endT = t0 + dur - 165 / T.fps;
      ["D5", "A5", "F#5", "D6"].forEach((n, k) => mal.add(S.mallet(n, 3.5, { material: "vibes", bright: 0.45, seed: 700 + k }), endT + k * 0.32, { gain: 0.42 }));
      low.add(S.sub("D2", 4.5, { harm: 0.2 }), endT, { gain: 0.5 });
    }
  }
}
