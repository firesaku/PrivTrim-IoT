# Explainer video — "Keeping the Referent in the DARK"

Remotion project that builds the 6:00 explainer specified in `CyberSecurity/NAS_explainer_prompt.md`.

## Deliverables (`out/`)

| File | What |
|---|---|
| `master.mp4` | 1920×1080, 30 fps CFR, H.264 High CRF 16 yuv420p, AAC 48 kHz 192 kb/s; voice + music + sound effects mixed to −16 LUFS; no captions |
| `captions.srt` | timed from TTS word boundaries; ≤ 42 chars/line, ≤ 2 lines, cues ≥ 1.2 s |
| `review.mp4` | master with burned-in captions |
| `poster.png` | frame 540 (0:18) |
| `contact_sheet.png` | last frame of each beat B1–B8 |
| `fcheck_report.md` | scripted F1–F5 (+ render spec) pass/fail table |

## Rebuild

```powershell
npm install
node scripts/tts.mjs          # Edge neural TTS per sentence (en-US-AndrewNeural, rate 1.0) -> build/tts
node scripts/timeline.mjs     # beat layout -> src/data/timing.json, public/audio/voice.wav (-16 LUFS)
node scripts/srt.mjs          # -> out/captions.srt
node scripts/cues.mjs         # sound-effect cues from the same word anchors as the beats -> build/cues.json
$S = "$env:USERPROFILE/.claude/skills/motion-showreel/scripts/audio.mjs"
node $S build scripts/audio/music.score.mjs --out build/music.wav --lufs -20   # synthesized music bed
node $S build scripts/audio/sfx.score.mjs --out build/sfx.wav --lufs -20       # synthesized sound effects
node scripts/mix.mjs          # voice + ducked music + sfx -> public/audio/mix.wav (-16 LUFS, TP <= -1.5)
npx remotion render src/index.ts Master out/master.mp4 --codec=h264 --crf=16 --pixel-format=yuv420p --audio-codec=aac --audio-bitrate=192k --image-format=png
node scripts/fcheck.mjs       # -> out/fcheck_report.md
```

Preview/edit: `npx remotion studio src/index.ts`. Stills: `node scripts/stills.mjs build/stills ends B3@560`.

## Layout

- `src/data/numbers.json` — section G verbatim; every figure value on screen is read from it.
- `src/data/narration.json` — per sentence `display_text` / `tts_text` (numbers spelled out for speech).
- `src/data/tab_external.json` — scatter positions from `paper/tables/tab_external.tex` (positions only; not printed).
- `src/beats/B1…B8.tsx` — one `<Sequence>` per beat; elements appear at TTS word/sentence timestamps (`sync()` in `src/lib.tsx`).
- Fonts are local (`public/fonts`, Source Sans 3 latin+greek, JetBrains Mono latin, from @fontsource, OFL). "→" is drawn as SVG because the font subsets lack U+2192.

## Sound

- Music: synthesized D-dorian bed (vocal pad, marimba/glock motif D-A-F-E, soft sub; shaker and a soft kick only in B6), one progression per chapter, layers build to B6, thin in B7, resolve to D major on the end card. Ducked ~12 dB under speech, rises in the pauses.
- Sound effects: one soft UI sound per visual event (typing, pops, swipes, count ticks, marimba notes for the four rule cells, a vibes chord on the key results), tuned to D. Generated with the motion-showreel skill's built-in synth; no third-party audio.

## Known deviations from the prompt

- The prompt asks for "no music, no sound effects" and no ambient motion; music, sound effects and extra motion (wipe transitions, typing, pops, flips, a chapter progress bar) were added at the user's request.

- Length is 4:27, not 6:00. The TTS voice reads the script in ~2:38 (≈ 180–210 wpm); the first 6:00 cut filled the rest with 3–5 s pauses, which felt slow, so at the user's request pauses are now fixed at 2.3 s between sentences and 3.5 s at each chapter end (`scripts/timeline.mjs`: `GAP`, `END_HOLD`). F4 (6:00 ± 5 s) therefore fails by design. Audio was not slowed or sped.
- See `out/fcheck_report.md` for prompt-specified labels ("1 of 5", "95% upper bound", "> 20 lines", "1 in 100") and VO number words ("two", "half", "twenty", "one in a hundred", …) that the strict F1/F2 checks flag.
