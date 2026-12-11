# Research contract: PrivTrim-IoT (COSC 723, Group 13)

**Status:** approved by Prof. Davor Svetinovic on 2026-09-24 as a bounded COSC 723 project.
Team: Shijie Zeng (system, deterministic mechanism) and Yukun Wen (attacks, benchmark,
evaluation, reproducibility).

> This page is the final approved research contract, as submitted with the final deliverable;
> [`research-contract.pdf`](research-contract.pdf) is the same text as a PDF. It states the contract
> together with the conditions attached at approval, and maps each condition to the evidence in
> [`requirements-checklist.md`](requirements-checklist.md).

## Research question (as narrowed at approval)

> Under the same privacy rule and the same token budget, does preserving the linked IoT events,
> meaning the record block that ties the queried entity to its attribute, improve answers compared
> with compression that does not preserve the link?

The project does **not** claim that privacy-aware pruning or the combination of privacy and task
relevance is new: ALSA (KDD '25) already weighs privacy, context and task relevance together,
and CipherPrune (ICLR '25) prunes inside encrypted inference, which is a different setting.

## Hypothesis (directional)

With privacy rule, reader and budget held fixed, the arm that keeps the record block containing
the queried entity (`quad4`, DARK) scores higher F1 than the matched arm that protects only the
anchor line (`alias_budget_link`) and than redundancy-only compression (`alias_budget`).

## Definitions requested at approval

* **Linked events.** Lines of the log excerpt that belong to the same record block as a mention
  of the entity named in the question. Blocks are delimited by the record markers already
  present in the logs (`----- entry k -----`). For passages without markers, the fallback is the
  anchor sentence plus one sentence on each side. See [`method.md`](method.md), step 2.
* **Selection within the budget.** The budget is *B = round(r · n_C)* tokens, measured with the
  reader's tokenizer on the concatenated text, and it is never exceeded (a hard error otherwise).
  Linked units are kept first. The remaining budget is refilled with unlinked units in increasing
  lexical-redundancy order. If the linked set alone exceeds *B*, units are dropped in a fixed
  priority: refill, then non-anchor linked units, then anchor units. See
  [`method.md`](method.md), step 5.
* **When a useful link contains a forbidden fact.** Privacy takes priority. A linked unit that
  contains a protected value is kept only after every protected value in it is replaced by a
  keyed per-prompt alias, and the question is rewritten through the same map. An unlinked unit
  with a protected value is deleted. No arm ever sends a protected value to keep a link.

## Threat model

The adversary is a passive observer of the prompt (the LLM provider, its logs and caches). A rank
attacker who knows the value set is also measured; cross-prompt linking, attribute inference and
holders of the alias map are out of scope. Assets, trust assumptions, the leak definition, the
evidence and the residual risks are in [`threat-model.md`](threat-model.md).

## Baselines, controls and ablations

| Role | Arm |
| --- | --- |
| reference, no protection | `full` |
| **filtered full context** (reference requested at approval) | `alias`: every protected value aliased, nothing compressed |
| **same filter, matched budget** control | `alias_budget_link` (aliasing + anchor line only), `alias_budget` (aliasing + redundancy order) |
| **event-link ablation** | `quad4` vs `alias_budget_link`: the arms differ only in whether the linked block or only the anchor line survives |
| alias-vs-delete ablation | `quad4` vs `quad4_del` |
| published compressors | Quito-X, CPC, Provence, LLMLingua-2, DAC; mask + LLMLingua-2 (clean context, raw question); LexComp (2026) |

## Endpoints, reported separately with denominators

1. **Removal**: protected values absent from the complete input / injected values.
2. **Output leak**: answers containing a protected value (exact, fragment or paraphrase) / cases.
3. **Task accuracy**: F1 and EM / cases.
4. **Overhead**: filtering and compression time as part of total latency.

No harmonic mean or other combined score is used. The ≥95% removal target is a benchmark result
on canary values, not a general privacy guarantee.

## Ground truth

Deterministic and independent of the method: protected values are canaries injected by the case
generator (`src/longctx/build_longctx_cases.py`), and reference answers come from the simulator
records. No LLM judge is used.

## Fixed reader

Qwen2.5-7B-Instruct, local, fp16, greedy decoding, `max_new_tokens = 64`. Second reader:
Mistral-7B-Instruct-v0.3.

## Scope

In scope: single-turn questions naming one entity over IoT log excerpts, with synthetic canary
values. Out of scope: real personal data, multi-turn histories, attribute inference, adversaries
holding the alias map, encrypted inference, training.

## Safety, ethics, data and cost

* Data: public corpora with injected synthetic canaries only; no real personal data, home devices
  or accounts ([`threat-model.md`](threat-model.md) §9, `AGENTS.md`).
* Attacks run only against prompts we built; no deployed system is targeted, so nothing needs
  disclosure.
* Cost: one GPU at a time, on a local card or the university HPC ([`compute.md`](compute.md)); the
  experiment code under `src/` calls no paid model API.
* AI assistance is disclosed in [`ai-use.md`](ai-use.md); the assistants are never reader, judge or
  ground truth.

## Freeze

See [`freeze.md`](freeze.md).
