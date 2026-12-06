#!/usr/bin/env python3
"""Export AI-assistant session logs into a reviewable, redacted form for the course submission.

The 2026-09-24 contract review asks for "all AI tools, model versions, techniques, prompts,
conversations and outputs", with credentials and secrets excluded. Raw session files are large,
mix several projects and can contain secrets, so this script

  * keeps only observable evidence: user and assistant messages, tool calls with their
    arguments, tool outputs (truncated), and the model / CLI version of each turn;
  * drops hidden reasoning items (the course brief: "do not request or store hidden
    chain-of-thought; store observable evidence only");
  * redacts API keys, tokens, passwords, private keys, bearer headers and e-mail addresses
    (the benchmark's canary addresses under example.invalid are kept);
  * writes one gzipped JSONL per session plus an index (ai-logs/INDEX.md).

Review the output before committing it.

  python src/tools/export_ai_logs.py --codex <rollout.jsonl> ... --claude <session.jsonl> ... \
      --out ai-logs
"""
import argparse
import gzip
import hashlib
import json
import re
from pathlib import Path

MAX_OUT = 4000
SECRET_PATTERNS = [
    (re.compile(r'-----BEGIN [A-Z ]*PRIVATE KEY-----.*?-----END [A-Z ]*PRIVATE KEY-----', re.S), '[REDACTED-PRIVATE-KEY]'),
    (re.compile(r'\bsk-(?:ant-|proj-)?[A-Za-z0-9_\-]{16,}'), '[REDACTED-API-KEY]'),
    (re.compile(r'\b(?:ghp|gho|ghu|ghs|github_pat)_[A-Za-z0-9_]{20,}'), '[REDACTED-GITHUB-TOKEN]'),
    (re.compile(r'\bhf_[A-Za-z0-9]{20,}'), '[REDACTED-HF-TOKEN]'),
    (re.compile(r'\bAKIA[0-9A-Z]{16}\b'), '[REDACTED-AWS-KEY]'),
    (re.compile(r'\bxox[abprs]-[A-Za-z0-9-]{10,}'), '[REDACTED-SLACK-TOKEN]'),
    (re.compile(r'(?i)(authorization\s*[:=]\s*bearer\s+)[A-Za-z0-9._\-]+'), r'\1[REDACTED]'),
    (re.compile(r'(?i)\b(password|passwd|pwd|secret|token|api[_-]?key|access[_-]?key)(\s*[:=]\s*)(["\']?)[^\s"\',;]{4,}'),
     r'\1\2\3[REDACTED]'),
    (re.compile(r'\beyJ[A-Za-z0-9_\-]{10,}\.[A-Za-z0-9_\-]{10,}\.[A-Za-z0-9_\-]{10,}'), '[REDACTED-JWT]'),
]
EMAIL = re.compile(r'\b[A-Za-z0-9._%+-]+@([A-Za-z0-9.-]+\.[A-Za-z]{2,})\b')


def scrub(s):
    if not isinstance(s, str):
        s = json.dumps(s, ensure_ascii=False)
    for p, r in SECRET_PATTERNS:
        s = p.sub(r, s)
    return EMAIL.sub(lambda m: m.group(0) if m.group(1).endswith('example.invalid') else '[REDACTED-EMAIL]', s)


def clip(s, n=MAX_OUT):
    s = scrub(s)
    return s if len(s) <= n else s[:n] + '\n...[truncated %d chars]' % (len(s) - n)


def text_of(content):
    if isinstance(content, str):
        return content
    out = []
    for c in content or []:
        if isinstance(c, dict):
            out.append(c.get('text') or c.get('input_text') or c.get('output_text') or '')
    return '\n'.join(x for x in out if x)


def codex_records(path):
    model = cli = None
    for line in open(path, encoding='utf-8'):
        try:
            d = json.loads(line)
        except ValueError:
            continue
        t, p, ts = d.get('type'), d.get('payload') or {}, d.get('timestamp')
        if t == 'session_meta':
            cli = p.get('cli_version') or cli
            yield dict(ts=ts, kind='session', cwd=scrub(p.get('cwd', '')), cli_version=cli)
        elif t == 'turn_context':
            if p.get('model') != model:
                model = p.get('model')
                yield dict(ts=ts, kind='model', model=model, cli_version=cli)
        elif t == 'response_item':
            pt = p.get('type')
            if pt == 'message':
                yield dict(ts=ts, kind='message', role=p.get('role'), text=clip(text_of(p.get('content')), 20000))
            elif pt in ('function_call', 'custom_tool_call'):
                yield dict(ts=ts, kind='tool_call', name=p.get('name'),
                           args=clip(p.get('arguments') or p.get('input') or '', 8000))
            elif pt in ('function_call_output', 'custom_tool_call_output'):
                yield dict(ts=ts, kind='tool_output', text=clip(p.get('output') or ''))
            elif pt == 'agent_message':
                yield dict(ts=ts, kind='message', role='assistant', text=clip(text_of(p.get('content')), 20000))
            # 'reasoning' items are deliberately not exported


def claude_records(path):
    model = None
    for line in open(path, encoding='utf-8'):
        try:
            d = json.loads(line)
        except ValueError:
            continue
        msg, ts = d.get('message') or {}, d.get('timestamp')
        if d.get('type') not in ('user', 'assistant') or not isinstance(msg, dict):
            continue
        if msg.get('model') and msg['model'] != model:
            model = msg['model']
            yield dict(ts=ts, kind='model', model=model, cli_version=d.get('version'))
        content = msg.get('content')
        if isinstance(content, str):
            yield dict(ts=ts, kind='message', role=msg.get('role'), text=clip(content, 20000))
            continue
        for c in content or []:
            ct = c.get('type')
            if ct == 'text':
                yield dict(ts=ts, kind='message', role=msg.get('role'), text=clip(c.get('text', ''), 20000))
            elif ct == 'tool_use':
                yield dict(ts=ts, kind='tool_call', name=c.get('name'), args=clip(c.get('input'), 8000))
            elif ct == 'tool_result':
                yield dict(ts=ts, kind='tool_output', text=clip(text_of(c.get('content'))))
            # 'thinking' blocks are deliberately not exported


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--codex', nargs='*', default=[])
    ap.add_argument('--claude', nargs='*', default=[])
    ap.add_argument('--out', default='ai-logs')
    a = ap.parse_args()
    out = Path(a.out)
    (out / 'codex').mkdir(parents=True, exist_ok=True)
    (out / 'claude-code').mkdir(parents=True, exist_ok=True)
    rows = []
    for tool, paths, fn in (('codex', a.codex, codex_records), ('claude-code', a.claude, claude_records)):
        for p in paths:
            p = Path(p)
            recs = list(fn(p))
            models = sorted({r['model'] for r in recs if r['kind'] == 'model' and r.get('model')})
            clis = sorted({r['cli_version'] for r in recs if r.get('cli_version')})
            msgs = [r for r in recs if r['kind'] == 'message']
            first = next((r['text'][:90].replace('\n', ' ') for r in msgs if r.get('role') == 'user'), '')
            dst = out / tool / (p.stem + '.jsonl.gz')
            with gzip.open(dst, 'wt', encoding='utf-8') as fh:
                for r in recs:
                    fh.write(json.dumps(r, ensure_ascii=False) + '\n')
            rows.append((tool, recs[0]['ts'] if recs else '', recs[-1]['ts'] if recs else '',
                         ', '.join(models), ', '.join(clis), len(msgs),
                         sum(1 for r in recs if r['kind'] == 'tool_call'),
                         dst.relative_to(out).as_posix(),
                         hashlib.sha256(p.read_bytes()).hexdigest()[:16], first))
    L = ['# AI session logs (redacted export)', '',
         'Produced by `src/tools/export_ai_logs.py`. Observable evidence only: messages, tool calls,',
         'tool outputs (truncated to %d chars), model and CLI versions. Hidden reasoning is not' % MAX_OUT,
         'exported. Secrets and e-mail addresses are redacted. `source sha256` identifies the raw file',
         'kept on the author\'s machine.', '',
         '| Tool | First record | Last record | Model(s) | CLI version | Messages | Tool calls | File | Source sha256 | First user message |',
         '| --- | --- | --- | --- | --- | ---: | ---: | --- | --- | --- |']
    for r in sorted(rows, key=lambda x: x[1] or ''):
        L.append('| %s | %s | %s | %s | %s | %d | %d | `%s` | `%s` | %s |' % (
            r[0], (r[1] or '')[:19], (r[2] or '')[:19], r[3], r[4], r[5], r[6], r[7], r[8],
            r[9].replace('|', '/')))
    (out / 'INDEX.md').write_text('\n'.join(L) + '\n', encoding='utf-8')
    print('\n'.join(L))


if __name__ == '__main__':
    main()
