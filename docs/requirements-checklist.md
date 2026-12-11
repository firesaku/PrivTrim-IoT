# Requirements checklist: contract review of 2026-09-24

Each condition from Prof. Svetinovic's approval e-mail, where the evidence for it is, and its
status. ✅ done · ⚠️ done with a stated limitation · ⏳ needs a student or more compute.

## Research framing

| Condition | Evidence | Status |
| --- | --- | --- |
| Narrow the claim to: does preserving linked IoT events improve answers under the same privacy rule and token budget? | `docs/research-contract.md` (research question, hypothesis); the event-link ablation `quad4` vs `alias_budget_link` | ✅ |
| Do not claim that privacy-aware pruning is new; position against ALSA and CipherPrune | `paper/sections/02_related_work.tex` (new ALSA and CipherPrune paragraphs), `paper/refs.bib` | ✅ |
| Document what makes events linked | `docs/research-contract.md` §Definitions, `docs/method.md` step 2 | ✅ |
| Document how linked events are selected within the budget | `docs/research-contract.md` §Definitions, `docs/method.md` step 5 | ✅ |
| Document what happens when a useful link contains a forbidden fact; privacy first | `docs/research-contract.md` §Definitions: linked units are kept only after aliasing, and no arm ever sends a value to keep a link | ✅ |

## Privacy measurement

| Condition | Evidence | Status |
| --- | --- | --- |
| Independent simulator labels | canaries and reference answers come from the case generator; no LLM judge (`docs/research-contract.md` §Ground truth) | ✅ |
| Check the complete model input for forbidden facts | `src/analysis_quad4/latency_and_input_check.py`: system message + question + context, per value, `results/latency/` | ✅ |
| … and the output | archived `out_leak_value` plus a paraphrase re-check: `src/analysis_quad4/leak_report.py` → `results/reports/leak_breakdown.md` | ✅ |
| … including paraphrases | `privcheck.identifying_reasons` (spelled-out digits, "at/dot" e-mails, reformatted phones, bare markers, last four digits as a word), with 5 new unit tests | ✅ |
| … including restricted histories | the benchmark is single-turn and sends no history, so there is no channel to check; stated as a limit in `docs/threat-model.md` | ⚠️ |
| 95% removal is a benchmark result, not a guarantee | `docs/threat-model.md`, `docs/research-contract.md`, `05_benchmark.tex`; intro wording changed from "privacy guarantee" to "privacy rule" | ✅ |
| Report removal, output leaks and task accuracy separately, with denominators; no harmonic mean | `results/reports/leak_breakdown.md` (every rate as n/N), `results/latency/*.md`; the paper uses no combined score | ✅ |

**Correction found while doing this (2026-11-29).** The paper defines leakage on question +
context, but the archived leak counts covered the context only. Arms that do not alias the question
(`delete`, `quad4_del`, `budget_cluster(_link)`, and every published method, mask + LLMLingua-2
included) send the queried account in the question in every multi-entity case: 40/112 on the main
set and 1,500/2,728 on the extension. Corrected in `tab_main`, `tab_external`, `07_results.tex`,
the intro figure caption, `README.md` and `docs/results.md`. The headline comparison is
unchanged: the nearest arm that is leak-free on the complete prompt was and remains
`alias_budget_link` (DARK +0.1456 [+0.1253, +0.1662]). The alias-vs-delete ablation is now run
privacy-matched: `results/latency/*_redactq*` re-runs the delete arms with the question redacted.

**Second correction (2026-11-30): the alias-vs-delete result under a matched privacy rule.** With the
delete arm's question redacted too (`src/analysis_quad4/redactq_ablation.py`, identity control
reproduces archived DARK on 739/740 re-run cases), the alias advantage disappears on our own
benchmark, and a uniform placeholder does slightly better: main multi-entity −0.050
[−0.150, +0.025] (n.s.); all 1,500 extension multi-entity cases −0.0206 [−0.0379, −0.0046]; all
2,728 cases −0.0118 (block) and −0.0076 (window). The block effect is +0.079/+0.084 under the
matched rule (+0.124/+0.127 on needle). It remains on LongBench single-hop +0.794 [+0.741, +0.842] and
two-hop +0.574 [+0.513, +0.637]. `src/analysis_quad4/entity_count.py` explains why: DARK keeps one
protected account in every multi-entity prompt of ours (40/40, 1,500/1,500) and 3–5 in every
LongBench prompt (300/300 each). The paper (abstract, intro, §Analysis `sec:matched`,
`tab_ablation_alias`, `tab_factorial`, `tab_ri` caption, conclusion) now says the region carries
the result on our benchmark and aliasing is decisive only when several protected entities
survive. The headline event-link comparison (`quad4` vs `alias_budget_link`, +0.1456) is unaffected.

## Controls and ablations

| Condition | Evidence | Status |
| --- | --- | --- |
| Same-filter, matched-budget control | `alias_budget_link`, `alias_budget` (same aliasing, same *B*) | ✅ |
| Event-link ablation | `quad4` vs `alias_budget_link`: +0.2147 [+0.1224, +0.3085] on 112 cases, +0.1456 on 2,728 | ✅ |
| Filtered full context as a reference | `alias`: aliased, uncompressed, 0.6475 on 112 cases | ✅ |
| Filtering/compression time as part of total latency | `results/latency/main112.md` (budget arms, all 112 cases: DARK construction 45 ms median vs reader 1.77 s, 3.7% of total; F1 identical to the archive), `results/latency/main112_fullctx.md` (all 7 arms incl. the uncompressed reference, first 60 cases: total 0.96 s DARK vs 2.79 s full), `results/latency/ext2728_input.md` (construction only, 2,728 cases: 55 ms median, 507 ms p95); `09_discussion.tex` §Cost | ⚠️ the uncompressed prompts (up to 18.5k tokens) do not fit the local card without FlashAttention, so the full-context reader is timed on 60/112 cases |

## Process

| Condition | Evidence | Status |
| --- | --- | --- |
| Freeze policies, labels, cases and code before final runs | `docs/freeze.md`: hashes, git dates, and an honest note that the freeze was reconstructed rather than declared in advance. The tag command is given there | ⚠️ tag to be created by a student after review |
| Held-out event patterns (publication stage) | not done: the main and extension sets share question templates (stated in `05_benchmark.tex`); the LongBench variants and the two paraphrase sets are the only out-of-template checks so far | ⏳ |
| Additional token budgets (publication stage) | r = 0.05 … 0.90 already run (`tab_budget`, `xbud_*`, `budget_dark_*`) | ✅ |
| Related work: privacy-aware IoT filtering and prompt compression | `02_related_work.tex` §Prompt compression, §IoT logs, plus ALSA / CipherPrune | ✅ |

## Submission package

| Condition | Evidence | Status |
| --- | --- | --- |
| Running system on GitHub, with access for the instructor | repository `firesaku/PrivTrim-IoT` is public | ✅ the instructor confirmed that no collaborator invitation is needed (2026-12-09) |
| Full development and commit history | 170 commits (2026-12-11); iterations kept (`e2e*.py`, `e2e_longctx_r*.py`, `archive/manuscript-v0/`, `results/logs/` with failures) | ✅ |
| All AI tools, model versions, techniques, prompts, conversations, outputs | `docs/ai-use.md` (tools, models, sessions); redacted session logs in `ai-logs/` (6 Codex, 2 Claude Code), exported with `src/tools/export_ai_logs.py` | ✅ committed 2026-12-10 |
| Generated code and your revisions | git history; `docs/ai-use.md` §3 | ✅ |
| Dependencies, configuration | `requirements.txt`, `slurm/` templates, `docs/compute.md`, `PT_ALIAS_KEY` in `docs/freeze.md` | ✅ |
| Tests | `tests/`: 39 unit tests, all passing (2026-11-29); `reproduce.py` all PASS | ✅ |
| Data, results | `data/` (MANIFEST verified 20/20), `results/` | ✅ |
| Setup, run and reproduction instructions | `README.md`, `docs/reproduction.md`, `docs/evaluation.md`, `AGENTS.md` | ✅ |
| Exclude credentials and secrets | `.gitignore`; `AGENTS.md` rules; the export script redacts secrets | ✅ check `git diff --cached` before each push |
| Course repository minimum: `docs/research-contract.md`, `docs/threat-model.md`, `AGENTS.md` | added 2026-11-29; threat model expanded 2026-12-09 (assets, trust assumptions, six adversaries, evidence, residual risks, safety) | ✅ approved contract PDF: `docs/research-contract.pdf` (2026-12-11) |

## Final submission (announcement of 2026-12-09, due Fri 11 December 2026, 11:59 PM UAE)

Both members upload the same files. Two-member team; the instructor confirmed that a report may be
submitted, in IEEE S&P format.

| Item | Where | Status |
| --- | --- | --- |
| Optional evidence package in `evidence/` | `evidence/README.md`: every slide claim mapped to the paper table and the data/results files in the repository | ✅ 2026-12-11 |
| Presentation 3 slides as PDF, `COSC723_P3_PrivTrim-IoT_<LastNames>.pdf` (+ optional PPTX, demo link or run note) | `final-pre/COSC723_P3_PrivTrim-IoT_Wen_Zeng.pdf` (28 slides, exported from `final-pre/PPT/DARK_PrivTrim_talk_v2.pptx` in PowerPoint); demo: `final-pre/WebDeck/` and `final-pre/Dashboard/` (run notes in `final-pre/WebDeck/README.md`), explainer video `final-pre/Video/out/master.mp4` | ✅ 2026-12-11 |
| Slides cover research question, threat model, system design, evaluation against baselines, results, limitations | deck v2: research question 5–6, threat model 8, system design 9–14, baselines 16–17, results 18–20, limitations 21–23. The Dashboard uses the same numbers and title page | ✅ |
| ZIP `COSC723_Final_PrivTrim-IoT_Wen_Zeng.zip` | built outside the repository, after the final commit | ⏳ each member uploads the same ZIP |
| ① `project.bundle` (`git bundle create project.bundle --all`) | outside the repository | ⏳ after the final commit (pack ≈ 155 MB) |
| ② `submission.txt`: names and IDs, repository URL, `git rev-parse HEAD`, instructor access | kept outside the repository, because it records the final hash. IDs: Yukun Wen 100069961, Shijie Zeng 100065732; mentions `evidence/` | ⏳ final hash after the final commit |
| ③ approved research contract (PDF) | `docs/research-contract.pdf` (the approved one-page Group 13 contract); the approval e-mail of 2026-09-24 goes in the ZIP only | ✅ |
| ④ AI-use record | `docs/ai-use.md`, `ai-logs/` (in the repository, so also in the bundle) | ✅ |
| ⑤ slides PDF (same file as above) | `final-pre/COSC723_P3_PrivTrim-IoT_Wen_Zeng.pdf` | ✅ |
| ⑥ report, IEEE S&P format, PDF + LaTeX source | `paper/main.pdf` + `paper/main.tex`, `paper/sections/`, `paper/tables/` (IEEEtran conference, 31 pages, rebuilt 2026-12-11) | ⚠️ not required: the approval e-mail (2026-09-24) says a two-person team does not need the separate report; included as an optional extra |
| No secrets in the repository or its history | full-history scan 2026-12-09, repeated 2026-12-11 over every blob (4,520, gzip logs included): no API keys, tokens or private keys. Hits are synthetic test data (fake passwords, truncated sample keys, `@gmail.com` addresses in generated logs) and code that reads a password from an environment variable | ✅ |
| Large files | largest blobs: PPTX 23 MB, video 21 MB, `data/longctx_max.jsonl.gz` 14 MB | ✅ keep, unless the ZIP exceeds the Blackboard limit |

