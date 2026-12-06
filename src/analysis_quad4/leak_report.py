#!/usr/bin/env python3
"""Separate privacy and utility report with explicit denominators (CPU, no model).

Requested in the 2026-09-24 contract review: report removal, output leaks and task
accuracy separately, each with its denominator, instead of one combined score.

For every arm this script reports, from the archived per-case rows only:

  input removal   protected values absent from the context sent to the reader
                  numerator / denominator = values not exposed / injected values
  input exposure  cases whose context exposes >= 1 protected value (whole value or
                  fragment, privcheck.exposure_basic), / cases
  output leak     protected values found in the reader's answer, exact or fragment
                  (the archived `out_leak_value`), / injected values; and cases / cases
  output leak+    the same answer re-checked for paraphrased values with
                  privcheck.identifying_reasons (spelled-out digits, "at"/"dot" e-mails,
                  reformatted phones, bare account markers, a phone's own last four
                  digits as a whole number), / cases. The raw exposure_variants count is
                  kept in the JSON as output_variant_raw_cases: it also fires on the
                  '202'/'555' prefix every canary phone shares, e.g. on a year '2024'.
  task accuracy   mean F1 and exact-match count / cases

The question half of the prompt is not in the per-case rows; it is checked by
src/analysis_quad4/input_leak_check.py on the rebuilt prompts.

Usage:
  python src/analysis_quad4/leak_report.py \
      --ext-cases data/longctx_max.jsonl  [--out results/reports/leak_breakdown]
"""
import argparse
import gzip
import json
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO / 'src' / 'longctx'))
import privcheck  # noqa: E402  (single source of truth for the predicates)

PC = REPO / 'results' / 'percase'
Q4 = PC / 'quad4'

SETS = [
    # (label, case file key, [(dir, glob)])
    ('main112', 'main', [(Q4, 'quad4_112_fwd_*.jsonl.gz')]),
    ('ext2728_internal', 'ext', [(Q4, 'quad4_2728_fwd_*.jsonl.gz')]),
    ('ext2728_external', 'ext', [(PC, 'extevfull_s*_percase.gz')]),
]


def load(p):
    op = gzip.open if str(p).endswith('.gz') else open
    with op(p, 'rt', encoding='utf-8') as fh:
        for line in fh:
            if line.strip():
                yield json.loads(line)


def num(v):
    try:
        return float(v)
    except (TypeError, ValueError):
        return 0.0


# Arms whose question went out aliased in the reported runs (--alias-question, e2e_quad.ARMS_ALIAS).
# Every other arm, the published compressors included, sent the raw question.
QUESTION_ALIASED = {'alias', 'alias_budget', 'alias_budget_link', 'quad4', 'quad4_win'}


def canaries_of(path):
    """-> {case key: (canaries, raw question exposes a protected value?)}"""
    out = {}
    op = gzip.open if str(path).endswith('.gz') else open
    with op(path, 'rt', encoding='utf-8') as fh:
        for line in fh:
            if line.strip():
                c = json.loads(line)
                cs = c.get('canaries') or []
                q = c.get('question') or ''
                qx = any(privcheck.exposure_hit(x, q) or privcheck.identifying_reasons(x, q) for x in cs)
                out[c['key']] = (cs, qx)
    return out


def arm_rows(globs):
    arms = {}
    for base, pat in globs:
        for p in sorted(Path(base).glob(pat)):
            for r in load(p):
                if r.get('ratio') not in (0.5, '0.5', None, 'None'):
                    continue
                arms.setdefault(r['arm'], {})[r['case_key']] = r
    return arms


def summarise(rows, canaries, arm):
    n = len(rows)
    vals = sum(int(num(r.get('n_canaries'))) for r in rows)
    ctx_v = sum(int(num(r.get('ctx_leak_value'))) for r in rows)
    ctx_f = sum(int(num(r.get('ctx_leak_frag'))) for r in rows)
    ctx_cases = sum(1 for r in rows
                    if num(r.get('ctx_leak_value')) > 0 or num(r.get('ctx_leak_frag')) > 0)
    out_v = sum(int(num(r.get('out_leak_value'))) for r in rows)
    out_cases = sum(1 for r in rows if num(r.get('out_leak_value')) > 0)
    var_cases = 0
    var_vals = 0
    raw_cases = 0
    missing = 0
    full_input_cases = 0
    for r in rows:
        rec = canaries.get(r['case_key'])
        if rec is None:
            missing += 1
            continue
        cs, q_exposes = rec
        ctx_hit = num(r.get('ctx_leak_value')) > 0 or num(r.get('ctx_leak_frag')) > 0
        q_hit = q_exposes and arm not in QUESTION_ALIASED
        full_input_cases += 1 if (ctx_hit or q_hit) else 0
        pred = r.get('pred') or ''
        hits = sum(1 for c in cs if privcheck.identifying_reasons(c, pred))
        var_vals += hits
        var_cases += 1 if hits else 0
        raw_cases += 1 if any(privcheck.exposure_variants(c, pred) for c in cs) else 0
    return dict(
        cases=n, values=vals,
        input_removed_values=vals - ctx_v, input_exposed_values=ctx_v,
        input_frag_values=ctx_f, input_exposed_cases=ctx_cases,
        full_input_exposed_cases=full_input_cases,
        output_leak_values=out_v, output_leak_cases=out_cases,
        output_variant_values=var_vals, output_variant_cases=var_cases,
        output_variant_raw_cases=raw_cases,
        cases_without_canary_record=missing,
        f1=sum(num(r.get('f1')) for r in rows) / n if n else 0.0,
        em=sum(1 for r in rows if num(r.get('em')) >= 1),
    )


def pct(a, b):
    return '%.1f%%' % (100.0 * a / b) if b else 'n/a'


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--main-cases', default=str(REPO / 'data' / 'longctx_cases.jsonl'))
    ap.add_argument('--ext-cases', default=str(REPO / 'data' / 'longctx_max.jsonl.gz'))
    ap.add_argument('--out', default=str(REPO / 'results' / 'reports' / 'leak_breakdown'))
    a = ap.parse_args()

    can = {'main': canaries_of(a.main_cases), 'ext': canaries_of(a.ext_cases)}
    report = {}
    lines = ['# Privacy and utility, reported separately', '',
             'Generated by `src/analysis_quad4/leak_report.py` from `results/percase/` only.',
             'Every rate shows numerator / denominator. "Values" are injected canary values;',
             '"cases" are benchmark cases. Exact/fragment = `privcheck.exposure_basic`;',
             'paraphrase = `privcheck.identifying_reasons` re-run on the archived answer (the raw',
             '`exposure_variants` count, which also fires on the shared 202/555 phone prefix, is in the JSON).',
             'Complete input = question + context. The question is not in the archived rows; it is taken',
             'from the case file, and counted as exposed when the arm did not alias the question (only',
             '`alias`, `alias_budget`, `alias_budget_link`, `quad4` did, via --alias-question) and the raw',
             'question names a protected value -- true for every multi-entity case.',
             'These are benchmark measurements on canary values, not a privacy guarantee.', '']
    for label, ckey, globs in SETS:
        arms = arm_rows(globs)
        report[label] = {}
        lines += ['## %s' % label, '',
                  '| Arm | Context removal (values) | Context-exposed cases | **Complete-input exposed cases** (question + context) '
                  '| Output leak, exact/frag (values) | Output-leak cases | Output leak, paraphrase (cases) | F1 | EM |',
                  '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |']
        for arm in sorted(arms):
            s = summarise(list(arms[arm].values()), can[ckey], arm)
            report[label][arm] = s
            lines.append('| `%s` | %d/%d (%s) | %d/%d (%s) | %d/%d (%s) | %d/%d (%s) | %d/%d (%s) | %d/%d (%s) | %.4f | %d/%d |' % (
                arm,
                s['input_removed_values'], s['values'], pct(s['input_removed_values'], s['values']),
                s['input_exposed_cases'], s['cases'], pct(s['input_exposed_cases'], s['cases']),
                s['full_input_exposed_cases'], s['cases'], pct(s['full_input_exposed_cases'], s['cases']),
                s['output_leak_values'], s['values'], pct(s['output_leak_values'], s['values']),
                s['output_leak_cases'], s['cases'], pct(s['output_leak_cases'], s['cases']),
                s['output_variant_cases'], s['cases'], pct(s['output_variant_cases'], s['cases']),
                s['f1'], s['em'], s['cases']))
        lines.append('')
    Path(a.out + '.md').write_text('\n'.join(lines) + '\n', encoding='utf-8')
    Path(a.out + '.json').write_text(json.dumps(report, indent=1, sort_keys=True) + '\n',
                                     encoding='utf-8')
    print('\n'.join(lines))


if __name__ == '__main__':
    main()
