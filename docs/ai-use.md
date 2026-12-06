# AI tool use

The 2026-09-24 contract review asks the submission to include "all AI tools, model versions,
techniques, prompts, conversations and outputs, generated code and your revisions". This page is
the record. It lists what was used and where the evidence lives. Section 4 covers what is still to
be exported.

## 1. Tools and model versions

| Tool | Model id(s) | Version | Period | Used for |
| --- | --- | --- | --- | --- |
| OpenAI Codex CLI | `gpt-6-astra`, `gpt-6.1-sol` | CLI 0.154.0-alpha.6.2 → 0.169.0-alpha.11.1 | 2026-09-18 → 2026-11-24 | from the thread titles and the working directories it created: project analysis, HPC packaging and job scripts (`privtrim-hpc-*`, `privtrim-package-*`), result review (`privtrim-review-*`), fixes (`privtrim-fix-v2-*`), checks of baseline models. **A student must confirm the full scope from the exported logs.** |
| Claude Code (desktop app) | `claude-opus-5-5` | — | 2026-11-29 | gap check against the contract review; `src/analysis_quad4/leak_report.py`, `src/analysis_quad4/latency_and_input_check.py`, `privcheck.identifying_reasons` and its tests, `src/tools/export_ai_logs.py`; the course docs (`docs/research-contract.md`, `docs/threat-model.md`, `docs/requirements-checklist.md`, `docs/freeze.md`, this page, `AGENTS.md`); the ALSA / CipherPrune paragraphs in `paper/sections/02_related_work.tex` |

The model and CLI versions were taken from the `turn_context` / `session_meta` records of each
session file, not from memory.

**The reader under test is separate from the development assistants.** The reader is a fixed local
Qwen2.5-7B-Instruct (snapshot `a09a35458c702b33eeacc393d103063234e8bc28`), fp16, greedy decoding,
with Mistral-7B-Instruct-v0.3 as the cross-model check. No development assistant ever acts as a
reader, a judge or a source of ground truth. Ground truth is the injected canary value and the
reference answer written by the case generator, and both are deterministic.

## 2. Sessions that touched this project

Codex sessions whose transcript mentions PrivTrim (local files under `~/.codex/sessions/`):

| Session start | Thread | Model(s) | Size |
| --- | --- | --- | ---: |
| 2026-09-18 13:42 | 推进 Hulu-Med-7B 切片压缩 (mixed with another project) | gpt-6-astra | 613 MB |
| 2026-09-19 15:41 | — | gpt-6-astra, gpt-6.1-sol | 154 MB |
| 2026-09-28 09:12 | — | gpt-6-astra | 2.5 MB |
| 2026-09-28 10:26 | — | gpt-6-astra | 77 MB |
| 2026-09-30 16:42 | — | gpt-6-astra, gpt-6.1-sol | 62 MB |
| 2026-10-05 10:09 | 核对 Token Compression Top 5 模型 | gpt-6.1-sol | 7.6 MB |
| 2026-11-19 14:39 | — | gpt-6.1-sol | 33 MB |

Working directories that Codex created for this project are under `D:\CodexData\tmp\`
(`privtrim-hpc-20261005`, `privtrim-package-20261013`, `privtrim-madar-20261013`,
`privtrim-review-20261015`, `privtrim-fix-v2-20261016`) and `D:\CodexData\projects\PrivTrim-IoT`.

Claude Code: session `21c6987f-90d3-41c3-b428-fab348c31c9d` (2026-11-29), stored under
`~/.claude/projects/D--Shijie-Zeng-Python-CyberSec/`.

## 3. Generated code and revisions

* Git history is the revision record. Commits from 2026-09-24 to 2026-10-17 are signed
  `Shijie Zeng`, commits from 2026-10-25 onward are signed `Yukun Wen`, and `docs/status.md`
  explains the identity corrections. AI-written code was committed by the student who ran the
  session, after review.
* The lab notebook (`docs/00_执行摘要.md` … `docs/28_…`) records each idea, the check that
  validated or rejected it, and the failures (`03_失败与不确定.md`, `07_代码复核与审计.md`).
  Several of those failures were bugs in AI-written code that a later check caught. One example
  is the digit-chunk false positives documented in `src/longctx/privcheck.py`
  (`legacy_b1_reasons`).
* The changes made on 2026-11-29 with Claude Code are listed in the table in section 1. They
  are uncommitted until a student reviews them.

## 4. Still to do before submission (needs a student)

The raw session files are not in the repository. They are large, two of them mix other projects,
and they can contain credentials. Export a redacted copy for review:

```powershell
python src/tools/export_ai_logs.py --codex (Get-ChildItem ~/.codex/sessions -Recurse -Filter *.jsonl | Select-String -List -Pattern privtrim | ForEach-Object Path) --claude "$HOME/.claude/projects/D--Shijie-Zeng-Python-CyberSec/21c6987f-90d3-41c3-b428-fab348c31c9d.jsonl" --out ai-logs
```

The script keeps messages, tool calls, truncated tool outputs and model versions. It drops hidden
reasoning and redacts keys, tokens, passwords and e-mail addresses. Read `ai-logs/INDEX.md` and
spot-check the files before committing `ai-logs/`. The two largest sessions may also need to be
cut down to their PrivTrim turns. Yukun's sessions, if any were on another machine, need the same
treatment.
