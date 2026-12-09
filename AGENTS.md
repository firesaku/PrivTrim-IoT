# AGENTS.md: rules for AI coding assistants in this repository

Read this before changing anything. It applies to Codex, Claude Code and any other assistant.

## Scope

PrivTrim-IoT: model-free, anchor-preserving compression of IoT log prompts with protected
values aliased (DARK). The research question and the conditions of approval are in
`docs/research-contract.md`. The threat model is in `docs/threat-model.md`.

## Safety and data rules

* Only synthetic canary values (`ACCT-…`, `contact.…@example.invalid`, `+1-202-555-…`) may
  appear in data, prompts or tests. Never add real personal data, device logs from real homes,
  or credentials.
* Never commit secrets: model tokens, API keys, `.env`, HPC passwords, `~/.codex/auth.json`.
  `.gitignore` covers the common cases; check `git diff --cached` anyway.
* The development assistant is never the reader, judge or ground truth of an experiment. The
  reader is the fixed local Qwen2.5-7B-Instruct (Mistral-7B for the cross-model check).
* Do not store hidden chain-of-thought. Session exports go through
  `src/tools/export_ai_logs.py`.

## Invariants: do not break

* `src/longctx/privcheck.py` is the single source of truth for the leak predicates. Do not copy
  them elsewhere. Do not change the semantics of an existing predicate, because historical
  numbers depend on it. Add a new function instead (as `identifying_reasons` did).
* `src/longctx/e2e_quad.py` is pinned by hash in `docs/freeze.md`. Do **not** run
  `src/analysis_quad4/make_e2e_quad.py`: it overwrites the harness in place (it has no
  dry-run flag and ignores `--help`), and it has been out of sync since 2026-11-08.
* Budget arms must never exceed *B*. The harness raises; never switch it to truncation.
* After the freeze (`docs/freeze.md`), change frozen code, cases, labels or policies only for a
  documented correctness fix, and record the fix there.

## Test commands (CPU, no model)

```bash
python -m unittest discover -s tests -v          # predicate and router tests
python src/analysis_quad4/reproduce.py           # re-derive every reported number -> all PASS
python src/analysis_quad4/validate_fallback.py   # routing / budget / leakage, model-free
python src/analysis_quad4/leak_report.py         # removal / output leak / accuracy, separately
python src/analysis_quad4/threat_model_checks.py # rank attacker (A2) and cross-prompt linkage (A3)
```

## Forbidden actions

* Pushing, force-pushing, rewriting history or changing repository settings without a
  student's explicit instruction.
* Submitting Slurm jobs. The files in `slurm/` are templates.
* Downloading model weights or datasets without approval.
* Editing files in `results/percase/`. They are the archived evidence.
