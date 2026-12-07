// Render stills at given frames with one bundle.
// usage: node scripts/stills.mjs <outDir> <frame|beatEnd|beatEnd-N> ...
//   "ends" → last frame of every beat (F3 stills)
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import fs from "node:fs";
import path from "node:path";

const [outDir, ...specs] = process.argv.slice(2);
const timing = JSON.parse(fs.readFileSync("src/data/timing.json", "utf8"));
const frames = [];
for (const s of specs) {
  if (s === "ends") for (const b of timing.beats) frames.push({ name: `${b.id}_end`, frame: b.from + b.frames - 1 });
  else if (/^B\d@/.test(s)) {
    const [id, rel] = s.split("@");
    const b = timing.beats.find((x) => x.id === id);
    frames.push({ name: `${id}_${rel}`, frame: b.from + +rel });
  } else frames.push({ name: `f${s}`, frame: +s });
}
fs.mkdirSync(outDir, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const composition = await selectComposition({ serveUrl, id: "Master" });
for (const f of frames) {
  const output = path.join(outDir, `${f.name}.png`);
  await renderStill({ serveUrl, composition, frame: f.frame, output, overwrite: true });
  console.log(output);
}
