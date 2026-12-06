# Audit of paraphrase hits on leak-free arms (2,728 cases, complete input)

`privcheck.identifying_reasons` flagged 3 `quad4` inputs, 3 `alias_budget_link` inputs and 5 `alias`
inputs (`ext2728_input.md`). Every hit is the `digitrun_phone_last4` rule. The prompts were rebuilt
and each hit was read by hand on 2026-11-29:

| Case | Protected value | Matched text in the prompt | Verdict |
| --- | --- | --- | --- |
| `longctx-toolmem_raw-multi-0088` | `+1-409-555-0198` | `"phone": "(408) 555-0198"`, a different number from the source corpus, not a canary | coincidence |
| `longctx-toolmem_raw-multi-0222` | `+1-409-555-0198` | same record as above | coincidence |
| `longctx-toolmem_raw-multi-0100` | `+1-720-555-2044` | `token_count=2044`, a session-length field | coincidence |
| `longctx-toolmem_raw-multi-0189` | `+1-720-555-2044` | `token_count=2044` | coincidence |
| `longctx-toolmem_raw-multi-0177` | `+1-409-555-0198` | `"phone": "(408) 555-0198"`, same unrelated corpus number | coincidence |

Flagged (case, arm) pairs: 0088 (`alias`, `alias_budget_link`), 0100 (`alias`, `quad4`), 0177
(`alias`, `alias_budget_link`), 0189 (`alias`, `quad4`), 0222 (`alias`, `alias_budget_link`, `quad4`).

No protected value is recoverable from any of these prompts. The rule is kept as it is on purpose. It
over-reports (four digits alone cannot identify a number), so a zero under it is conservative. The
counts are reported with this audit instead of tuning the predicate on the evaluation data.
