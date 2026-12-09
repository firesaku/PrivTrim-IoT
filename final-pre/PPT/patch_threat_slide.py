"""Insert the threat-model slide into the existing DARK_PrivTrim_talk.pptx, without the KU template.

build_deck.py needs D:/KU-Assignment/KU_template.pptx; this script edits the built deck in place instead.
It adds the slide after "Setting: dense logs, one question", gives it 60 s, and shifts the
[mm:ss–mm:ss] prefix of every later note. It refuses to run on a deck that already has the slide.

Run from the PPT folder:  python patch_threat_slide.py
"""
from __future__ import annotations

import re

from pptx import Presentation

import threat_slide

DECK = "DARK_PrivTrim_talk.pptx"
AFTER = "Setting: dense logs, one question"
DUR = 60

prs = Presentation(DECK)
titles = [s.shapes.title.text if s.shapes.title else "" for s in prs.slides]
lst = prs.slides._sldIdLst
if threat_slide.TITLE in titles:
    # Removing a slide with python-pptx leaves its part behind and the next save writes duplicate
    # zip entries (a corrupt deck), so this script only ever inserts into a deck without the slide.
    raise SystemExit("threat-model slide already present. To rebuild it, first restore the deck without it:\n"
                     "  git checkout 6ae3d9d -- final-pre/PPT/DARK_PrivTrim_talk.pptx\n"
                     "then run this script again.")
pos = titles.index(AFTER) + 1

layout = next(l for l in prs.slide_layouts if l.name == "Title Only")
s = prs.slides.add_slide(layout)
s.shapes.title.text = threat_slide.TITLE
s.notes_slide.notes_text_frame.text = threat_slide.NOTES
threat_slide.draw(s)

# move the new (last) slide to its place
new = list(lst)[-1]
lst.remove(new)
lst.insert(pos, new)

# re-time the notes: keep every slide's duration, add DUR for the new slide
PRE = re.compile(r"^\[(\d+):(\d\d)–(\d+):(\d\d)\]\s*")
fmt = lambda v: f"{v // 60}:{v % 60:02d}"
t = 0
for sl in prs.slides:
    tf = sl.notes_slide.notes_text_frame
    m = PRE.match(tf.text)
    if not m:
        continue  # backup slides
    d = DUR if sl is s else (int(m[3]) * 60 + int(m[4])) - (int(m[1]) * 60 + int(m[2]))
    tf.text = f"[{fmt(t)}–{fmt(t + d)}] {tf.text[m.end():]}"
    t += d

prs.save(DECK)
print(f"inserted at slide {pos + 1}; talk length {fmt(t)}; {len(prs.slides)} slides")
