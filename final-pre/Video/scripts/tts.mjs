// Synthesise each narration sentence with Edge neural TTS (rate 1.0, no style tags).
// Output: build/tts/<beat>_<i>.mp3 + word-boundary json. Skips existing files.
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import fs from "node:fs";
import path from "node:path";
const nar = JSON.parse(fs.readFileSync("src/data/narration.json", "utf8"));
const out = "build/tts";
const tts = new MsEdgeTTS();
await tts.setMetadata(nar.voice, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3, { wordBoundaryEnabled: true });
for (const b of nar.beats) {
  for (let i = 0; i < b.sentences.length; i++) {
    const base = `${b.id}_${i}`;
    if (fs.existsSync(path.join(out, base + ".mp3")) && fs.existsSync(path.join(out, base + ".words.json"))) continue;
    const dir = path.join(out, "tmp_" + base);
    fs.mkdirSync(dir, { recursive: true });
    const esc = b.sentences[i].tts_text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const { audioFilePath, metadataFilePath } = await tts.toFile(dir, esc);
    fs.renameSync(audioFilePath, path.join(out, base + ".mp3"));
    const words = [];
    if (metadataFilePath) {
      const raw = fs.readFileSync(metadataFilePath, "utf8");
      // metadata file may hold several concatenated JSON objects; pull WordBoundary entries by pattern
      const re = /"Offset":\s*(\d+),\s*"Duration":\s*(\d+),\s*"text":\s*\{\s*"Text":\s*"((?:[^"\\]|\\.)*)"/g;
      let m;
      while ((m = re.exec(raw))) words.push({ text: JSON.parse('"' + m[3] + '"'), start: +m[1] / 1e7, dur: +m[2] / 1e7 });
    }
    fs.writeFileSync(path.join(out, base + ".words.json"), JSON.stringify(words, null, 1));
    fs.rmSync(dir, { recursive: true, force: true });
    console.log(base, words.length, "words");
  }
}
tts.close();
