# F-check report

Generated 2026-12-06T17:55:55.598Z from out/master.mp4

| Check | Result | What was checked |
|---|---|---|
| F1 | **FAIL** | numbers verbatim from numbers.json |
| F2 | **FAIL** | narration ≤ 780 words; spoken numbers = the five in A3; no A2/A6 word |
| F3 | PASS | last-frame stills: margins clear, no font fallback, no overflow/overlap |
| F4 | **FAIL** | total 6:00 ±5 s; final state held ≥ 60 frames (end card ≥ 4 s) |
| E4 | PASS | render spec (H.264 High, yuv420p, 30 fps, AAC 48 kHz 192k, −16 LUFS, TP ≤ −1 dBTP) |
| F5 | PASS | SRT matches audio; ≤ 42 chars/line; ≤ 2 lines; cues ≥ 1.2 s |

## F1 — FAIL

- on-screen strings scanned: 164; values injected from numbers.json: retain_redundancy, retain_anchor_line, retain_block, n_all, rank_keyed, rank_unkeyed, f1_dark, leak_dark, f1_quito, leak_quito, extract_full, extract_dark, alias_vs_del_account, ci_alias_vs_del_account, n_account_q, alias_vs_del_recordid, ci_alias_vs_del_recordid, n_recordid_q, alias_vs_del_topical, n_lb_variant, bigblock_f1_from, bigblock_f1_to, recall_miss_1pct_leak, recall_miss_10pct_leak
- narration numeric tokens not in numbers.json: none
- on-screen numeric tokens not in numbers.json (9):
- 1 in "chance (1 of 5)" [B5.tsx]
- 5 in "chance (1 of 5)" [B5.tsx]
- 95% in "(95% upper bound 0.1%)" [B6.tsx]
- 20 in "block > 20 lines: F1 0.370 → 0.257 (account questions)" [B7.tsx]
- 20 in "block > 20 lines" [B7.tsx]
- 1 in "detector misses 1 in 100 → 7.8% of cases leak · 1 in 10 → 58.4% (n = 500)" [B7.tsx]
- 100 in "detector misses 1 in 100 → 7.8% of cases leak · 1 in 10 → 58.4% (n = 500)" [B7.tsx]
- 1 in "detector misses 1 in 100 → 7.8% of cases leak · 1 in 10 → 58.4% (n = 500)" [B7.tsx]
- 10 in "detector misses 1 in 100 → 7.8% of cases leak · 1 in 10 → 58.4% (n = 500)" [B7.tsx]
- exempted as names/identifiers/citations (46): 91 (identifier/name), 2 (identifier/name), 7 (identifier/name), 3 (identifier/name), 4 (identifier/name), 0 (identifier/name), 6 (identifier/name), 2023 (citation year), 2024 (citation year), 2025 (citation year), 1 (identifier/name)
- note: B3/B5 count-up/down shows intermediate values by design (prompt C allows it for B3 bars and the B5 counter).

## F2 — FAIL

- narration words: 475 (limit 780)
- A2 forbidden words in narration: none
- A6 words anywhere: none
- required spoken numbers present: all five (47.5% B3, 19.1% B5, 2,728 / 98.1% / 36.4% B6)
- other number words spoken (14) — these come from the prompt's own VO script:
- B1: "one" — bot and ask about one customer's account.…
- B2: "two" — There are two standard fixes.…
- B2: "half" —  away a different half of the same thing.…
- B4: "two" — The rule asks two questions about each piece of …
- B5: "one" — es recovers every one.…
- B5: "one" —  same as guessing one in five.…
- B5: "five" — s guessing one in five.…
- B6: "half" — th the log cut to half its length.…
- B6: "zero" — And the zero was tested directly: asked to find …
- B7: "twenty" —  rule: past about twenty lines, the answer can f…
- B7: "zero" — And the zero depends on finding every sensitive …
- B7: "one" —  first: miss even one in a hundred, and some lea…
- B7: "hundred" — iss even one in a hundred, and some leak through…
- B7: "one" — ed on built logs, one question at a time — not o…

## F3 — PASS

- 96 px margin bands (8 stills × 4 sides): clear
- characters outside the loaded font subsets: none
- raw "→" outside <Txt>: none
- overflow/overlap: checked by eye on build/stills/*_end.png and out/contact_sheet.png (not machine-checkable here)

## F4 — FAIL

- master duration 267.243 s
- B1: frame 668 vs 728 (60 frames apart) PSNR 77.585527 dB still
- B2: frame 1733 vs 1793 (60 frames apart) PSNR 70.372601 dB still
- B3: frame 2668 vs 2728 (60 frames apart) PSNR 79.047546 dB still
- B4: frame 3709 vs 3769 (60 frames apart) PSNR 56.308363 dB still
- B5: frame 4540 vs 4600 (60 frames apart) PSNR 81.755628 dB still
- B6: frame 6057 vs 6117 (60 frames apart) PSNR 71.815391 dB still
- B7: frame 7295 vs 7355 (60 frames apart) PSNR 74.400526 dB still
- B8: frame 7896 vs 8016 (120 frames apart) PSNR 79.021757 dB still

## E4 — PASS

- video h264 High 1920x1080 yuv420p 30/1; audio aac 48000 Hz 189 kb/s
- integrated -16 LUFS, true peak -1.6 dBTP

## F5 — PASS

- cues: 51; violating length/lines/duration: 0; overlapping: 0
- cues whose first 0.45 s is silent in voice.wav: 0 (timed from TTS word boundaries)
