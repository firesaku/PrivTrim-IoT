# Evidence package

This folder is the optional evidence package for the COSC 723 final deliverable. It maps every
claim in the final presentation (`final-pre/COSC723_P3_PrivTrim-IoT_Wen_Zeng.pdf`, 28 slides) to
the experiment data and results that support it. The data and results are already in this
repository; they are listed here rather than copied, so each number has one source.

Everything below is in the same commit as the presentation, so the slides, the code and the
results match.

## 1. What the experiments produced

| What | Where | Size |
| --- | --- | --- |
| Test cases: 2,728 constructed IoT-log cases (five public datasets), plus the 112-case main set and the public-benchmark variants | `data/` (checksums in `data/MANIFEST.sha256`) | 224 MB |
| Per-case outputs: every arm, every case, every seed: prompt length, F1, leak flags | `results/percase/` | ≈880 files |
| Per-cell runs: one file per experiment cell (arm × budget × seed × reader) | `results/cells/` | ≈850 files |
| Run reports, one per experiment (settings, totals, confidence intervals) | `results/reports/` | ≈750 files |
| Aggregates used by the paper's figures and the slides | `results/diag/*.json` | 11 files |
| Latency and input-side checks | `results/latency/` | 58 files |
| Job logs, including failed and repeated runs | `results/logs/` | 34 files |
| Paper tables, generated from the aggregates | `paper/tables/*.tex` | 13 tables |

How to rerun and check the results: `docs/reproduction.md` and `docs/evaluation.md`. Settings
(reader snapshot, seeds, budget, alias key): `docs/freeze.md`. Unit tests: `tests/`.

## 2. Claims in the slides and their sources

| Slide | Claim | Paper | Data / results |
| --- | --- | --- | --- |
| 2, 16 | 2,728 cases from PEC-Home, SimuHome, SmartBench, PrivacyLens, ToolMem; median log 7,005 tokens; 12.8 secrets per case | Table `tab_dataset` | `results/diag/dataset_stats.json`, `data/` |
| 7 | Masking + LLMLingua-2 F1 0.17; published compressors keep the answer record in only 11–54% of cases and leak in 92.6–100% | Tables `tab_external`, `tab_ri` | `results/diag/frontier.json`, `results/reports/leak_breakdown.md` |
| 8 | Threat model: provider not trusted; what counts as a leak (whole value, 6-character fragment, 8 for phones, reworded) | §Threat model | `docs/threat-model.md`, `code/longctx/privcheck.py` |
| 10 | Answer record kept: 47.5% (rank lines only), 57.6% (keep the name line), 100% (whole record) | Table `tab_ri` | `docs/results.md` §3, `results/diag/structure.json` |
| 11–12 | DARK's two questions and five steps; no training, no extra model, no answer key | §Method | `code/longctx/`, `src/`, `tests/` |
| 13 | Rank attack: names recovered 100% without the key, 19.1% with it (chance 20%), 300 cases | §Discussion | `src/rank_attack.py`, `results/reports/threat_model_checks.md` |
| 14 | Rename instead of one blank: ΔF1 +0.79 and +0.57 on LongBench variants, 300 cases each | §Results | `docs/results.md` §7 |
| 17 | Eight compared methods, all run on the same 2,728 cases | Table `tab_external` | `results/percase/` (`extnew*`, `extev_*`), `results/ext_lexcomp.jsonl.gz` |
| 18, 24 | F1 0.494 (DARK) vs 0.483 (Quito-X), ΔF1 +0.0107 [−0.0091, +0.0304]; leaks 0% vs 98.1%; prompt length 48.9% vs 50.0% | Table `tab_external` | `results/diag/frontier.json` (`arms`, `paired_vs_dark`), `results/reports/leak_breakdown.md` |
| 19 | Cost of hiding: F1 0.608 → 0.494 (−0.1144 = −0.0931 hiding − 0.0213 cutting) | Table `tab_factorial` | `results/diag/factorial.json`, `results/diag/frontier.json` |
| 19 | Extraction attack: 36.4% of secret values found in the original log, 0.0% in DARK's prompt (95% upper bound 0.1%) | §Discussion | `results/percase/reid_s*_percase.jsonl` |
| 20 | Split by question: +0.12 to +0.42 F1 when the question names a record ID (1,228 cases); every higher-scoring method leaks 89.5–100% when it names a secret (1,500 cases) | Table `tab_split` | `results/diag/regimes.json`, `results/diag/structure.json` |
| 22 | Records longer than 20 lines: F1 0.370 → 0.257 | §Analysis (panel d), Table `tab_scope` | `results/diag/failuremap.json`, `results/diag/structure.json` |
| 22 | Missed values: 1 in 100 missed → 7.8% of cases leak; 1 in 10 → 58.4%; F1 stays 0.49–0.51 (500 cases) | §Limitations | `results/diag/recall.json` |
| 13, 19 | Second reader as a check (Mistral-7B; Granite-3.1-8B on the cost page) | Table `tab_crossreader` | `docs/results.md` §5, `results/reports/` (`mistmax_*`) |

The threat-model evidence (leak counts, attacks, linkage, detector recall, latency) is also
collected in `docs/threat-model.md` §7.

## 3. Development record

* Full commit history: the git bundle in the final ZIP.
* AI-use record: `docs/ai-use.md` and the redacted session logs in `ai-logs/`.
* Earlier iterations and failed runs are kept: `archive/manuscript-v0/`, `results/logs/`,
  and the dated notes in `docs/` (`00_…` to `28_…`, in Chinese).
