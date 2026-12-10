"""Rewrite the "Renaming pays only for account questions" slide in the built deck, without the KU template.

Replaces the title, the left-hand figure (fig6_rename_vs_delete), the source line and the notes body
with rename_slide.py; the two cards on the right are kept. The note's [mm:ss–mm:ss] prefix is kept.
Refuses to run if the slide has already been rewritten.

Run from the PPT folder:  python patch_rename_slide.py
"""
from __future__ import annotations

import re

from pptx import Presentation

import rename_slide as R

DECK = "DARK_PrivTrim_talk.pptx"
OLD_TITLE = "Renaming pays only for account questions"

prs = Presentation(DECK)
titles = [s.shapes.title.text if s.shapes.title else "" for s in prs.slides]
if R.TITLE in titles:
    raise SystemExit("slide already rewritten; nothing to do")
s = prs.slides[titles.index(OLD_TITLE)]

s.shapes.title.text = R.TITLE
for sh in list(s.shapes):
    if sh.name == "fig6_rename_vs_delete":
        rid = sh._element.blipFill.blip.rEmbed
        sh._element.getparent().remove(sh._element)
        s.part.drop_rel(rid)
    elif sh.name == "Source":
        sh.text_frame.paragraphs[0].runs[0].text = R.SOURCE
R.draw_left(s)

tf = s.notes_slide.notes_text_frame
m = re.match(r"^\[[^\]]*\]", tf.text)
tf.text = (m.group(0) if m else "") + R.NOTES[R.NOTES.index("]") + 1:]

prs.save(DECK)
print("rewrote slide", titles.index(OLD_TITLE) + 1)
