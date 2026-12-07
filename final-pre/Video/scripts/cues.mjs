// Sound-effect cue list, read from the same timing.json and word anchors the beats use.
// Each anchor below mirrors a visual event in src/beats/B*.tsx. Writes build/cues.json: [{ t (s), kind, k? }].
import fs from "node:fs";
const T = JSON.parse(fs.readFileSync("src/data/timing.json", "utf8"));
const FPS = T.fps;
const cues = [];
const norm = (x) => x.toLowerCase().replace(/[^a-z0-9-]/g, "");

for (const b of T.beats) {
  const s = (i) => b.sentences[i].speechStart;
  const w = (i, word, k = 0) => {
    const hits = b.sentences[i].words.filter((x) => norm(x.text) === word);
    if (!hits[k]) throw new Error(`${b.id} s${i} "${word}" #${k}`);
    return hits[k].start;
  };
  const at = (frame, kind, extra = {}) => cues.push({ t: (b.from + frame) / FPS, kind, beat: b.id, ...extra });
  at(0, "whoosh");
  switch (b.id) {
    case "B1": {
      at(s(0) + 10, "swipe");
      at(w(1, "chatbot") - 6, "pop");
      const t0 = w(1, "chatbot") + 4, t1 = w(1, "account") + 6, n = 36;
      for (let c = 0; c < n; c += 2) at(t0 + ((t1 - t0) * c) / n, "type", { k: c });
      at(s(2), "lock");
      at(s(3), "draw");
      at(w(3, "only"), "pop", { k: 1 });
      break;
    }
    case "B2": {
      at(w(0, "two"), "pop");
      at(w(1, "black"), "mask");
      at(w(1, "points"), "draw");
      at(w(1, "nothing"), "tick");
      at(s(2), "pop", { k: 1 });
      for (let k = 0; k < 3; k++) at(w(2, "keep") + k * 4, "tick", { k });
      at(w(3, "thrown"), "drop");
      at(s(4), "tick");
      for (let k = 0; k < 7; k++) at(s(5) + 10 + k * 5, "blip", { k });
      break;
    }
    case "B3": {
      at(w(0, "record"), "pop");
      at(w(0, "answer"), "tick");
      at(w(0, "lines"), "draw");
      const bars = [w(1, "keeps"), s(2), w(3, "whole")];
      bars.forEach((t, k) => {
        for (let c = 0; c < 30; c += 3) at(t + c, "count", { k: c });
        at(t + 30, "land", { k });
      });
      at(s(2), "draw");
      at(w(3, "whole"), "draw");
      at(w(3, "whole") + 32, "success");
      break;
    }
    case "B4": {
      at(w(0, "sensitive"), "pop");
      at(w(0, "need"), "pop", { k: 1 });
      [w(1, "rename"), w(2, "delete"), w(3, "keep"), w(4, "fills")].forEach((t, k) => {
        at(t - 18, "pop", { k: k % 3 }); // example chip appears above the grid
        at(t - 6, "swipe");             // …and flies into its cell
        at(t, "cell", { k });
      });
      at(s(4) + 40, "tick");
      at(s(5), "pop", { k: 2 });
      break;
    }
    case "B5": {
      at(s(0) - 10, "pop");
      at(w(0, "renamed"), "flip");
      at(w(0, "map"), "pop", { k: 1 });
      at(w(1, "key"), "key");
      at(s(2), "pop", { k: 2 });
      at(s(2) - 4, "pop", { k: 1 });                       // alias chips
      at(w(2, "sorts"), "shuffle");                         // attacker sorts them
      const tUp = w(2, "recovers");
      for (let c = 0; c < 36; c += 3) at(tUp + c, "count", { k: c * 1.2 });
      at(tUp + 36, "land", { k: 2 });
      const t = w(3, "recover");
      at(t, "shuffle");                                     // keyed: scrambled again
      for (let c = 0; c < 45; c += 3) at(t + c, "count", { k: 45 - c });
      at(t + 45, "land", { k: 0 });
      at(w(3, "guessing"), "tick");
      break;
    }
    case "B6": {
      at(s(0), "pop");
      for (let k = 0; k < 21; k += 2) at(w(0, "test") + k * 2, "dot", { k });
      at(w(1, "strongest"), "click");
      at(w(1, "noise"), "tick");
      at(w(2, "keeps"), "blip", { k: 1 });
      at(w(3, "none"), "success");
      at(s(4), "pop", { k: 1 });
      at(w(4, "hiding", 1), "swipe");
      at(w(4, "shortening"), "swipe");
      at(s(5) + 20, "pop", { k: 2 });
      at(w(5, "recovers"), "swipe");
      at(w(5, "none"), "success");
      break;
    }
    case "B7": {
      at(w(0, "hidden"), "pop");
      at(w(1, "ordinary"), "pop", { k: 1 });
      at(w(1, "nothing"), "pop", { k: 2 });
      at(w(2, "twenty"), "swipe");
      at(w(3, "finding"), "pop");
      at(w(3, "one"), "draw");
      for (let k = 0; k < 6; k++) at(w(4, "built") + 6 + k * 5, "tick", { k });
      break;
    }
    case "B8": {
      at(s(0) - 12, "pop");
      at(w(1, "pointer"), "draw");
      at(w(2, "keep"), "success");
      break;
    }
  }
}
cues.sort((a, b) => a.t - b.t);
fs.mkdirSync("build", { recursive: true });
fs.writeFileSync("build/cues.json", JSON.stringify(cues, null, 1));
console.log(cues.length, "cues");
