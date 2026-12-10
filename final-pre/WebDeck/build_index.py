"""Build final-pre/WebDeck/index.html: the PPT's 27 slides in PPT order and wording, reusing the old dashboard's
interactive sections (same element ids, so app.js and play.js keep working), plus a Backup group with the
old pages that are not in the PPT. Also writes deck_notes.js (PPT speaker notes) and patches app.js."""
import io, json, re, sys, os

D = sys.argv[1]
rd = lambda f: io.open(os.path.join(D, f), encoding='utf-8').read()
wr = lambda f, s: io.open(os.path.join(D, f), 'w', encoding='utf-8', newline='').write(s)

src = rd('index.html') if not os.path.exists(os.path.join(D, 'index.old.html')) else rd('index.old.html')
if not os.path.exists(os.path.join(D, 'index.old.html')):
    wr('index.old.html', src)

secs = {m.group(1): m.group(0) for m in re.finditer(r'<section class="page" id="(\w+)">.*?</section>', src, re.S)}
head = src[:src.index('<main id="main">') + len('<main id="main">')]
tail = src[src.index('<!-- 21 · PLAY -->'):]


def rep(s, a, b, n=1):
    assert s.count(a) == n, (a[:80], s.count(a))
    return s.replace(a, b)


head = rep(head, '<title>DARK · Keeping the Referent in the DARK — talk dashboard</title>', '<title>DARK · talk (web version)</title>')
head = re.sub(r'<meta name="claude:search" content="[^"]*">', '<meta name="claude:search" content="The web version of a research talk on keeping private values out of smart-home log prompts sent to a chatbot. It follows the slide deck page by page, with animated examples, step-through demos, sliders, interactive charts and three short games. White pages with KU blue titles, coral, amber and teal accents, photos of smart-home devices, and a side navigation rail.">', head)
head = rep(head, '<link rel="stylesheet" href="styles.css">', '<link rel="stylesheet" href="styles.css">\n<link rel="stylesheet" href="deck.css">')
tail = rep(tail, '<script src="play.js"></script>', '<script src="play.js"></script>\n<script src="deck_notes.js"></script>\n<script src="deck.js"></script>')
tail = rep(tail, 'Which device is the primary for account <span class="v secret" id="r1qa"></span>?', 'Which device belongs to <span class="v secret" id="r1qa"></span>?')

PLUG = io.open(os.path.join(D, 'parts', 'plug.html'), encoding='utf-8').read()

PART = {1: ('#E5484D', 'The problem'), 2: ('#F2A007', 'The method'), 3: ('#0E9F9A', 'The evidence'), 4: ('#6C5CE7', 'Scope &amp; limits')}


def H(kick, title, act='', p=0):
    a = f'\n    <div class="act">{act}</div>' if act else ''
    return f'  <div class="page-head"><div><div class="kick p{p}">{kick}</div><h2>{title}</h2></div>{a}</div>\n'


def cap(n, text, kind='Fig.'):
    lab = f'<b>{kind} {n}.</b> ' if n else ''
    return f'  <div class="figcap">{lab}{text}</div>\n'


def retitle(sec, kick, title, p):
    sec = re.sub(r'<div class="kick">[^<]*</div><h2>.*?</h2>', f'<div class="kick p{p}">{kick}</div><h2>{title}</h2>', sec, count=1)
    return sec


def page(pid, body, cls=''):
    c = f'page {cls}'.strip()
    return f'<section class="{c}" id="{pid}">\n{body}</section>\n\n'


out = []
# 1 · title
out.append(page('title', '''  <div class="cover">
    <img class="cover-logo logo-c" src="assets/ku_logo.png" alt="Khalifa University">
    <img class="cover-logo logo-w" src="assets/ku_logo_white.png" alt="Khalifa University">
    <h1 class="cover-t">Keeping the Referent in the <b>DARK</b></h1>
    <div class="cover-s">Anchor-preserving prompt compression for privacy-aware inference on IoT logs</div>
    <div class="cover-who"><div><b>Yukun Wen</b><span>100069961</span></div><div><b>Shijie Zeng</b><span>100065732</span></div></div>
    <div class="cover-c">Course Project for COSC-723-Cyber Sec in Intrnt of ThinApp</div>
    <div class="cover-i">Instructor: Davor Svetinovic</div>
    <div class="cover-demo" aria-hidden="true"><span>Which device belongs to</span><span class="swap"><span class="v secret">Alan</span><span class="v alias">User A</span></span><span>?</span></div>
    <div class="cover-btns"><button class="icon-btn big" id="startTalk">▶ Start the talk</button></div>
  </div>
'''))

# 2 · where these logs come from
FOCUS = {"speaker": (25, 55), "camera": (60, 40), "doorbell": (62, 50), "lock": (50, 40), "thermostat": (55, 35), "lights": (45, 50), "plug": (50, 50), "router": (50, 60)}
NAMES = [("speaker", "Smart speaker"), ("camera", "Camera"), ("doorbell", "Doorbell"), ("lock", "Smart lock"), ("thermostat", "Thermostat"), ("lights", "Hub &amp; lights"), ("plug", "Smart plug"), ("router", "Wi-Fi router")]
tiles = ''.join(f'<button class="ptile" data-d="{k}" style="--i:{i}"><img src="assets/photos/{k}.jpg" alt="" style="object-position:{FOCUS[k][0]}% {FOCUS[k][1]}%"><span>{n}</span></button>' for i, (k, n) in enumerate(NAMES))
out.append(page('sources', H('Introduction', 'Where these logs come from') + f'''  <div class="photo-grid" id="srcGrid">{tiles}</div>
  <div class="src-line" id="srcLine" aria-live="polite"><span class="muted">Click a device to see one line of its log.</span></div>
  <div class="src-row">
    <span class="src-k">Every record holds</span>
    <span class="v secret src-chip" data-k="acc">accounts</span><span class="v secret src-chip" data-k="ser">serials</span><span class="v secret src-chip" data-k="mail">e-mails</span><span class="v secret src-chip" data-k="phone">phones</span>
    <span class="src-stat">up to <b data-count="19838">19,838</b> tokens per log</span>
  </div>
''' + cap(1, 'Smart-home devices and the private values their logs hold (photos: Wikimedia Commons, see Image credits). Our test logs [1] come from PEC-Home [2], SimuHome [3], SmartBench [4], PrivacyLens [5] and ToolMem [6].')))

# 3 · how a log reaches a chatbot (old pipeline)
s = secs['devices']
s = retitle(s, 'Introduction', 'How a log reaches a chatbot', 0)
s = rep(s, '<h3>Click a device</h3>', '<h3>Pick a device</h3>')
# the router example: home devices -> router (local processor) -> LLM outside the home
s = re.sub(r'(      <div class="pipe" id="pipe">\n).*?(      </div>\n      <div class="logline")', lambda m: m.group(1) +
           '        <div class="stg" data-s="0"><img id="pipeDev" src="assets/crop_thermostat.jpg" alt=""><span>Home devices</span></div><i class="arr"><b></b></i>\n'
           '        <div class="stg" data-s="1"><img src="assets/crop_router.jpg" alt=""><div class="screen" id="pipeScreen" hidden></div><span>Router (local processor)</span></div><i class="arr out"><b></b></i>\n'
           '        <div class="stg out" data-s="2"><div class="chatbox"><div class="bub" id="pipeQ">Which device …?</div></div><span>LLM · outside the home</span></div>\n'
           + m.group(2), s, count=1, flags=re.S)
s = rep(s, '<h3>Where its log goes</h3>', '<h3>Where its log goes · inside the home, then outside</h3>')
s = re.sub(r'  <div class="foot-note">.*?</div>\n', '''    <div class="card s12 need">
      <div class="qbubble">Which device belongs to <span class="v secret">Alan</span>?</div>
      <div class="need-ic" aria-hidden="true">🛡</div>
      <div class="need-t">The question needs the name, <b>but the name must not leave.</b></div>
    </div>
''', s, count=1)
s = rep(s, '</div>\n</section>', '</div>\n' + cap(2, 'How a device log reaches an outside LLM, shown for a home router, the local processor that only builds and sends the prompt; an illustration. Photos: Wikimedia Commons.') + '</section>')
out.append(s + '\n\n')

# 4 · structure of the talk
rm = [(1, 'The problem', 'The secret is also the pointer', 'sec1'), (2, 'The method', 'Keep the record, rename the secret', 'sec2'),
      (3, 'The evidence', 'Same accuracy, no leaks', 'sec3'), (4, 'Scope &amp; limits', 'What can break it', 'sec4')]
cards = ''.join(f'<button class="card rm" data-goto="{g}" style="--pc:{PART[n][0]};--i:{n}"><span class="rm-n">0{n}</span><span class="rm-t"><b>{t}</b><span>{sub}</span></span><span class="rm-go">→</span></button>' for n, t, sub, g in rm)
out.append(page('roadmap', H('Introduction', 'Structure') + f'  <div class="rmap">{cards}</div>\n'))


def divider(n, sub, alt):
    col, name = PART[n]
    return page(f'sec{n}', f'''  <div class="dv" style="--pc:{col}">
    <div class="dv-txt"><div class="dv-n">0{n}</div><h2>{name}</h2><p>{sub}</p><button class="icon-btn dv-go" data-next>Continue →</button></div>
    <figure class="dv-fig"><img src="assets/stills/part{n}.jpg" alt="{alt}"></figure>
  </div>
''', 'divider')


# 5 · part 1
out.append(divider(1, 'The secret value is also what the question points to', 'Still from the explainer video: a device log and the chatbot outside the company'))

# 6 · one value, two jobs
s = secs['jobs']
s = retitle(s, 'The problem', 'One value, two jobs', 1)
s = re.sub(r'  <div class="foot-note">.*?</div>\n', cap(3, 'One value, two jobs. Simplified example: the name stands for the secrets in our test set (account IDs, e-mails, phone numbers) [1].'), s, count=1)
out.append(s + '\n\n')

# 7 · both usual fixes fail
out.append(page('fixes2', H('The problem', 'Both usual fixes fail', '<button class="icon-btn accent" id="fx2Play">▶ Show what happens</button>', 1) + '''  <div class="grid">
    <div class="card s6 fx2 mask">
      <h3>Masking: black it out</h3>
      <div class="qbubble">Which device belongs to <span class="fx2-name"><span class="v secret">Alan</span><span class="v masked">XXXXX</span></span>?</div>
      <div class="fx2-k">the log after masking</div>
      <div class="fx2-body">
        <div class="lcard"><div class="lr"><span>customer</span><span class="fx2-name"><span class="v secret">Alan</span><span class="v masked">XXXXX</span></span></div><div class="lr"><span>device</span><b>porch camera</b></div></div>
        <div class="fx2-q" aria-hidden="true">?</div>
      </div>
      <div class="fx2-num"><b class="vm">F1 <span data-count="0.17" data-dec="2">0.17</span></b><span>the question points at nothing</span></div>
    </div>
    <div class="card s6 fx2 comp">
      <h3 class="violet">Compression: keep “important” lines</h3>
      <div class="qbubble">Which device belongs to <span class="v secret">Alan</span>?</div>
      <div class="fx2-k">the log after compression</div>
      <div class="fx2-body">
        <div class="lcard"><div class="lr"><span>customer</span><span class="v secret">Alan</span></div><div class="lr"><span>status</span><span>online</span></div><div class="lr fx2-drop"><span>device</span><span class="fx2-dev"><b>porch camera</b><span class="v removed">dropped</span></span></div></div>
        <div class="fx2-side"><b>answer lost</b><b>name leaks</b></div>
      </div>
      <div class="fx2-nums"><div><b class="violet"><span data-count="11">11</span>–<span data-count="54">54</span>%</b><span>answer record lost</span></div><div><b class="vm"><span data-count="92.6" data-dec="1">92.6</span>–100%</b><span>cases that leak</span></div></div>
    </div>
  </div>
  <div class="fx2-sum"><b>Masking loses the pointer</b> · <b class="violet">compression loses the answer</b> · <span class="muted">neither one warns you</span></div>
''' + cap(4, 'The same example under masking (+ LLMLingua-2 [7]) and under published compressors [7]–[13]; rates over 2,728 cases, 50% budget [1].')))

# 8 · threat model
s = secs['threat']
s = retitle(s, 'The problem', 'Threat model: who sees the prompt', 1)
s = rep(s, 'The map back to Alan never leaves the company.</div>', 'The map back to Alan never leaves the company.<div class="muted si-note">The chatbot provider is not trusted: it reads and stores every prompt. E.g. Qwen2.5-7B [14] and Mistral-7B [15], the models in our tests.</div></div>')
s = rep(s, 'tested on page 11 →', 'tested on page 13 →')
s = rep(s, '<div class="act"><div class="seg" id="threatSeg">', '<div class="act"><div class="seg" id="sceneSeg" aria-label="Example"><button data-sc="1" aria-pressed="true">Home router</button><button data-sc="0" aria-pressed="false">Company support</button></div><div class="seg" id="threatSeg">')
# where DARK plugs in: replace the stand-in card with the four-step plug-in strip
s = re.sub(r'    <div class="card s12 standin" id="standin">.*?\n    </div>\n', lambda m: PLUG, s, count=1, flags=re.S)
s = s.replace('data-chart="threat" style="height:330px"', 'data-chart="threat" style="height:322px"')
# no attacker cards on this page: just the flow and where DARK plugs in
s = re.sub(r'    <(?:button|div) class="card s3 atk[^\n]*\n', '', s)
s = rep(s, '    <div class="card s12">\n      <div class="chart" data-chart="threat" style="height:322px"></div>\n    </div>',
        '    <div class="card s12 flowc">\n'
        '      <div class="card-h"><h3>Where the log goes, and where DARK sits</h3>'
        '<div class="fl-leg"><span><i class="v secret">Alan</i> real name</span><span><i class="v alias">User A</i> stand-in</span>'
        '<span><i class="dz"></i> trusted side</span><span><i class="oz"></i> outside</span></div></div>\n'
        '      <div class="chart" data-chart="threat" style="height:340px"></div>\n    </div>')
s = rep(s, '</div>\n</section>', '</div>\n' + cap(5, 'Threat model [1]. A leak means a secret value appears in the prompt or the answer: whole, as a piece (6 characters; 8 for phones), or reworded.') + '</section>')
out.append(s + '\n\n')

# 9 · part 2
out.append(divider(2, 'Keep the whole record, rename the secret, use the same name in the question', 'Still from the explainer video: the renamed question and log'))

# 10 · keep the whole record
R3 = [('Keep lines that look important', 'g', [1, 0, 1, 0], '47.5'), ('Always keep the name line', 'b', [1, 1, 0, 0], '57.6'), ('Keep the whole record', 't', [1, 1, 1, 1], '100')]
ROWS = [('customer', '<span class="v secret">Alan</span>'), ('plan', 'basic'), ('status', 'online'), ('device', '<b class="ans">porch camera</b>')]
cards = ''
for k, (t, c, keep, pc) in enumerate(R3):
    rows = ''.join(f'<div class="lr{"" if kp else " drop"}" style="--j:{j}"><span>{a}</span><span>{b}</span></div>' for j, ((a, b), kp) in enumerate(zip(ROWS, keep)))
    ok = k == 2
    cards += f'''    <button class="card s4 r3 c-{c}" data-k="{k}" style="--k:{k}">
      <h3>{t}</h3>
      <div class="lcard">{rows}</div>
      <div class="r3-mark {"ok" if ok else "no"}">{"✓" if ok else "✕"}</div>
      <div class="r3-bar"><i style="--w:{pc}%"></i></div>
      <div class="r3-pct"><b data-count="{pc}" data-dec="{1 if "." in pc else 0}">{pc}</b><b>%</b> <span>answer kept</span></div>
    </button>
'''
out.append(page('record2', H('The method', 'Keep the whole record, not just one line', '<button class="icon-btn accent" id="r3Play">▶ Play</button>', 2) + f'  <div class="grid">\n{cards}  </div>\n' + cap(6, 'Three ways to shorten the same record; the share of cases whose answer record survives (n = 2,728) [1].')))

# 11 · two questions per line (old rule page + PPT question cards)
s = secs['rule']
s = retitle(s, 'The method', 'DARK asks two questions about every line', 2)
s = rep(s, '  <div class="card">\n    <div class="rule">', '''  <div class="grid q2">
    <div class="card s4 qq"><span class="qq-n c1">1</span><div><b>Is it sensitive?</b><span>Does the line hold a value from the secret list?</span></div></div>
    <div class="card s4 qq"><span class="qq-n c2">2</span><div><b>Is it needed?</b><span>Is the line inside the record the question asks about?</span></div></div>
    <div class="card s4 qq checks"><span>✓ no training</span><span>✓ no extra model</span><span>✓ never looks at the answer</span></div>
  </div>
  <div class="card">
    <div class="rule">''')
s = rep(s, '</div>\n</section>', '</div>\n' + cap(7, 'The two questions DARK asks about every line, and the action each pair of answers selects [1].') + '</section>')
out.append(s + '\n\n')

# 12 · step by step
steps = [('Split', 'cut the log into lines, group them into records'), ('Find', 'find the record the question asks about'),
         ('Label', 'ask the two questions for every line'), ('Act', 'rename, delete, keep or fill'), ('Fit', 'rename the question too; fit the budget')]
sc = ''.join(f'<button class="stc" data-s="{i + 1}"><span class="stc-n">{i + 1}</span><b>{n}</b><span>{d}</span></button>' for i, (n, d) in enumerate(steps))
out.append(page('steps', H('The method', 'DARK step by step: one example', '<button class="icon-btn" id="stPrev">← Back</button><button class="icon-btn accent" id="stPlay">▶ Play</button><button class="icon-btn" id="stNext">Next →</button>', 2) + f'''  <div class="stcards" id="stCards">{sc}</div>
  <div class="grid">
    <div class="card s8">
      <div class="qbox"><div id="stQ"></div></div>
      <div class="log" id="stLog" aria-live="polite"></div>
    </div>
    <div class="card s4 st-side">
      <div class="st-now" id="stNow"></div>
      <div class="st-legend" id="stLegend"></div>
      <div class="st-bud" id="stBud"></div>
      <button class="link-btn" data-goto="fit">Packing the budget in detail →</button>
    </div>
  </div>
''' + cap(8, 'The five steps of DARK on the running example; each step is a fixed rule, no model is called [1].')))

# 13 · the map and the key (old alias page)
s = secs['alias']
s = retitle(s, 'The method', 'How the map works, and why it needs a key', 2)
s = rep(s, '</div>\n</section>', '</div>\n' + cap(9, 'How the stand-in map is made and why it needs a key; names are a made-up example. Rank attack on 300 cases (4,512 names): 100% recovered without the key, 19.1% with it [1].') + '</section>')
out.append(s + '\n\n')

# 14 · why rename instead of blanking out
rows_b = ''.join(f'<div class="nb-r" data-i="{i}"><span class="v gone">[REDACTED]</span><b>{d}</b></div>' for i, d in enumerate(['porch camera', 'hall lamp', 'desk plug']))
rows_n = ''.join(f'<div class="nb-r" data-i="{i}"><span class="v alias">User {l}</span><b>{d}</b></div>' for i, (l, d) in enumerate(zip('ABC', ['porch camera', 'hall lamp', 'desk plug'])))
out.append(page('renamewhy', H('The method', 'Why rename instead of blanking out', '<span class="muted ask-l">Ask about:</span><div class="seg" id="nbSeg"><button data-i="0" aria-pressed="false">Alan</button><button data-i="1" aria-pressed="true">Bob</button><button data-i="2" aria-pressed="false">Carol</button></div>', 2) + f'''  <div class="grid">
    <div class="card s6">
      <div class="card-h"><h3 class="teal">3–5 secret accounts in every prompt</h3><span class="muted">LongBench, n = 300</span></div>
      <div class="chart" data-chart="renamebars" style="height:330px"></div>
    </div>
    <div class="card s6 nb">
      <div class="nb-p blank"><h3>One blank for all</h3>{rows_b}<div class="nb-q">device of <code>[REDACTED]</code>? → <b class="vm" id="nbA">which one?</b></div></div>
      <div class="nb-p names"><h3>A different name each</h3>{rows_n}<div class="nb-q">device of <code id="nbQ">User B</code>? → <b class="teal" id="nbB">hall lamp</b></div></div>
    </div>
  </div>
''' + cap(10, 'Left: F1 with names vs. one blank; both hide every account in question and log; LongBench variants [16], 300 cases each [1]. Right: made-up example (Alan = User A, Bob = User B, Carol = User C).')))

# 15 · part 3
out.append(divider(3, '2,728 test cases, every log cut to half its length', 'Still from the explainer video: answer quality against leaks'))

# 16 · test data
T1 = [('PEC-Home [2]', 'smart-home commands', 426), ('SimuHome [3]', 'smart-home agent tasks', 312), ('SmartBench [4]', 'smart-home device states', 490),
      ('PrivacyLens [5]', 'privacy in LLM agents', 600), ('ToolMem [6]', 'LLM agent tool use', 900)]
trs = ''.join(f'<tr style="--i:{i}"><td>{a}</td><td>{b}</td><td class="num">{c}</td><td class="barc"><i style="--w:{c / 900 * 100:.1f}%"></i></td></tr>' for i, (a, b, c) in enumerate(T1))
facts = [('log', '12.8 secrets per case', 'made-up accounts, e-mails, phones'), ('plug', 'Budget: 50% of the log', 'median log 7,005 tokens'),
         ('bot', 'Reader: Qwen2.5-7B [14]', 'Mistral-7B [15] as a check'), ('alert', 'Reported separately', 'F1 · leaks · answer record kept')]
fts = ''.join(f'<div class="fact" style="--i:{i}"><img src="assets/icons/{ic}.png" alt=""><div><b>{a}</b><span>{b}</span></div></div>' for i, (ic, a, b) in enumerate(facts))
out.append(page('data', H('The evidence', 'Test data', '', 3) + f'''  <div class="grid">
    <div class="card s7">
      <div class="tabcap">TABLE I<br><span>Datasets in the test set [1]</span></div>
      <table class="ptab t1"><thead><tr><th>Dataset</th><th>Type</th><th class="num">Cases</th><th></th></tr></thead><tbody>{trs}
        <tr class="tot"><td>Total</td><td></td><td class="num"><b data-count="2728">2,728</b></td><td></td></tr></tbody></table>
    </div>
    <div class="card s5 facts">{fts}</div>
  </div>
'''))

# 17 · methods we compare with (Table II + old prior map)
T2 = [('Selective Context', '[8]', '2023', 'EMNLP', 'drops words that carry little information', 'Selective Context'),
      ('LLMLingua-2', '[7]', '2024', 'Findings of ACL', 'a trained classifier decides which words to keep', 'LLMLingua-2'),
      ('LongLLMLingua', '[9]', '2024', 'ACL', 'a small model scores words, guided by the question', 'LongLLMLingua'),
      ('CPC', '[10]', '2025', 'AAAI', 'scores each sentence for relevance to the question', 'CPC'),
      ('Provence', '[11]', '2025', 'ICLR', 'removes sentences that do not help answer the question', 'Provence'),
      ('Quito-X', '[12]', '2025', 'Findings of EMNLP', 'keeps the words most related to the question', 'Quito-X'),
      ('LexComp', '[13]', '2026', 'arXiv preprint', 'fixed word rules, no model', 'LexComp_preprint'),
      ('Masking + LLMLingua-2', '', '—', 'our baseline', 'blacks out every secret, then compresses', 'mask_llmlingua2')]
s = secs['prior']
s = retitle(s, 'The evidence', 'Methods we compare with', 3)
s = rep(s, '<h2>Methods we compare with</h2></div>', '<h2>Methods we compare with</h2></div>\n    <div class="act"><div class="seg" id="t2seg"><button data-v="t" aria-pressed="true">Table</button><button data-v="m" aria-pressed="false">Map</button></div></div>')
trs = ''.join(f'<tr data-id="{i}" tabindex="0" style="--i:{k}"><td><b>{a}</b> {c}</td><td>{y}</td><td>{v}</td><td>{m}</td></tr>' for k, (a, c, y, v, m, i) in enumerate(T2))
s = rep(s, '''    <div class="card s8"><div class="chart" data-chart="prior" style="height:540px"></div></div>
    <div class="card s4" id="priorCard"></div>''', f'''    <div class="card s12" id="t2t">
      <div class="tabcap">TABLE II<br><span>Compared methods, all run on the same 2,728 cases [1] · click a row to see it on the map</span></div>
      <table class="ptab t2" id="t2"><thead><tr><th>Method</th><th>Year</th><th>Venue</th><th>Main idea</th></tr></thead><tbody>{trs}</tbody></table>
    </div>
    <div class="card s8 t2m" hidden><div class="chart" data-chart="prior" style="height:470px"></div></div>
    <div class="card s4 t2m" id="priorCard" hidden></div>''')
out.append(s + '\n\n')

# 18 · all methods on one chart
s = secs['frontier']
s = retitle(s, 'The evidence', 'All methods on one chart', 3)
s = rep(s, '<button data-q="multi" aria-pressed="false">Names an account</button>', '<button data-q="multi" aria-pressed="false">Names a secret</button>')
s = rep(s, '''    <div class="card s4"><div class="card-h"><h3>DARK vs Quito-X</h3></div><div id="duel"></div></div>''',
        '''    <div class="s4 stack">
      <div class="card stat t"><div class="k">Same answer quality</div><div class="big2"><span data-count="0.494" data-dec="3">0.494</span> <small>vs</small> <span class="violet">0.483</span></div><div class="muted">F1, DARK vs Quito-X: the gap is within the noise, at <b>48.9%</b> vs <b>50.0%</b> of the log length</div></div>
      <div class="card stat c"><div class="k">No leaks</div><div class="big2"><span class="teal">0%</span> <small>vs</small> <span class="vm"><span data-count="98.1" data-dec="1">98.1</span>%</span></div><div class="muted">cases with a secret value in the prompt</div></div>
      <div class="card"><div class="card-h"><h3>DARK vs Quito-X</h3></div><div id="duel"></div></div>
    </div>''')
s = s.replace('data-chart="frontier" style="height:430px"', 'data-chart="frontier" style="height:360px"')
# prompt length of every method, as a share of the original log (mean context tokens, 2,728 cases; full log 8,482)
LEN18 = [('Send everything', 100.0, 8482, 'g'), ('LexComp', 68.6, 5817, 'v'), ('Quito-X', 50.0, 4242, 'v'), ('CPC', 50.0, 4242, 'v'),
         ('Provence', 50.0, 4242, 'v'), ('LongLLMLingua', 50.0, 4241, 'v'), ('LLMLingua-2', 50.0, 4242, 'v'),
         ('Masking + LLMLingua-2', 50.0, 4242, 'g'), ('Selective Context', 47.8, 4055, 'v'), ('DARK', 48.9, 4146, 't')]
bars = ''.join(f'<div class="lnb {c}" style="--i:{i}"><span class="lnb-n">{n}</span><span class="lnb-t"><i style="--w:{p}%"></i></span><b>{p:.1f}%</b><span class="lnb-k">{t:,}</span></div>' for i, (n, p, t, c) in enumerate(LEN18))
s = rep(s, '</div>\n</section>', '''    <div class="card s12 lenc">
      <div class="card-h"><h3>Prompt length: share of the original log</h3><span class="muted">mean context tokens · the full log averages 8,482</span></div>
      <div class="lnbars">''' + bars + '''</div>
    </div>
  </div>
''' + cap(11, 'Answer quality vs. leaks for every method; Qwen2.5-7B [14], 50% budget, 2,728 cases. DARK vs. Quito-X [12]: Δ F1 +0.0107 [−0.0091, +0.0304] [1]. Prompt length = mean context tokens over the original log [1].') + '</section>')
out.append(s + '\n\n')

# 19 · what hiding costs, and a direct leak test (old cost + extract)
out.append(page('cost', H('The evidence', 'What hiding costs, and a direct leak test', '<div class="seg" id="readerSeg"><button data-r="0" aria-pressed="true">Qwen2.5-7B</button><button data-r="1" aria-pressed="false">Granite-3.1-8B</button></div>', 3) + '''  <div class="grid">
    <div class="card s7" data-table="waterfall">
      <div class="card-h"><h3>Where the F1 goes</h3><div class="tb"><button class="mini-btn tbl-btn">Table</button></div></div>
      <div class="cost-tot">F1 lost against sending everything: <b id="costBig">−0.1144</b> <span class="muted num" id="costCi">95% CI [−0.1319, −0.0971]</span></div>
      <div class="chart" data-chart="waterfall" style="height:330px"></div>
      <div class="tbl-view"></div>
    </div>
    <div class="card s5 xt">
      <div class="card-h"><h3>Ask a model to find the secret values</h3><button class="icon-btn accent" id="atkRun" style="margin-left:auto">▶ Run the attack</button></div>
      <div class="xt2">
        <div><div class="waffle w10" id="wafA"></div><div class="big vm" id="wafAn">?</div><div class="muted">found in the original log</div></div>
        <div><div class="waffle w10" id="wafB"></div><div class="big blue" id="wafBn">?</div><div class="muted">found in DARK's prompt<br>95% upper bound 0.1%</div></div>
      </div>
      <div class="muted xt-n">each square = 1% of secret values</div>
    </div>
  </div>
''' + cap(12, 'Left: F1 lost against sending everything (−0.1144 = −0.0931 hiding −0.0213 cutting). Right: extraction test; DARK 0.0%, 95% upper bound 0.1% [1].')))

# 20 · results depend on the question
s = secs['when']
s = retitle(s, 'The evidence', 'Results depend on the question', 3)
s = re.sub(r'<button class="icon-btn clip-btn"[^>]*>[^<]*</button>', '', s)
s = rep(s, '  <div class="card" data-table="split" id="whenCard">', '''  <div class="grid qt2">
    <div class="card s6 qt id"><div class="qt-h"><img src="assets/icons/log_white.png" alt=""><div><b>Question names a record ID</b><span><span data-count="1228">1,228</span> cases</span></div></div>
      <div class="qbubble">e.g. Which device is in record <b class="teal">#0266</b>?</div><div class="qt-why teal">the record number is not secret</div>
      <div class="qt-big teal">+0.12 to +0.42</div><div>F1 ahead of every published method</div>
      <div class="qt-len"><span>Prompt length</span><b class="teal">DARK 49.5%</b><span>vs published methods 50.0%</span><span class="muted">of an 8,010-token log</span></div></div>
    <div class="card s6 qt sc"><div class="qt-h"><img src="assets/icons/lock_white.png" alt=""><div><b>Question names a secret</b><span><span data-count="1500">1,500</span> cases</span></div></div>
      <div class="qbubble">e.g. Which device belongs to <b class="vm">Alan</b>?</div><div class="qt-why vm">the name is secret</div>
      <div class="qt-big vm">89.5–100%</div><div>leak rate of every method that scores higher</div>
      <div class="qt-len"><span>Prompt length</span><b class="teal">DARK 48.4%</b><span>vs published methods 50.0%</span><span class="muted">of an 8,868-token log</span></div></div>
  </div>
  <div class="qt-note"><b>Renaming alone does not fix a compressor:</b> Quito-X on the renamed log loses 0.040 F1</div>
  <div class="card" data-table="split" id="whenCard">''')
s = s.replace('style="height:450px"', 'style="height:330px"')
s = rep(s, '</div>\n</section>', '</div>\n' + cap(0, 'Results split by what the question names (1,228 and 1,500 cases); example questions simplified [1]. Prompt length = mean context tokens over the original log; every method gets a 50% budget, and LexComp, which sets its own length, keeps 67.6% and 69.4%.') + '</section>')
out.append(s + '\n\n')

# 21 · part 4
out.append(divider(4, 'What can break it, and what comes next', 'Still from the explainer video: the two failure modes'))

# 22 · two things can break it (old recall slider, waffle and catch game)
lines = ''.join(f'<i style="--j:{j}"></i>' for j in range(15))
out.append(page('recall', H('Scope &amp; limits', 'Two things can break it', '<button class="icon-btn live-btn" data-live="catch" title="Play this step live with the room (G)">🎮 Try it live</button>', 4) + f'''  <div class="grid">
    <div class="card s5 brk long">
      <div class="brk-h"><img src="assets/icons/log_white.png" alt=""><h3>1 · Very long records</h3></div>
      <div class="lr-wrap">
        <div class="lr-stack"><div class="lr-bud"><span>budget</span></div>{lines}<i class="ans"></i><span class="lr-ans">the answer</span></div>
        <div class="lr-txt"><b class="lr-big">&gt; 20 lines</b><span class="muted">F1 when the question names a secret</span><b class="vm lr-f1">0.370 → 0.257</b><span>the answer falls outside the budget</span></div>
      </div>
    </div>
    <div class="card s7 brk miss">
      <div class="brk-h"><img src="assets/icons/alert_white.png" alt=""><h3>2 · A missed value</h3></div>
      <div class="muted">example: Alan's phone number is not on the secret list</div>
      <div class="mrows">
        <div class="mr"><span>name</span><span class="v alias">[User A]</span><b class="teal">✓ on the list</b></div>
        <div class="mr"><span>e-mail</span><span class="v alias">[Email A]</span><b class="teal">✓ on the list</b></div>
        <div class="mr bad"><span>phone</span><span class="v secret">+1-202-555-0185</span><b class="vm">✕ missed</b></div>
      </div>
      <div class="slider-row">
        <label for="recallP" style="font-size:14px;font-weight:650">Detector misses</label>
        <input type="range" id="recallP" min="0" max="10" step="0.5" value="1">
        <span class="readout" id="recallOut"></span>
      </div>
      <div class="miss-out"><div class="waffle w10" id="waffle"></div><div><div class="big vm" id="recallBig">8</div><div class="muted">cases out of 100 leak<br>1 in 100 missed → 7.8% · 1 in 10 → 58.4%</div></div></div>
    </div>
  </div>
''' + cap(13, 'Two failure modes: a record longer than the budget, and a secret value the detector misses (500 cases); made-up example [1].')))

# 23 · future work
out.append(page('future', H('Scope &amp; limits', 'Future work', '', 4) + '''  <div class="grid fw">
    <div class="card s6 fwc" style="--i:0"><span class="fw-n">1</span><b>For very long records</b><p>Keep only the part of the record the question needs, so the answer always fits in the budget.</p><div class="fw-pic long" aria-hidden="true"><i></i><i></i><i class="a"></i></div></div>
    <div class="card s6 fwc" style="--i:1"><span class="fw-n">2</span><b>For missed values</b><p>Scan the outgoing prompt one last time for anything that still looks like an account, e-mail or phone, and hide it.</p><div class="fw-pic scan" aria-hidden="true"><span class="v secret">+1-202-555-0185</span><span class="v alias">[Phone A]</span></div></div>
  </div>
  <div class="figcap">All results so far are on constructed logs, one question at a time [1].</div>
'''))

# 24 · conclusion
cc = [('The secret is also the question\'s pointer', 'blacking it out breaks the question; compression drops the answer', '#E5484D'),
      ('Keep the record, rename the secret', 'one keyed map, used in the log and in the question', '#F2A007'),
      ('Same quality, no leaks', 'F1 0.494 vs 0.483 at half the length · 0% vs 98.1% leaks', '#0E9F9A')]
ccs = ''.join(f'<div class="card cc" style="--pc:{c};--i:{i}"><span class="cc-n">{i + 1}</span><div><b>{a}</b><span>{b}</span></div></div>' for i, (a, b, c) in enumerate(cc))
out.append(page('conclusion', H('Conclusion', 'Conclusion') + f'  <div class="ccl">{ccs}</div>\n'))

# 25 · thank you
out.append(page('thanks', '''  <div class="cover thanks-p">
    <h1 class="cover-t">Thank you</h1>
    <div class="cover-s">Questions welcome</div>
    <a class="gh" href="https://github.com/firesaku/PrivTrim-IoT" target="_blank" rel="noopener">github.com/firesaku/PrivTrim-IoT</a>
  </div>
'''))

# 26 · references
T = json.load(io.open(os.path.join(D, 'ppt_text.json'), encoding='utf-8'))


def esc(t):
    return t.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


lis = ''
for r in T['refs']:
    m = re.match(r'\[(\d+)\]\s*(.*)', r)
    body = esc(m.group(2))
    body = re.sub(r'(https?://\S+?)(\.?)$', r'<a href="\1" target="_blank" rel="noopener">\1</a>\2', body)
    lis += f'<li><span class="rn">[{m.group(1)}]</span><span>{body}</span></li>'
out.append(page('refs', H('References', 'References') + f'  <ol class="refs">{lis}</ol>\n'))

# 28 · image credits
out.append(page('credits', H('Image credits', 'Image credits') + '  <div class="card"><div class="credits" id="credits"></div></div>\n'))

# backup: old pages that are not in the PPT
BK = [('demo', 'One question, four ways to send it'), ('fixes', 'Three fixes, measured'), ('fit', 'What “fill” means: pack the budget'),
      ('record', 'All three links must hold'), ('setup', 'How one test runs'), ('persrc', 'It holds across six log sources'),
      ('budget', None), ('design', None), ('limits', None)]
for pid, title in BK:
    s = secs[pid]
    m = re.search(r'<h2>(.*?)</h2>', s)
    s = retitle(s, 'Backup', title or m.group(1), 0)
    s = re.sub(r'<button class="icon-btn clip-btn"[^>]*>[^<]*</button>', '', s)
    out.append(s + '\n\n')

html = head + '\n\n' + ''.join(out) + tail
wr('index.html', html)

# PPT speaker notes -> deck_notes.js (sentences grouped two by two)
ids = ['title', 'sources', 'devices', 'roadmap', 'sec1', 'jobs', 'fixes2', 'threat', 'sec2', 'record2', 'rule', 'steps', 'alias', 'renamewhy',
       'sec3', 'data', 'prior', 'frontier', 'cost', 'when', 'sec4', 'recall', 'future', 'conclusion', 'thanks', 'refs', None, 'credits']
notes = {}
for pid, n in zip(ids, T['notes']):
    if not pid:
        continue
    t = n.strip()
    tm = re.match(r'\[([^\]]+)\]\s*', t)
    items = []
    if tm:
        items.append('⏱ ' + tm.group(1))
        t = t[tm.end():]
    sents = re.split(r'(?<=[.?!])\s+(?=[A-Z0-9“"])', t)
    for i in range(0, len(sents), 2):
        items.append(' '.join(sents[i:i + 2]))
    notes[pid] = items
wr('deck_notes.js', '// Speaker notes copied from the PPT (DARK_PrivTrim_talk_v2.pptx), grouped two sentences per item.\nconst PPT_NOTES = ' + json.dumps(notes, ensure_ascii=False, indent=1) + ';\n')

# app.js: run init after deck.js has set up the pages
a = rd('app.js')
if 'addEventListener("DOMContentLoaded", init)' not in a:
    a = rep(a, '\ninit();\n', '\ndocument.addEventListener("DOMContentLoaded", init); // deck.js (loaded last) sets up SECTIONS and ON_ENTER first\n')
    a = rep(a, 'That is the large-record limit on page 21.', 'That is failure mode 1 on page 22.')
    wr('app.js', a)
print('pages:', len(out), 'bytes:', len(html))
