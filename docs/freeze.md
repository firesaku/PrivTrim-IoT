# Freeze record

The contract review asks to "freeze policies, labels, cases and code before final runs". The team
froze metrics, data and code at the contract's milestones (Weeks 8, 10 and 12) in its local working
copies; those freeze points were not pushed to GitHub as separate tags. This page records the frozen
state in the repository, with hashes and git dates, and the freeze point for the final package.

## 1. What the archived results were produced with

| Item | File | SHA-256 (2026-11-29) | Last change in git |
| --- | --- | --- | --- |
| cases, main set (112) | `data/longctx_cases.jsonl` | `7d37588016b4cb75bb267317ad75476fc75a1d280d01c6aab29fa65231531183` | 2026-10-16 (`627097a`) |
| cases, extension (2,728) | `data/longctx_max.jsonl.gz` | `4c74213d9152567d40a0f3260e877b0f5700c11ae839c7c0fed7c441bdd35e21` | 2026-10-27 (`98fa45e`) |
| all 20 benchmark files | `data/MANIFEST.sha256` | `sha256sum -c` → 20/20 OK on 2026-11-29 | — |
| labels | canaries and reference answers inside the case files above | covered by the case hashes | — |
| privacy policy / predicates | `src/longctx/privcheck.py` | existing predicates unchanged since 2026-11-04 (`4eadbfc`). `identifying_reasons` was **added** on 2026-11-29 and does not alter any earlier function | 2026-11-04 |
| routing policy | `src/longctx/v4_router.py` | `a5c2e3dea7f0cf40d441acfb8a43876273700fd68529a5c1175d9eb380c62793` | 2026-11-04 (`4eadbfc`) |
| harness | `src/longctx/e2e_quad.py` | `12704191d415981fa1746ee6bf31cf6e7ba5ab06b98286abbef88c2029fccd4c` | 2026-11-08 (`96e4317`) |
| alias key | `PT_ALIAS_KEY='rankfix-2026'` | set in every `slurm/*.slurm` that produced a reported number | — |

The main-set and extension per-case results were committed on 2026-11-02 (`results/percase/quad4`,
`extevfull_*`). The only later change to the harness, `96e4317` on 2026-11-08, added the
`canaries_eval` split and an undetected-target branch for the detector-recall experiment. Its
commit message states, and `reproduce.py` confirms, that both are no-ops when the new field is
absent, which is the case for every archived run. The front-end runs (`frontend_*`, 2026-11-09)
were produced after that change.

**Summary:** cases, labels and policies were frozen before the main runs. The code changed
afterwards only through guarded no-ops, and every later correctness fix is logged in §4.

## 2. Freeze point for the final package

After the 2026-11-29 changes are reviewed and committed, tag that commit and push the tag:

```powershell
git tag -a freeze-final-2026-11-29 -m "COSC 723 final freeze: cases, labels, policies, code"
```

```powershell
git push origin freeze-final-2026-11-29
```

From then on, record every correctness fix in the log below: date, commit, what changed, and
which numbers it moves.

## 3. Runs made after this freeze record

| Date | What | Code | Output |
| --- | --- | --- | --- |
| 2026-11-29 | separate removal / output-leak / accuracy report from the archived rows (CPU) | `src/analysis_quad4/leak_report.py` | `results/reports/leak_breakdown.{md,json}` |
| 2026-11-29 → 11-30 | latency (compress + reader) and complete-input leak check, 112 cases, local RTX A6000 (Windows, no FlashAttention). The first attempt slowed to minutes per prompt because the CUDA caching allocator grew to ~47 GB and spilled into host memory; `latency_and_input_check.py` now frees the cache after each timed generation (outside the timed region; outputs unchanged). Final runs: budget arms on all 112 cases (`main112.*`, F1 identical to the archive for every arm) and all 7 arms on the first 60 cases (`main112_fullctx.*`, from a run stopped when 18k-token uncompressed prompts took ~15 min each). Earlier partial files are kept as `main112_stopped*` and `main112_full_partial*` | `src/analysis_quad4/latency_and_input_check.py` | `results/latency/main112*` |
| 2026-11-30 | privacy-matched alias-vs-delete re-run: delete arms with the question passed through `privcheck.redact`, multi-entity cases only (the only cases whose question redaction changes: 40/112, 1,500/2,728), batch size 1, plus a `quad4` identity control. Main set: all 40 multi-entity cases. Extension: a seeded sample of 200 of the 1,500 (`--sample 200`, seed 20261015; identity control on the first 50), because the full 1,500 did not fit the local GPU time. The full-length `delete` arm was dropped after it stalled for 30 min on one 18,453-token prompt (host-memory spill, see the latency row) (22 of 40 cases done, kept in `main112_redactq_stopped_percase.jsonl`); the matched-budget delete arms `quad4_del` and `budget_cluster_link` were re-run | same, `--redact-question --kinds multi_entity`; `src/analysis_quad4/redactq_ablation.py` | `results/latency/*_redactq*`, `results/latency/redactq_ablation.{md,json}` |
| 2026-11-29 | complete-input leak check, 2,728 cases, CPU | same | `results/latency/ext2728_input*` |
| 2026-11-30 | privacy-matched re-runs, batch size 1: LongBench single-hop and two-hop (`quad4`, `quad4_del`, all 300 cases each; every question names a protected value), window granularity on the same seeded 200-case extension sample (`quad4_win_del`, identity control `quad4_win` on 50) | `latency_and_input_check.py --redact-question [--kinds multi_entity --sample N]`, `redactq_ablation.py` | `results/latency/publb_type{b,c}_redactq*`, `ext2728_win_redactq*`, `redactq_ablation.{md,json}` |
| 2026-11-30 | privacy-matched re-run on **all** 1,500 extension multi-entity cases, both delete arms (`quad4_del`, `quad4_win_del`), batch size 1; supersedes the 200-case sample, which is kept on disk | `latency_and_input_check.py --redact-question --kinds multi_entity`, `redactq_ablation.py` | `results/latency/ext1500_redactq*`, `ext1500_win_redactq*` |
| 2026-11-30 | distinct protected accounts kept in the DARK prompt, all multi-entity cases (CPU) | `src/analysis_quad4/entity_count.py` | `results/latency/entity_count.{md,json}` |

## 4. Correctness-fix log

| Date | Commit | Change | Numbers affected |
| --- | --- | --- | --- |
| 2026-12-11 | `8cb3c43` | four quoted numbers aligned with their source files: Quito-X interval upper bound +0.0304 (`results/diag/frontier.json`); DARK over alias-budget-link +0.1456; needle layout 99.8% same block, 43.6% different lines (`results/diag/structure.json`); DARK needle retention 100% (`results/diag/regimes.json`) | README, `docs/`, paper §VII–VIII; no result changes |
