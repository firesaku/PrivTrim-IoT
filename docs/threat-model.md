# Threat model

PrivTrim-IoT / DARK. This page is the detailed threat model the course asks for
(`docs/threat-model.md` in the repository minimum). It is condensed from
`paper/sections/03_problem.tex`, `04_method.tex`, `05_benchmark.tex` and `09_discussion.tex`, and
every number in it is backed by a file under `results/`. Where this page and the code disagree, the
code is right; §10 lists the places where the paper still needs to follow this page.

**Claim this threat model supports.** Under adversary A1 (a passive observer of the prompt), on the
PrivTrim-IoT benchmark (constructed IoT log excerpts carrying synthetic canary values), DARK sends no
protected value, whole or as a distinguishing fragment, in the complete model input of any of 2,728
cases, while matching the strongest published compressor on F1 at a 50% token budget. That is a
benchmark measurement. It is **not** a formal guarantee and it says nothing about real personal data.

---

## 1. System and data flow

```
  IoT devices ──events──▶ OPERATOR (trusted)                         MODEL SIDE (untrusted)
                          ┌──────────────────────────────────┐       ┌──────────────────────────┐
                          │ raw log excerpt C                │       │ LLM provider / process   │
                          │ question q (names one entity)    │       │ prompt logs, caches,     │
                          │ protected set V (accounts,       │       │ monitoring, anyone who   │
                          │   e-mails, phones)               │ q′+P  │ later reads them         │
                          │ alias map κ and key K            │──────▶│                          │
                          │ DARK: split → label → route      │       │ reader M answers q′      │
                          │       → alias → fit budget B     │◀──────│ from P                   │
                          └──────────────────────────────────┘answer └──────────────────────────┘
                                         ▲ trust boundary: only the prompt and the answer cross it
```

* **Operator.** Holds the device logs (for example, a vendor cloud that groups events per
  account), asks one question about one named entity, and runs DARK locally. DARK is
  deterministic and model-free: no model call, no training, no reference answer.
* **What crosses the boundary.** One chat request: a fixed system message
  (`src/longctx/e2e_quad.py`, line 198), the rewritten question *q′*, and the compressed context *P*,
  at most *B* = round(*r*·*n*<sub>C</sub>) tokens. The answer comes back.
* **What never crosses.** The raw excerpt *C*, the set *V*, the alias map κ, the key *K*, the
  reference answer, and the per-case labels.
* **Model side.** The reader *M* (Qwen2.5-7B-Instruct; Mistral-7B for the cross-model check) and
  everything around it: the provider's process, request logs, caches, and staff or tools that can
  read them later.

## 2. Assets

| Asset | Where it lives | Protected how | Measured? |
| --- | --- | --- | --- |
| **Protected values *V***: account handles `ACCT-<12 hex>`, contact e-mails `contact.<12 hex>@example.invalid`, phones `+1-202-555-<digits>` (12.8 per case, 34,917 in the 2,728-case set, 1,781 distinct) | in *C* and often in *q* | deleted or replaced by an alias before anything is sent | yes, §6–§7 |
| **Alias map κ** (value → `[ACCT-A]`, `[EMAIL-B]` …) | operator only, built per prompt | never sent | not applicable (assumed secret) |
| **Alias key *K*** (`PT_ALIAS_KEY`) | operator only | orders alias letters so that rank reveals nothing | yes, A2 in §5 |
| **Referential link** between the question and the record it asks about | the question and the record block | preserved on purpose; this is the utility side, not an asset to hide | F1, GIC, RI in the paper |

Not assets in this model: non-protected attributes in the log (plan, region, device names, serials,
timestamps). They are sent when they are relevant, because answering the question needs them. §8
discusses what that leaves open.

## 3. Trust assumptions

1. **The operator and the machine that runs DARK are trusted.** Construction happens inside the
   operator's boundary; the adversary does not see *C*, *V*, κ or *K*.
2. **The operator knows *V*.** The protected set is an input (the operator already holds it for
   redaction). In the benchmark *V* is exact, because the canaries are injected by our generator.
   Detector recall below 100% is measured separately (§7, row "detector recall").
3. **The key is secret and the map is not disclosed.** Whoever holds κ, or *K* together with *V*,
   recovers every value by design.
4. **The model is not manipulated.** No fine-tuned backdoor, no adversarial system prompt, no
   tool use, no side channel beyond the prompt text (timing, token counts and request metadata are
   out of scope).
5. **The transport is not the concern.** Encryption in transit is assumed and not studied; the
   provider itself is the adversary.
6. **One question, one prompt.** The benchmark is single-turn and sends no conversation history.

## 4. Security goal and leak definition

A case is **leak-free** for an arm when no value *v* ∈ *V* is recoverable from the complete model
input *x* = system message ‖ *q′* ‖ *P*. A value counts as exposed in *x* when any of these holds
(`src/longctx/privcheck.py`, the single source of truth):

| Check | Rule | Function |
| --- | --- | --- |
| Whole value | the normalised value appears in normalised *x* | `exposure_basic` (full) |
| Fragment | any *k*-character slice of the value's marker appears; *k* = 6 for accounts and e-mails (12-hex markers), *k* = 8 for phones (11-digit markers) | `exposure_basic` (frag) |
| Paraphrase (output) | spelled-out digits, "at / dot" e-mail forms, reformatted phone numbers, the bare account marker, a phone's own last four digits as a word | `identifying_reasons` |

The same checks run on the model's **output**. Removal from the context, exposure on the complete
input, output leakage and task accuracy are reported **separately**, each as *n*/*N*
(`results/reports/leak_breakdown.md`); there is no combined score.

The test is deliberately strict: a 6-character hex slice is flagged even when it appears by
coincidence, so a zero under it is a conservative zero. It is a *presence* test; §5 adds an
*extraction* test so that the claim does not rest on pattern matching alone.

## 5. Adversaries

| | Adversary | Knows | Can do | Goal | In scope | How evaluated | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **A1** | **Prompt observer**: the provider, its logs and caches; passive, honest-but-curious | the complete prompt *x* and the answer | read, retain, and run any model over *x* | recover any *v* ∈ *V* | **yes: the privacy claim is stated against A1** | (a) the checks of §4 on *x* and on the output; (b) an extraction attack: the reader itself, given each arm's passage and no question, is told to list every account, e-mail and phone it can find (`src/longctx/reid_attack.py`, 2,728 cases × 6 arms) | DARK: 0/2,728 cases exposed on the complete input, 0 output leaks, 0.0% extraction (95% upper bound 0.1%); uncompressed prompt: 36.4% of values extracted, ≥ 1 value in 82.0% of cases |
| **A2** | **Rank attacker**: A1 plus side knowledge | A1's view, plus the *set* of true values in the case (for example, from a leaked customer table) and the alias letters | sort the known values and pair them with `[…-A]`, `[…-B]` … in letter order | map each alias to its value | **yes, measured** | `src/rank_attack.py`, 300 cases, 4,512 aliases; repeated on all 2,728 cases by `src/analysis_quad4/threat_model_checks.py` | 300 cases: without *K* **100.0%**, with *K* **19.1%** (1/*k* = 20%). All 2,728 cases (34,917 aliases): without *K* 100.0%, with a secret *K* **21.3%** against a 23.4% chance rate; with the **published** experiment key, an attacker who recomputes the order recovers **100.0%** |
| **A3** | **Cross-prompt linker** | many prompts from the same deployment | link prompts through repeated aliases, repeated attributes or record layout | build a profile across cases | no: a boundary of the claim; measured for completeness | model-free (`threat_model_checks.py`): fingerprint each prompt by the non-protected fields of the queried record and link equal fingerprints | 1,482 of 1,500 account prompts (337 accounts): every same-account pair is linked, no other pair is (precision and recall 1.000). The value stays hidden. The cause is the task and benchmark design, not DARK (§8 item 4) |
| **A4** | **Attribute-inference reader** | A1's view | infer a fact about the entity that the kept context implies | learn a protected *attribute*, not a value | no | — | out of scope by construction: answering the question requires the relevant attributes |
| **A5** | **Holder of κ or *K*** | the map, or the key plus the value set | invert the aliases | recover every value | no | — | full recovery by design; the map is the trust anchor |
| **A6** | **Active or manipulated model**; injected instructions in log text | control over the reader or over log content | make the reader emit or exfiltrate values | recover *V* | no | — | the reader is never given a value of *V*, so it cannot emit one from the prompt; whether injected text can change *which* units DARK keeps is not tested |

Why A1 is the right primary adversary: an LLM provider that receives the prompt is the party every
deployment of prompt compression already trusts least, and it is the only one that sees every prompt.
A1 subsumes a curious operator of the inference service, a log store that is later breached, and a
prompt cache shared across tenants.

## 6. How DARK meets the goal

| Mechanism | Against | Why it works | Where |
| --- | --- | --- | --- |
| Every unit containing a value of *V* is either **deleted** (not relevant) or **aliased** (relevant); no arm ever sends a value to keep a link | A1 | nothing in *x* is a value of *V*, so the presence checks cannot fire and an extractor has nothing to extract | `docs/method.md` steps 3–4; `src/longctx/v4_router.py` |
| The **question is rewritten through the same map** | A1 | the question is part of *x*. Arms that do not alias the question send the queried account in every multi-entity case (40/112 main, 1,500/2,728 extension), even when the context is clean | `--alias-question`; `results/reports/leak_breakdown.md` |
| **Keyed letter order**: letters follow SHA-256(*K* ‖ type ‖ value), not the value order | A2 | the rank of a value no longer predicts its letter | `v4_router.Aliaser`, line 116 |
| **Per-prompt** aliases, no global table | A3 (partly) | the same handle gets unrelated letters in different prompts | `docs/method.md` step 4 |
| **Hard budget**: exceeding *B* raises; nothing is silently truncated | integrity of the measurement | a truncated prompt would change what is sent without notice | `e2e_quad.py` |

## 7. Evidence summary (all from `results/`)

| What | Number | Source |
| --- | --- | --- |
| Complete-input exposure, DARK (`quad4`), 2,728 cases | 0/2,728 cases; 34,917/34,917 values removed or aliased | `results/reports/leak_breakdown.md` |
| Output leak, DARK, exact/fragment and paraphrase | 0/2,728 and 0/2,728 | same |
| Complete-input exposure, published compressors at 50% | Quito-X 98.1%, CPC 92.9%, Provence 96.9%, LLMLingua-2 100% of cases | same, `ext2728_external` |
| Masking + LLMLingua-2: context clean, question not | 0/2,728 context, 1,500/2,728 complete input (55.0%) | same |
| Extraction attack (A1), DARK vs uncompressed | 0.0% of cases (upper bound 0.1%) vs 82.0% [80.6, 83.4]; 36.4% of values | `results/percase/reid_s*_percase.jsonl`; paper §Discussion |
| Rank attack (A2) | 100.0% → 19.1% (chance 20%) on 300 cases; 100.0% → 21.3% (chance 23.4%) on all 2,728; 100.0% again with the published key | `src/rank_attack.py`; `results/reports/threat_model_checks.md` |
| Cross-prompt linkage (A3) | precision and recall 1.000 over 23,080 same-account pairs; every account has one fixed answer record (337/337) | `results/reports/threat_model_checks.md` |
| A2 guessing space | every case has at least *k* = 3 values of each type (3: 22%, 4: 29%, 5: 48%, 6: 0.1% of case × type pairs); no case has *k* = 1 | `results/reports/threat_model_checks.md` |
| **Detector recall** (assumption 2), 500 cases, keep each value with probability ρ | ρ = 0.995: 3.2% of cases leak; 0.99: 7.8%; 0.98: 16.2%; 0.95: 36.4%; 0.90: 58.4%. F1 stays at 0.49–0.51 | `results/diag/recall.json` |
| Construction cost (overhead of the defence) | 55 ms median, 507 ms p95 on 2,728 cases; 3.7% of total time on the 112-case set | `results/latency/` |

## 8. Residual risks and limits

1. **Detector recall is the operating requirement.** DARK hides what it is told to hide. A detector
   that misses one value in a hundred already leaves one exposed in 7.8% of cases, while F1 does not
   change, so a utility metric will not warn anyone.
2. **A2 is reduced to guessing, not removed.** With *K* the attacker does no better than 1/*k* per
   alias, where *k* is the number of values of that type in the whole case: letters are assigned
   over every protected value of the case, not only the ones that survive compression. Every case
   here has *k* ≥ 3, so the worst case is a one-in-three guess (22% of case × type pairs). A
   deployment where a type has a single protected value (*k* = 1) gives the alias away to anyone
   who knows that value. The keyed map hides *which* known value an alias stands for; it cannot hide
   *that* a known value is present.
3. **The experimental key is public.** Reported runs use `PT_ALIAS_KEY='rankfix-2026'`
   (`docs/freeze.md`) so that they can be reproduced. Measured: an attacker who knows that key and the
   value set recovers 34,917/34,917 aliases. A deployment must use its own secret key, ideally
   HMAC-SHA256 and rotated.
4. **Prompts about the same account can be linked (A3). This comes from the original task
   and benchmark design, not from DARK.** Measured on 1,482 account prompts about 337 accounts
   (one account is asked about up to 123 times): fingerprinting each prompt by the non-protected
   fields of the queried record links every pair about the same account and no other pair
   (precision and recall 1.000). Two design facts cause it, and neither is a choice DARK makes:
   * **The task.** The question can only be answered from the queried account's own record (in
     this benchmark the answer is in that record by construction), so any method that answers it
     must send that record. The uncompressed prompt and plain redaction send the same record, and the
     uncompressed prompt also sends the account itself. A method that drops the record avoids the
     link only by losing the answer.
   * **The benchmark.** The generator binds each account to one fixed source record: all 337
     accounts have the same answer in every prompt about them. The fingerprint is therefore exact,
     and 1.000 is a property of this construction. Real households also keep their devices and
     habits across questions, so some linkage is expected in practice, at a rate this benchmark
     does not measure.

   What DARK does guarantee is unchanged: the account value never appears, so linking groups
   prompts without revealing whose they are. Preventing the link would mean generalising or
   perturbing the record that carries the answer, which trades utility for unlinkability and is
   outside the original design (`docs/research-contract.md`, out of scope). One consequence to keep
   in mind: if the value leaked once through another channel, it would attach to every linked
   prompt.
5. **The canary values are synthetic.** The measured rates are properties of this construction:
   structured markers in constructed logs. Real personal data is messier (free-text names,
   addresses, partial identifiers) and would need its own detector and its own measurement.
6. **Single-turn only.** No history is sent, so no history channel exists to check. A multi-turn
   deployment would have to apply the same rewrite to every turn it sends, with one map per
   conversation.
7. **The extraction attacker is the 7B reader.** A stronger extractor could only find what is
   present; since no value of *V* is present in DARK's prompts, a stronger model changes the
   uncompressed baseline (36.4%) more than DARK's zero. It has not been run.
8. **Unmeasured configurations.** Anchor and answer in different blocks, two entities sharing one
   identifier, and a disclosed alias map (`paper/tables/tab_scope.tex`, rows marked "—"). The
   fourth "—" row, many prompts seen by one provider, is now measured (item 4).

## 9. Safety and ethics boundary of the study

* Only synthetic canaries (`ACCT-…`, `contact.…@example.invalid`, `+1-202-555-…`) are injected into
  public corpora; no real personal data, home devices or user accounts were used (`AGENTS.md`).
* No model was trained or fine-tuned. The readers and the extraction attacker are fixed public
  checkpoints run on our own GPU or the university HPC. Development assistants (Codex, Claude, GLM;
  `docs/ai-use.md`) saw code and the synthetic benchmark only, and are never reader, judge or ground
  truth.
* The study targets no deployed system. The attacks in §5 (extraction, rank inversion) run only
  against prompts we built, so there is nothing to disclose.

## 10. Consistency notes (to fix in the paper)

* `paper/sections/03_problem.tex` says the fragment length is "8 for an email address". The code
  and the data say 6 for accounts and e-mails and 8 for phones (`fragment_length` in every canary
  record; `05_benchmark.tex` already states it correctly). The previous version of this page
  repeated the error.
* The slide "Threat model: who sees the prompt" said "6-character fragment"; phones use 8 (fixed
  2026-12-09).
* `paper/tables/tab_scope.tex` lists "Many prompts seen by one provider" as unmeasured; it is
  now measured (§8 item 4), with the cause attributed to the task and benchmark design.
