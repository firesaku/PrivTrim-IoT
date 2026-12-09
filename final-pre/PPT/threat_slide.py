"""The threat-model slide, shared by build_deck.py and patch_threat_slide.py.

Content is condensed from docs/threat-model.md and paper/sections/03_problem.tex, 09_discussion.tex.
"""
from __future__ import annotations

from pptx.dml.color import RGBColor
from pptx.enum.dml import MSO_LINE_DASH_STYLE
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Inches, Pt

BLUE = RGBColor(0x00, 0x47, 0xBA)
INK = RGBColor(0x14, 0x14, 0x14)
GREY = RGBColor(0x6B, 0x6B, 0x6B)
LIGHT = RGBColor(0xEE, 0xF2, 0xFA)
RULE = RGBColor(0xD0, 0xCF, 0xCD)
OX = RGBColor(0x7B, 0x1E, 0x1E)
OXTINT = RGBColor(0xF6, 0xEC, 0xEC)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
X0, XW = 1.49, 10.93

TITLE = "Threat model: who sees the prompt"
NOTES = (
    "[0:00–1:00] Before the fixes, who are we protecting against. The operator holds the logs, the list of protected "
    "values and the alias key; all compression runs on its side. Only the prompt crosses the boundary: the rewritten "
    "question, the compressed log and a fixed system message. The adversary is whoever sees that prompt: the model "
    "provider, its logs or caches. That is the adversary our privacy claim is stated against. We also measure a rank "
    "attacker who knows which values are in a case; that comes back in part two. Out of scope: linking many prompts, "
    "inferring facts that were never written, and anyone holding the alias map. A value counts as leaked if it appears whole, as a fragment of six characters, eight for phones, or paraphrased, in the "
    "complete input or in the answer.")
SOURCE = "Source: docs/threat-model.md; Wen & Zeng, Sec. problem and Sec. discussion. All protected values are synthetic canaries."


def _text(slide, x, y, w, h, paras, size=14, color=INK, bold=False, align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP, spacing=4):
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    tf.vertical_anchor = anchor
    paras = paras if isinstance(paras, list) else [paras]
    for i, para in enumerate(paras):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = align
        p.space_after = Pt(spacing)
        for t, o in ([(para, {})] if isinstance(para, str) else para):
            r = p.add_run()
            r.text = t
            r.font.size = Pt(o.get("size", size))
            r.font.bold = o.get("bold", bold)
            r.font.color.rgb = o.get("color", color)
            if "font" in o:
                r.font.name = o["font"]
    return tb


def _box(slide, x, y, w, h, fill, line=None, name=None, shape=MSO_SHAPE.ROUNDED_RECTANGLE):
    s = slide.shapes.add_shape(shape, Inches(x), Inches(y), Inches(w), Inches(h))
    if shape == MSO_SHAPE.ROUNDED_RECTANGLE:
        s.adjustments[0] = 0.06
    s.fill.solid()
    s.fill.fore_color.rgb = fill
    if line is None:
        s.line.fill.background()
    else:
        s.line.color.rgb = line
        s.line.width = Pt(1)
    s.shadow.inherit = False
    if name:
        s.name = name
    return s


def draw(slide):
    """Draw the slide body onto a 'Title Only' slide whose title is already set."""
    # ---- row 1: operator | boundary | what crosses | untrusted side
    y1, h1 = 1.95, 1.75
    bw, gap = 3.2, (XW - 3 * 3.2) / 2
    cols = [
        ("Operator (trusted)", LIGHT, None, BLUE,
         ["Raw IoT logs", "List of protected values", "Alias map and its key"]),
        ("Crosses the boundary", WHITE, RULE, INK,
         ["Rewritten question q′", "Compressed log P", "Fixed system message"]),
        ("Model side (untrusted)", OXTINT, None, OX,
         ["LLM provider", "Its prompt logs and caches", "Sees every prompt it is sent"]),
    ]
    for i, (head, fill, line, hc, items) in enumerate(cols):
        x = X0 + i * (bw + gap)
        _box(slide, x, y1, bw, h1, fill, line, name=f"Threat zone {i + 1}")
        _text(slide, x + 0.25, y1 + 0.15, bw - 0.5, 0.4, head, size=16, bold=True, color=hc)
        _text(slide, x + 0.25, y1 + 0.6, bw - 0.5, 1.1, items, size=13, color=INK, spacing=2)
        if i < 2:
            ax = x + bw + 0.12
            arr = _box(slide, ax, y1 + h1 / 2 - 0.15, gap - 0.24, 0.3, BLUE, shape=MSO_SHAPE.RIGHT_ARROW, name=f"Flow arrow {i + 1}")
    # dashed trust boundary between operator and what crosses
    bx = X0 + bw + gap / 2
    ln = slide.shapes.add_connector(1, Inches(bx), Inches(y1 - 0.1), Inches(bx), Inches(y1 + h1 + 0.1))
    ln.line.color.rgb = OX
    ln.line.width = Pt(1.75)
    ln.line.dash_style = MSO_LINE_DASH_STYLE.DASH
    ln.name = "Trust boundary"
    _text(slide, bx - 1.0, y1 + h1 + 0.12, 2.0, 0.3, "trust boundary", size=11, bold=True, color=OX, align=PP_ALIGN.CENTER)

    # ---- row 2 left: adversaries
    y2, h2 = 4.15, 2.6
    lw = 6.35
    _box(slide, X0, y2, lw, h2, LIGHT, name="Adversaries")
    _text(slide, X0 + 0.3, y2 + 0.15, lw - 0.6, 0.4, "Adversaries", size=16, bold=True, color=BLUE)
    rows = [
        ("In scope", BLUE, "Prompt observer", "reads the complete prompt and the answer; the privacy claim is stated against it"),
        ("Measured", BLUE, "Rank attacker", "knows which values are in the case and tries to match them to aliases (Part 2)"),
        ("Out of scope", GREY, "Cross-prompt linker, attribute inference, holder of the alias map", ""),
    ]
    for j, (tag, tc, who, what) in enumerate(rows):
        ry = y2 + 0.65 + j * 0.62
        pill = _box(slide, X0 + 0.3, ry + 0.02, 1.25, 0.3, tc, name=f"Scope tag {j + 1}")
        _text(slide, X0 + 0.3, ry + 0.02, 1.25, 0.3, tag, size=11, bold=True, color=WHITE, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
        runs = [(who, {"bold": True, "color": GREY if tc == GREY else INK})]
        if what:
            runs.append((": " + what, {"color": INK}))
        _text(slide, X0 + 1.75, ry, lw - 2.0, 0.6, [runs], size=13)

    # ---- row 2 right: what counts as a leak
    rx = X0 + lw + 0.3
    rw = XW - lw - 0.3
    _box(slide, rx, y2, rw, h2, WHITE, RULE, name="Leak definition")
    _text(slide, rx + 0.3, y2 + 0.15, rw - 0.6, 0.4, "What counts as a leak", size=16, bold=True, color=BLUE)
    _text(slide, rx + 0.3, y2 + 0.62, rw - 0.6, 1.0, [[
        ("A protected value (account, e-mail, phone) appears ", {}),
        ("whole", {"bold": True}), (", as a ", {}), ("fragment", {"bold": True}),
        (" (6 characters; 8 for phones), or ", {}), ("paraphrased", {"bold": True}), (".", {})]], size=13)
    _text(slide, rx + 0.3, y2 + 1.55, rw - 0.6, 0.9, [[
        ("Checked on the ", {}), ("complete input", {"bold": True, "color": OX}),
        (" (system + question + log) and on the ", {}), ("output", {"bold": True, "color": OX}), (".", {})]], size=13)

    _text(slide, X0, 6.92, XW, 0.3, SOURCE, size=10, color=GREY)
    return slide
