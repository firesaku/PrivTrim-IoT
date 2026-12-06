# Threat model

Condensed from `paper/sections/03_problem.tex` and `09_discussion.tex`. The paper is the
authoritative version. This page is the one-screen form the course repository minimum asks for.

## Setting

An operator holds long IoT device logs and asks a language model one question about one named
entity ("which persona id is stored for account ACCT-…?"). A prompt is the pair *(q, C)*: the
question and a log excerpt. Each case carries a set *V* of protected values: account handles,
contact e-mail addresses and phone numbers. In this benchmark every one of them is a synthetic
canary.

## Assets

The protected values *V* in the prompt. The alias map (value → `[ACCOUNT-A]` …) and its key
`PT_ALIAS_KEY` stay with the operator.

## Trust boundary

Only the prompt crosses: the rewritten question *q′*, the compressed context *P*, and the fixed
system message. The model process, and anything that logs, caches or inspects prompts after it,
is untrusted.

## Adversaries

| Adversary | Capability | In scope? |
| --- | --- | --- |
| A1: prompt observer (provider, log store, cache) | reads the complete prompt text and the model's answer | **yes**: the privacy claim is stated against A1 |
| A2: rank attacker | knows the *set* of true values in a case and the alias letters | yes, measured: `src/rank_attack.py`. With the keyed map, 19.1% hits vs a 20% chance rate |
| A3: cross-prompt linker | collects many prompts and links repeated aliases or attributes | no. Aliases are per prompt; the residual risk is stated as a boundary in the paper |
| A4: attribute-inference reader | infers facts that were never stated | no |
| A5: holder of the alias map, or a model that is manipulated | — | no |

## What counts as a leak

A protected value is exposed if any of the following holds on the **complete** model input
(system message + *q′* + *P*) or on the model output:

* its whole normalised form appears (`privcheck.exposure_basic`, full);
* any 6-character substring of its marker appears (8 for an e-mail), i.e. the fragment check;
* a paraphrase of it appears (`privcheck.identifying_reasons`): spelled-out digits, "at / dot"
  e-mail forms, reformatted phone numbers, the bare account marker, or a phone's own last four
  digits standing as a word.

Removal, output leak and task accuracy are reported separately, each with its denominator
(`results/reports/leak_breakdown.md`, `results/latency/`).

## Assumptions and limits

* *V* is supplied by the operator, who already holds it for redaction. Detection recall below
  100% is studied separately in `src/longctx/imperfect_detector.py`.
* The privacy result is a benchmark measurement on canary values. It is **not** a guarantee for
  arbitrary personal data in real logs, and the "≥95% removal" target in the contract is a
  benchmark target, not a guarantee.
* Restricted histories: the benchmark is single-turn. No earlier turns or conversation memory
  are sent, so there is no history channel to check. A multi-turn deployment would need the
  same check applied to every turn that is sent.
