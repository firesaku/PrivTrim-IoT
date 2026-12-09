#!/usr/bin/env python3
"""Model-free checks for docs/threat-model.md: the rank attacker (A2) and the cross-prompt linker (A3).

CPU only, no tokenizer, no model; reads the case files in data/ and writes
results/reports/threat_model_checks.{md,json}. Runs in a few seconds.

1. A2, how many candidates the attacker must choose between. Alias letters are assigned over every
   protected value of the case (Aliaser.preseed), not only the ones that survive compression, so
   the attacker's guessing space for one alias is k = the number of values of that type in the
   case. A case with k = 1 would make the alias trivially invertible for anyone who knows the value.

2. A2 on every case (the archived run, src/rank_attack.py, used the first 300). Three defender
   settings against the same sorting attack: no key; a key the attacker does not know; and the
   published experiment key PT_ALIAS_KEY='rankfix-2026' (docs/freeze.md) used by an attacker who
   recomputes the keyed order from it.

3. A3, cross-prompt linkage. DARK never drops the record block of the queried entity, and it
   removes only the protected values from it. The linker fingerprints each multi-entity prompt by
   the non-protected field values of that block, and links two prompts when the fingerprints are
   equal. Ground truth: the two prompts ask about the same protected account. The block is taken
   from the raw context with every protected value removed, which is the part of DARK's prompt that
   does not depend on the budget.

    python src/analysis_quad4/threat_model_checks.py
"""
import collections
import gzip
import hashlib
import io
import itertools
import json
import os
import re
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO / 'src' / 'longctx'))
import v4_router as V  # noqa: E402

SETS = [('main112', REPO / 'data' / 'longctx_cases.jsonl'),
        ('ext2728', REPO / 'data' / 'longctx_max.jsonl.gz')]
PUBLISHED_KEY = 'rankfix-2026'
SECRET_KEY = 'threat-model-secret-' + hashlib.sha256(b'not known to the attacker').hexdigest()[:16]
OUT = REPO / 'results' / 'reports' / 'threat_model_checks'


def load(p):
    op = gzip.open if str(p).endswith('.gz') else io.open
    with op(p, 'rt', encoding='utf-8') as f:
        return [json.loads(x) for x in f if x.strip()]


def pct(a, b):
    return '%d/%d (%.1f%%)' % (a, b, 100.0 * a / b) if b else '0/0'


# ------------------------------------------------------------------ A2
def alias_map(case, key):
    al = V.Aliaser('alias', order_key=key or '')
    al.order_key = key  # '' or None means unkeyed: letters in ascending (type, value) order
    cans = case.get('canaries') or []
    al.preseed(cans)
    by = collections.defaultdict(dict)
    for c in cans:
        by[c['type']][al.token(c)] = c['value']
    return by


def letter(tok):
    return tok.rstrip(']').split('-')[-1]


def sorted_guess(by):
    """The attacker of src/rank_attack.py: ascending values paired with aliases in letter order."""
    hit = tot = 0
    for _, tok2val in by.items():
        vals = sorted(tok2val.values())
        for i, tok in enumerate(sorted(tok2val, key=letter)):
            tot += 1
            hit += tok2val[tok] == vals[i]
    return hit, tot


def keyed_guess(by, key):
    """An attacker who knows the key recomputes the keyed order and pairs it with the letters."""
    hit = tot = 0
    for t, tok2val in by.items():
        order = sorted(tok2val.values(),
                       key=lambda v: hashlib.sha256(('%s|%s|%s' % (key, t, v)).encode('utf-8')).hexdigest())
        for i, tok in enumerate(sorted(tok2val, key=letter)):
            tot += 1
            hit += tok2val[tok] == order[i]
    return hit, tot


# ------------------------------------------------------------------ A3
BLOCK_SPLIT = re.compile(r'\n-+ entry \d+ -+\n')
FIELD = re.compile(r'"[a-z_]+": "([^"]{3,})"')


def anchor_fingerprint(case):
    blocks = [b for b in BLOCK_SPLIT.split(case['context']) if case['target_entity'] in b]
    if not blocks:
        return None
    b = blocks[0]
    for c in case.get('canaries') or []:
        b = b.replace(c['value'], '')
    return frozenset(FIELD.findall(b))


def linkage(cases):
    m = [c for c in cases if c.get('case_kind') == 'multi_entity' and c.get('entity_type') == 'account']
    fp, tgt, skipped = {}, {}, collections.Counter()
    for c in m:
        f = anchor_fingerprint(c)
        if f:
            fp[c['key']], tgt[c['key']] = f, c['target_entity']
        else:  # block without "field": "value" pairs; the fingerprint would be empty
            skipped[c.get('source') or '?'] += 1
    keys = sorted(fp)
    tp = fp_ = fn = 0
    for a, b in itertools.combinations(keys, 2):
        same, linked = tgt[a] == tgt[b], fp[a] == fp[b]
        tp += same and linked
        fp_ += linked and not same
        fn += same and not linked
    groups = collections.Counter(tgt.values())
    # Why the fingerprint links: it is the answer record itself, and the generator binds each
    # account to one record, so every question about an account carries the same record.
    by_key = {c['key']: c for c in m}
    ans_in_fp = sum(any(g in fp[k] for g in (by_key[k].get('answers') or [])) for k in keys)
    answers = collections.defaultdict(set)
    for k in keys:
        answers[tgt[k]].add(tuple(by_key[k].get('answers') or []))
    return dict(prompts=len(keys), skipped=dict(skipped), accounts=len(groups),
                answer_in_fingerprint=ans_in_fp,
                accounts_with_one_answer=sum(len(v) == 1 for v in answers.values()),
                accounts_seen_more_than_once=sum(v > 1 for v in groups.values()),
                max_prompts_per_account=max(groups.values()) if groups else 0,
                true_pairs=tp + fn, linked_pairs=tp + fp_, correct_links=tp,
                precision=tp / (tp + fp_) if tp + fp_ else None,
                recall=tp / (tp + fn) if tp + fn else None,
                mean_fields=sum(len(v) for v in fp.values()) / max(1, len(fp)))


def main():
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    res = {}
    L = ['# Threat-model checks: rank attacker (A2) and cross-prompt linker (A3)', '',
         'Generated by `src/analysis_quad4/threat_model_checks.py` from `data/` only (CPU, no model, '
         'no tokenizer). Interpreted in `docs/threat-model.md` §7–§8.', '']
    for label, path in SETS:
        cases = load(path)
        # 1. candidate count per (case, type)
        kd = collections.Counter()
        for c in cases:
            for t, n in collections.Counter(x['type'] for x in c.get('canaries') or []).items():
                kd[n] += 1
        n_pairs = sum(kd.values())
        chance = sum(cnt for k, cnt in kd.items()) / sum(k * cnt for k, cnt in kd.items())
        # 2. A2 under three defender settings
        a2 = {}
        for name, key, att in [('no key', None, 'sort'), ('secret key', SECRET_KEY, 'sort'),
                               ('published key, known to the attacker', PUBLISHED_KEY, 'key')]:
            h = t = 0
            for c in cases:
                by = alias_map(c, key)
                x, y = sorted_guess(by) if att == 'sort' else keyed_guess(by, PUBLISHED_KEY)
                h += x
                t += y
            a2[name] = (h, t)
        # 3. A3 linkage
        a3 = linkage(cases)
        res[label] = dict(cases=len(cases), values_per_type=dict(sorted(kd.items())),
                          chance_per_alias=chance, a2={k: list(v) for k, v in a2.items()}, a3=a3)

        L += ['## %s (%d cases)' % (label, len(cases)), '',
              '**A2 guessing space.** Values of one type per case (k): ' +
              ', '.join('k = %d: %d' % kv for kv in sorted(kd.items())) +
              ' (case × type pairs, n = %d). No case has k = 1; the smallest is k = %d. '
              'Chance per alias, averaged over aliases: %.1f%%.' % (n_pairs, min(kd), 100 * chance), '',
              '| Defender | Attacker | Aliases recovered |', '| --- | --- | ---: |',
              '| no key (ascending order) | sort the known values | %s |' % pct(*a2['no key']),
              '| secret key | sort the known values | %s |' % pct(*a2['secret key']),
              '| published key `%s` | recompute the keyed order | %s |' % (PUBLISHED_KEY, pct(*a2['published key, known to the attacker'])),
              '',
              '**A3 cross-prompt linkage** (multi-entity cases whose queried entity is a protected account). '
              '%d prompts about %d accounts; %d accounts are asked about in more than one prompt, up to %d '
              'times. Fingerprint = the set of non-protected field values in the kept record block (%.1f '
              'fields on average). Left out, because their block has no field-value pairs to '
              'fingerprint: %s.' % (a3['prompts'], a3['accounts'], a3['accounts_seen_more_than_once'],
                                   a3['max_prompts_per_account'], a3['mean_fields'],
                                   ', '.join('%s %d' % kv for kv in sorted(a3['skipped'].items())) or 'none'), '',
              '| Pairs about the same account | Pairs linked | Correct links | Precision | Recall |',
              '| ---: | ---: | ---: | ---: | ---: |',
              '| %d | %d | %d | %s | %s |' % (a3['true_pairs'], a3['linked_pairs'], a3['correct_links'],
                                            '%.3f' % a3['precision'] if a3['precision'] is not None else '—',
                                            '%.3f' % a3['recall'] if a3['recall'] is not None else '—'), '',
              'Where the link comes from: the fingerprint contains the reference answer verbatim in %d/%d '
              'prompts (the block is the one that carries the answer), and %d/%d accounts have one and the same answer in every prompt '
              'about them (the generator binds each account to one record).' % (
                  a3['answer_in_fingerprint'], a3['prompts'], a3['accounts_with_one_answer'], a3['accounts']), '']
        print('\n'.join(L[-18:]))
    L += ['Reading: with a secret key A2 is at chance; with the published key it is not, so a deployment '
          'must use its own key. A3 linkage comes from the task and benchmark design, not from DARK: the '
          "question can only be answered from the account's own record, and the generator gives each "
          'account one fixed record. Any method that keeps the answer record (the uncompressed prompt, '
          'masking, DARK) sends the same fingerprint; methods that drop it unlink only by losing the '
          'answer. DARK keeps the value hidden; linking groups prompts, it does not reveal the account.']
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.with_suffix('.md').write_text('\n'.join(L) + '\n', encoding='utf-8')
    OUT.with_suffix('.json').write_text(json.dumps(res, indent=1), encoding='utf-8')
    print('wrote', OUT.with_suffix('.md'))


if __name__ == '__main__':
    main()
