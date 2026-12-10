# AI tool use

The 2026-09-24 contract review asks the submission to include "all AI tools, model versions,
techniques, prompts, conversations and outputs, generated code and your revisions". This page is
the record. It lists what was used and where the evidence lives. The conversations themselves are
in `ai-logs/` (section 4).

## 1. Tools and model versions

| Tool | Model id(s) | Version | Period | Used for |
| --- | --- | --- | --- | --- |
| OpenAI Codex CLI | `gpt-6-astra`, `gpt-6.1-sol` | CLI 0.154.0-alpha.6.2 → 0.169.0-alpha.11.1 | 2026-09-19 → 2026-11-24 | project analysis, HPC packaging and job scripts (`privtrim-hpc-*`, `privtrim-package-*`), result review (`privtrim-review-*`), fixes (`privtrim-fix-v2-*`), checks of baseline models. The exported logs in `ai-logs/codex/` show the full scope. |
| Claude Code (desktop app) | `claude-opus-5-5` | 2.1.330 | 2026-11-29 → 2026-12-06 | gap check against the contract review; `src/analysis_quad4/leak_report.py`, `src/analysis_quad4/latency_and_input_check.py`, `privcheck.identifying_reasons` and its tests, `src/tools/export_ai_logs.py`; the course docs (`docs/research-contract.md`, `docs/threat-model.md`, `docs/requirements-checklist.md`, `docs/freeze.md`, this page, `AGENTS.md`); the ALSA / CipherPrune paragraphs in `paper/sections/02_related_work.tex` |
| Claude Code (desktop app) | `claude-opus-5-5` | 2.1.335 | 2026-12-09 → 2026-12-10 | the final presentation: slide deck v2 (`final-pre/PPT/build_deck_v2.py`, `rename_slide.py`), its figures, captions, IEEE references and speaker notes; the interactive talk dashboard (`final-pre/Dashboard/`) and its web version of the slides (`final-pre/WebDeck/`); an explainer video project (`final-pre/Video2/`, not in the repository); checks of the submission requirements; this export of the AI logs |

The model and CLI versions were taken from the `turn_context` / `session_meta` records of each
session file (Codex) and the `message.model` / `version` fields (Claude Code), not from memory.

**The reader under test is separate from the development assistants.** The reader is a fixed local
Qwen2.5-7B-Instruct (snapshot `a09a35458c702b33eeacc393d103063234e8bc28`), fp16, greedy decoding,
with Mistral-7B-Instruct-v0.3 and Granite-3.1-8B-Instruct as cross-model checks. No development
assistant ever acts as a reader, a judge or a source of ground truth. Ground truth is the injected
canary value and the reference answer written by the case generator, and both are deterministic.

**Presentation numbers.** Every number on the slides and in the web version comes from
`paper/tables/*.tex` or `results/`; the prompt-length figures on slides 18 and 20 were computed by
the assistant from `results/percase` and checked against the `tok` column of `tab_external`. The
named examples on the slides (Alan, Bob, User A) are made up for illustration.

## 2. Sessions that touched this project

Codex sessions whose transcript mentions PrivTrim (local files under `~/.codex/sessions/`):

| Session start | Thread | Model(s) | Raw size | Exported |
| --- | --- | --- | ---: | --- |
| 2026-09-18 13:42 | 推进 Hulu-Med-7B 切片压缩 | gpt-6-astra | 599 MB | **no**, see below |
| 2026-09-19 15:41 | — | gpt-6-astra, gpt-6.1-sol | 151 MB | yes |
| 2026-09-28 09:12 | — | gpt-6-astra | 2.5 MB | yes |
| 2026-09-28 10:26 | — | gpt-6-astra | 75 MB | yes |
| 2026-09-30 16:42 | — | gpt-6-astra, gpt-6.1-sol | 61 MB | yes |
| 2026-10-05 10:09 | 核对 Token Compression Top 5 模型 | gpt-6.1-sol | 7.4 MB | yes |
| 2026-11-19 14:39 | — | gpt-6.1-sol | 32 MB | yes |

**Why the 2026-09-18 session is not exported.** It is the working session of a different project
(Hulu-Med-7B). Of its 4,492 user messages, 4,382 are about that project and none is about
PrivTrim. The word "PrivTrim" appears in only 5 of its 58,534 records, all of them tool outputs
that happened to show a PrivTrim process or script name running in another window. No PrivTrim
code, analysis or advice came out of it. The raw file is kept on the author's machine and can be
provided on request:
`rollout-2026-09-18T13-42-01-01a0b3e4-f3a9-7d21-a2b8-c6bd513134c4.jsonl`, 628,024,297 bytes,
SHA-256 `cf6a941a332be6edd04e92b66b9dc3e7dfd99b000b04c156b4ffbecf43c7c519`.

Working directories that Codex created for this project are under `D:\CodexData\tmp\`
(`privtrim-hpc-20261005`, `privtrim-package-20261013`, `privtrim-madar-20261013`,
`privtrim-review-20261015`, `privtrim-fix-v2-20261016`) and `D:\CodexData\projects\PrivTrim-IoT`.

Claude Code sessions, stored under `~/.claude/projects/D--Shijie-Zeng-Python-CyberSec/`:
`21c6987f-90d3-41c3-b428-fab348c31c9d` (2026-11-29 → 12-06) and
`bc339c33-de25-49bb-8897-7c373f2b0df9` (2026-12-09 → 12-10). Other Claude Code sessions on this
machine mention PrivTrim only in passing (2 to 63 times) and belong to other projects; they are not
exported.

## 3. Generated code and revisions

* Git history is the revision record. Commits from 2026-09-24 to 2026-10-17 are signed
  `Shijie Zeng`, commits from 2026-10-25 onward are signed `Yukun Wen`, and `docs/status.md`
  explains the identity corrections. AI-written code was committed by the student who ran the
  session, after review; commits written with Claude Code carry a `Co-Authored-By` line.
* The lab notebook (`docs/00_执行摘要.md` … `docs/28_…`) records each idea, the check that
  validated or rejected it, and the failures (`03_失败与不确定.md`, `07_代码复核与审计.md`).
  Several of those failures were bugs in AI-written code that a later check caught. One example
  is the digit-chunk false positives documented in `src/longctx/privcheck.py`
  (`legacy_b1_reasons`).
* The 2026-11-29 Claude Code changes were reviewed and committed (281fbaa). The presentation
  work of 2026-12-09/10 is in commits 38ceb48 onward.

## 4. The exported logs (`ai-logs/`)

`ai-logs/INDEX.md` lists every exported session: tool, first and last record, model(s), CLI
version, number of messages and tool calls, and the SHA-256 of the raw file. There is one gzipped
JSONL per session, 8 sessions, about 11 MB in total. They were produced with

```powershell
python src/tools/export_ai_logs.py --codex <the six Codex files above> --claude <the two Claude Code files above> --out ai-logs
```

The script keeps messages, tool calls, tool outputs (truncated to 4,000 characters) and model
versions. It drops hidden reasoning and redacts keys, tokens, passwords and e-mail addresses. After
the export the files were checked: no API key, GitHub or Hugging Face token, private key or JWT
remains (1,483 values were replaced by `[REDACTED…]`); the remaining mentions of "password" /
"密码" are either instructions to read the HPC password from a local file (the password itself never
appears) or the fake passwords inside PrivacyLens benchmark cases.

Sessions from other machines (for example the explainer video made on a second computer, or any
assistant used by Yukun Wen) are not on this machine. Export them with the same script and add them
to `ai-logs/` and to the tables above.
