"""Visual talk deck, v2: same story and numbers as v1, more pictures and colour, little text on the slides.

Run from the PPT folder:  python build_deck_v2.py
Inputs : template/ku_template.pptx (the KU master, extracted from the v1 deck), template/notes_v1.json,
         photos/, icons/, media/part<n>_still.png (stills from the v2 explainer, final-pre/Video2)
Output : DARK_PrivTrim_talk.pptx
Every number on a slide is from the paper (paper/tables, paper/sections) or the repository results;
the source line at the bottom of each content slide says which. Explanations live in the notes.
"""
from __future__ import annotations

import json
import os
import re

from PIL import Image
from pptx import Presentation
from pptx.chart.data import CategoryChartData, XyChartData
from pptx.dml.color import RGBColor
from pptx.enum.chart import XL_CHART_TYPE, XL_LABEL_POSITION, XL_LEGEND_POSITION, XL_MARKER_STYLE, XL_TICK_LABEL_POSITION
from pptx.enum.dml import MSO_LINE_DASH_STYLE
from pptx.enum.shapes import MSO_CONNECTOR, MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Emu, Inches, Pt

import rename_slide

TEMPLATE = "template/ku_template.pptx"
OUT = "DARK_PrivTrim_talk_v2.pptx"   # renamed over the v1 deck once approved
CACHE = "build_cache"
os.makedirs(CACHE, exist_ok=True)

# ------------------------------------------------------------------ palette
def hexc(h):
    return RGBColor.from_string(h)


NAVY = hexc("0B1F3A")      # the dark: backgrounds of dividers and take-aways
BLUE = hexc("0047BA")      # KU blue: titles, operator side
TEAL = hexc("0E9F9A")      # DARK, kept, safe
AMBER = hexc("F2A007")     # alias / key / method
CORAL = hexc("E5484D")     # a real protected value, leak, problem
VIOLET = hexc("6C5CE7")    # published compressors, scope
INK = hexc("141414")
GREY = hexc("6B7280")
MIST = hexc("D7DCE3")
WHITE = hexc("FFFFFF")
T_BLUE, T_TEAL, T_AMBER, T_CORAL, T_VIOLET, T_GREY = (hexc(h) for h in ("E8F0FD", "E2F5F4", "FEF3DC", "FDE8E8", "EEECFD", "F1F3F6"))
SECTION = {1: (CORAL, T_CORAL, "The problem"), 2: (AMBER, T_AMBER, "The method"),
           3: (TEAL, T_TEAL, "The evidence"), 4: (VIOLET, T_VIOLET, "Scope & limits")}
MONO = "Courier New"

prs = Presentation(TEMPLATE)
L = {l.name: l for l in prs.slide_layouts}
SW, SH = 13.333, 7.5
X0, XW = 1.49, 10.93          # content column = the template's title column
NOTES = {o["title"]: o["notes"] for o in json.load(open("template/notes_v1.json", encoding="utf-8"))}
# leak range on the complete prompt (tab_external, corrected 2026-11-29): published compressors 92.6-100%
for _k in NOTES:
    NOTES[_k] = NOTES[_k].replace("published compressors leak in 88.8 to 100 percent of cases", "published compressors leak in 92.6 to 100 percent of cases")
    NOTES[_k] = NOTES[_k].replace("Every published compressor sits at 88.8 to 100%.", "Every published compressor sits at 92.6 to 100%.")
DUR = []                      # seconds per slide, None for backup slides; filled by new_slide


# ------------------------------------------------------------------ primitives
def rect(s, x, y, w, h, fill=None, line=None, radius=None, name=None, shape=None, lw=1.0, dash=None):
    shp = shape or (MSO_SHAPE.ROUNDED_RECTANGLE if radius else MSO_SHAPE.RECTANGLE)
    r = s.shapes.add_shape(shp, Inches(x), Inches(y), Inches(w), Inches(h))
    if radius and shp == MSO_SHAPE.ROUNDED_RECTANGLE:
        r.adjustments[0] = radius
    if fill is None:
        r.fill.background()
    else:
        r.fill.solid()
        r.fill.fore_color.rgb = fill
    if line is None:
        r.line.fill.background()
    else:
        r.line.color.rgb = line
        r.line.width = Pt(lw)
        if dash:
            r.line.dash_style = dash
    r.shadow.inherit = False
    if name:
        r.name = name
    return r


def txt(s, x, y, w, h, runs, size=16, color=INK, bold=False, align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP,
        name=None, spacing=4, font=None):
    """runs: str | list of paragraphs; a paragraph is a str or a list of (text, opts) tuples"""
    tb = s.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    tf.vertical_anchor = anchor
    for i, para in enumerate(runs if isinstance(runs, list) else [runs]):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = align
        p.space_after = Pt(spacing)
        for t, o in ([(para, {})] if isinstance(para, str) else para):
            r = p.add_run()
            r.text = t
            f = r.font
            f.size = Pt(o.get("size", size))
            f.bold = o.get("bold", bold)
            f.color.rgb = o.get("color", color)
            if o.get("font", font):
                f.name = o.get("font", font)
            if o.get("italic"):
                f.italic = True
    if name:
        tb.name = name
    return tb


def to_back(shape):
    tree = shape._element.getparent()
    tree.remove(shape._element)
    tree.insert(2, shape._element)


def tinted_icon(name, color):
    """icons/<name>.png recoloured to `color` (keeps alpha), cached."""
    hx = str(color)
    out = f"{CACHE}/icon_{name}_{hx}.png"
    if not os.path.exists(out):
        im = Image.open(f"icons/{name}.png").convert("RGBA")
        r, g, b = int(hx[0:2], 16), int(hx[2:4], 16), int(hx[4:6], 16)
        solid = Image.new("RGBA", im.size, (r, g, b, 255))
        solid.putalpha(im.getchannel("A"))
        solid.save(out)
    return out


def icon(s, name, x, y, d, bg, fg=WHITE, pad=0.22):
    """icon in a filled circle: the deck's motif"""
    rect(s, x, y, d, d, fill=bg, shape=MSO_SHAPE.OVAL, name=f"Icon {name}")
    p = d * (1 - 2 * pad)
    s.shapes.add_picture(tinted_icon(name, fg), Inches(x + d * pad), Inches(y + d * pad), Inches(p), Inches(p))


def chip(s, x, y, label, kind="real", size=15, h=0.42, w=None, name=None):
    """a protected value as a pill: real (coral), alias (amber), gone (grey dashed)"""
    w = w or (0.13 * len(label) * size / 15 + 0.36)
    if kind == "real":
        rect(s, x, y, w, h, fill=CORAL, radius=0.5, name=name or f"Chip {label}")
        col = WHITE
    elif kind == "alias":
        rect(s, x, y, w, h, fill=AMBER, radius=0.5, name=name or f"Chip {label}")
        col = NAVY
    elif kind == "black":
        rect(s, x, y, w, h, fill=INK, radius=0.15, name=name or "Chip masked")
        col = INK
    else:
        rect(s, x, y, w, h, fill=WHITE, line=GREY, radius=0.5, dash=MSO_LINE_DASH_STYLE.DASH, name=name or "Chip removed")
        col = GREY
    txt(s, x, y, w, h, [[(label, {"font": MONO, "bold": True})]], size=size, color=col, align=PP_ALIGN.CENTER,
        anchor=MSO_ANCHOR.MIDDLE)
    return w


def arrow(s, x1, y1, x2, y2, color=GREY, w=2.0, dash=None, head=True, name=None):
    c = s.shapes.add_connector(MSO_CONNECTOR.STRAIGHT, Inches(x1), Inches(y1), Inches(x2), Inches(y2))
    c.line.color.rgb = color
    c.line.width = Pt(w)
    if dash:
        c.line.dash_style = dash
    if head:
        ln = c.line._get_or_add_ln()
        tail = ln.makeelement("{http://schemas.openxmlformats.org/drawingml/2006/main}tailEnd", {"type": "triangle", "w": "med", "len": "med"})
        ln.append(tail)
    if name:
        c.name = name
    return c


def stat(s, x, y, w, value, label, color=BLUE, vsize=44, lsize=14, align=PP_ALIGN.LEFT):
    txt(s, x, y, w, vsize / 72 + 0.15, value, size=vsize, bold=True, color=color, align=align)
    txt(s, x, y + vsize / 72 + 0.18, w, 0.7, label, size=lsize, color=GREY, align=align)


def source(s, t):
    txt(s, X0, 6.95, XW, 0.3, t, size=10, color=GREY, name="Source")


def notes(s, body):
    s.notes_slide.notes_text_frame.text = "[0:00–0:00] " + body


def title_only(title, body, dur):
    s = prs.slides.add_slide(L["Title Only"])
    s.shapes.title.text = title
    t = s.shapes.title   # one line of title, then a clear gap above the content at 1.95"
    t.left, t.top, t.width, t.height = Inches(X0), Inches(0.3), Inches(XW), Inches(1.22)
    notes(s, body)
    DUR.append(dur)
    return s


def photo(s, slug, x, y, w, h, alt):
    ratio = w / h
    out = f"{CACHE}/photo_{slug}_{ratio:.3f}.jpg"
    if not os.path.exists(out):
        im = Image.open(f"photos/{slug}.jpg").convert("RGB")
        iw, ih = im.size
        fx, fy = FOCUS.get(slug, (0.5, 0.5))
        if iw / ih > ratio:
            nw = int(ih * ratio); x0 = int(min(max(fx * iw - nw / 2, 0), iw - nw)); box = (x0, 0, x0 + nw, ih)
        else:
            nh = int(iw / ratio); y0 = int(min(max(fy * ih - nh / 2, 0), ih - nh)); box = (0, y0, iw, y0 + nh)
        im.crop(box).resize((int(1400 * min(1, ratio)), int(1400 * min(1, ratio) / ratio)), Image.LANCZOS).save(out, quality=90)
    p = s.shapes.add_picture(out, Inches(x), Inches(y), Inches(w), Inches(h))
    p.name = f"Photo {slug}"
    p._element.nvPicPr.cNvPr.set("descr", alt)
    return p


FOCUS = {"speaker": (0.25, 0.55), "camera": (0.6, 0.4), "doorbell": (0.62, 0.5), "lock": (0.5, 0.4), "thermostat": (0.55, 0.35),
         "lights": (0.45, 0.5), "plug": (0.5, 0.5), "router": (0.5, 0.6), "operator": (0.5, 0.6), "cloud": (0.5, 0.5)}
CREDITS = json.load(open("photos/credits.json", encoding="utf-8"))


def log_card(s, x, y, w, rows, size=14, name="Log", pad=0.25, lh=0.34):
    """light log card; rows: list of (label, value, kind) with kind in None|real|alias|gone|black|bold (bold = the answer)"""
    h = pad * 2 + lh * len(rows)
    rect(s, x, y, w, h, fill=WHITE, line=MIST, lw=1.5, radius=0.06, name=name)
    for i, (k, v, kind) in enumerate(rows):
        yy = y + pad + i * lh
        if k == "[record]":
            txt(s, x + pad, yy, w - 2 * pad, lh, "log record", size=size - 2, bold=True, color=GREY)
            continue
        txt(s, x + pad + 0.2, yy, 1.6, lh, k, size=size, color=GREY)
        vx = x + pad + 0.2 + 1.55
        if kind in ("real", "alias", "gone", "black"):
            chip(s, vx, yy - 0.02, v, kind, size=size - 1, h=lh - 0.02)
        else:
            txt(s, vx, yy, w - (vx - x) - pad, lh, v, size=size, bold=kind == "bold", color=TEAL if kind == "bold" else INK)
    return h


def bubble(s, x, y, w, parts, size=17, fill=WHITE, line=MIST, name="Question"):
    """a chat question: parts is a list of (text, kind) where kind None|real|alias|black"""
    h = 0.75
    rect(s, x, y, w, h, fill=fill, line=line, radius=0.3, name=name)
    cx = x + 0.3
    for t, kind in parts:
        if kind:
            cw = chip(s, cx, y + 0.16, t, kind, size=size - 2, h=0.43)
            cx += cw + 0.06
        else:
            tw = 0.118 * len(t) * size / 17
            txt(s, cx, y + 0.2, tw + 0.1, 0.4, t, size=size, color=INK)
            cx += tw
    return h


def bg(s, color=NAVY):
    b = rect(s, 0, 0, SW, SH, fill=color, name="Background")
    to_back(b)
    return b


# ------------------------------------------------------------------ IEEE citations, figure and table captions
# Reference text follows IEEE style; entries come from paper/refs.bib (Provence authors corrected against the
# ICLR 2025 proceedings: Chirkova, Formal, Nikoulina, Clinchant). Numbers are given in order of first citation.
REFTEXT = {
    "own": "Y. Wen and S. Zeng, “Keeping the referent in the DARK: Anchor-preserving prompt compression for privacy-aware inference on IoT logs,” COSC 723 Project Report, Khalifa Univ., Abu Dhabi, UAE, Dec. 2026. [Online]. Available: https://github.com/firesaku/PrivTrim-IoT",
    "pechome": "Y. Shan, Z. Liu, S. Li, B. Qian, J. Yao, Y. Guo, and H. Wang, “PEC-Home: Interpretation of progressively elliptical commands in smart homes,” in Findings Assoc. Comput. Linguistics: ACL 2026, 2026, arXiv:2606.18636.",
    "simuhome": "G. Seo, J. Yang, J. Pyo, N. Kim, J. Lee, and Y. Jo, “SimuHome: A temporal- and environment-aware benchmark for smart home LLM agents,” in Proc. Int. Conf. Learn. Represent. (ICLR), 2026, arXiv:2509.24282.",
    "smartbench": "Q. Zou, Z. Yan, Z. Xu, K. Gao, J. Xiao, and Y. Jiang, “SmartBench: Evaluating LLMs in smart homes with anomalous device states and behavioral contexts,” arXiv:2603.06636, 2026.",
    "privacylens": "Y. Shao, T. Li, W. Shi, Y. Liu, and D. Yang, “PrivacyLens: Evaluating privacy norm awareness of language models in action,” in Proc. Adv. Neural Inf. Process. Syst. (NeurIPS), Datasets and Benchmarks Track, 2024, arXiv:2409.00138.",
    "toolmem": "Y. Xiao, Y. Li, H. Wang, Y. Tang, and Z. Z. Wang, “ToolMem: Enhancing multimodal agents with learnable tool capability memory,” arXiv:2510.06664, 2025.",
    "llmlingua2": "Z. Pan et al., “LLMLingua-2: Data distillation for efficient and faithful task-agnostic prompt compression,” in Findings Assoc. Comput. Linguistics: ACL 2024, 2024.",
    "longllmlingua": "H. Jiang, Q. Wu, X. Luo, D. Zhang, C.-Y. Lin, and Y. Yang, “LongLLMLingua: Accelerating and enhancing LLMs in long context scenarios via prompt compression,” in Proc. 62nd Annu. Meeting Assoc. Comput. Linguistics (ACL), 2024.",
    "selective": "Y. Li, B. Dong, F. Guerin, and C. Lin, “Compressing context to enhance inference efficiency of large language models,” in Proc. Conf. Empirical Methods Natural Lang. Process. (EMNLP), 2023.",
    "cpc": "B. Liskavets, M. Ushakov, S. Roy, M. Klibanov, A. Etemad, and S. Luke, “Prompt compression with context-aware sentence encoding for fast and improved LLM inference,” in Proc. AAAI Conf. Artif. Intell., 2025.",
    "provence": "N. Chirkova, T. Formal, V. Nikoulina, and S. Clinchant, “Provence: Efficient and robust context pruning for retrieval-augmented generation,” in Proc. Int. Conf. Learn. Represent. (ICLR), 2025.",
    "quitox": "Y. Wang et al., “QUITO-X: A new perspective on context compression from the information bottleneck theory,” in Findings Assoc. Comput. Linguistics: EMNLP 2025, 2025, pp. 6841–6856.",
    "lexcomp": "S. Chokshi, “Lexical prompt compression for large language models: A training-free, deterministic pipeline with empirical Pareto analysis across eleven task categories,” arXiv:2609.13154, 2026.",
    "longbench": "Y. Bai et al., “LongBench: A bilingual, multitask benchmark for long context understanding,” in Proc. 62nd Annu. Meeting Assoc. Comput. Linguistics (ACL), 2024.",
    "qwen25": "Qwen Team, “Qwen2.5 technical report,” arXiv:2412.15115, 2024.",
    "mistral": "A. Q. Jiang et al., “Mistral 7B,” arXiv:2310.06825, 2023.",
}
CITED = []                      # keys in order of first citation


def cite(*keys):
    """IEEE in-text citation: [3], [1], [4] or a run [7]–[13]."""
    nums = []
    for k in keys:
        assert k in REFTEXT, k
        if k not in CITED:
            CITED.append(k)
        nums.append(CITED.index(k) + 1)
    nums = sorted(set(nums))
    runs, i = [], 0
    while i < len(nums):
        j = i
        while j + 1 < len(nums) and nums[j + 1] == nums[j] + 1:
            j += 1
        runs.append(f"[{nums[i]}]" if j - i < 2 else f"[{nums[i]}]–[{nums[j]}]")
        if 0 < j - i < 2:
            runs.extend(f"[{n}]" for n in nums[i + 1:j + 1])
        i = j + 1
    return ", ".join(runs)


FIGNO = [0]
TABNO = [0]
ROMAN = ["I", "II", "III", "IV", "V", "VI"]


def fig(s, text, kind="Fig."):
    """figure caption under the figure, IEEE style: 'Fig. 3. Text.' (kind=None: an unnumbered source note)"""
    if kind:
        FIGNO[0] += 1
        runs = [[(f"Fig. {FIGNO[0]}. ", {"bold": True, "color": INK}), (text, {"color": GREY})]]
    else:
        runs = [[(text, {"color": GREY})]]
    txt(s, X0, 6.86, XW, 0.45, runs, size=11, name="Caption")


def tabcap(s, text, y):
    """table caption above the table, IEEE style: 'TABLE I' then the title"""
    TABNO[0] += 1
    txt(s, X0, y, XW, 0.32, f"TABLE {ROMAN[TABNO[0] - 1]}", size=12, bold=True, color=INK, align=PP_ALIGN.CENTER)
    txt(s, X0, y + 0.3, XW, 0.32, text, size=12, color=GREY, align=PP_ALIGN.CENTER)


# ------------------------------------------------------------------ slide kinds
def section(n, sub, clip, dur=10):
    col, tint, name = SECTION[n]
    s = prs.slides.add_slide(L["Title Only"])
    bg(s)
    t = s.shapes.title
    t.left, t.top, t.width, t.height = Inches(X0), Inches(3.35), Inches(6.2), Inches(1.3)
    t.text = name
    for r in t.text_frame.paragraphs[0].runs:
        r.font.size = Pt(50)
        r.font.color.rgb = WHITE
        r.font.bold = True
    txt(s, X0, 1.85, 3.0, 1.4, f"0{n}", size=96, bold=True, color=col)
    txt(s, X0, 4.75, 5.9, 1.4, sub, size=20, color=hexc("C9D3E1"))
    # a still of this part from the v2 explainer, framed in the part's colour
    pw = 5.0
    ph = pw * 9 / 16
    px, py = SW - pw - 0.75, (SH - ph) / 2
    rect(s, px - 0.08, py - 0.08, pw + 0.16, ph + 0.16, fill=col, radius=0.04, name="Poster frame")
    s.shapes.add_picture(f"media/part{n}_still.png", Inches(px), Inches(py), Inches(pw), Inches(ph))
    notes(s, NOTES[name] if name in NOTES else f"Part {n}.")
    DUR.append(dur)
    return s


def video(title, clip, dur_label, caption, n, dur):
    col, tint, _ = SECTION[n]
    s = title_only(title, NOTES.get(title, "Play the clip."), dur)
    w = 7.9
    h = w * 9 / 16
    x = X0 + (XW - w) / 2
    y = 2.0
    rect(s, x - 0.1, y - 0.1, w + 0.2, h + 0.2, fill=tint, radius=0.04, name="Video frame")
    mv = s.shapes.add_movie(f"media/{clip}.mp4", Inches(x), Inches(y), Inches(w), Inches(h),
                            poster_frame_image=f"media/{clip}_poster.png", mime_type="video/mp4")
    mv.name = f"Video {clip}"
    cw = 1.25
    rect(s, x, y + h + 0.2, cw, 0.36, fill=col, radius=0.5, name="Clip length")
    txt(s, x, y + h + 0.2, cw, 0.36, f"▶  {dur_label}", size=13, bold=True, color=WHITE, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
    txt(s, x + cw + 0.2, y + h + 0.23, w - cw - 0.2, 0.36, caption, size=14, color=GREY)
    return s


def style_axis(ax, fmt, size=12):
    ax.tick_labels.font.size = Pt(size)
    ax.tick_labels.font.color.rgb = GREY
    ax.tick_labels.number_format = fmt
    ax.tick_labels.number_format_is_linked = False


# ================================================================== slides
# 1 · Title
s = prs.slides.add_slide(L["Title Slide Nega"])
s.shapes.title.text = "Keeping the Referent in the DARK"
s.placeholders[1].text = "Anchor-preserving prompt compression for privacy-aware inference on IoT logs"
s.placeholders[1].text_frame.paragraphs[0].line_spacing = 1.0
for r in s.placeholders[1].text_frame.paragraphs[0].runs:
    r.font.size = Pt(24)
sub = s.placeholders[1]
tt = s.shapes.title
tt.left, tt.top, tt.width, tt.height = Inches(0.67), Inches(2.35), Inches(12.0), Inches(1.0)
for r in tt.text_frame.paragraphs[0].runs:
    r.font.size = Pt(46)
sub.left, sub.top, sub.width, sub.height = Inches(0.67), Inches(3.5), Inches(12.0), Inches(0.6)
for r in sub.text_frame.paragraphs[0].runs:
    r.font.size = Pt(19)
s.placeholders[10].text = "Khalifa University"
for k, (who, sid) in enumerate((("Yukun Wen", "100069961"), ("Shijie Zeng", "100065732"))):
    x = SW / 2 - 3.1 + k * 3.3
    txt(s, x, 4.6, 2.9, 0.42, who, size=20, bold=True, color=NAVY, align=PP_ALIGN.CENTER)
    txt(s, x, 5.02, 2.9, 0.34, sid, size=14, color=GREY, align=PP_ALIGN.CENTER)
txt(s, 1.17, 5.62, 11.0, 0.36, "Course Project for COSC-723-Cyber Sec in Intrnt of ThinApp", size=15, color=INK, align=PP_ALIGN.CENTER)
txt(s, 1.17, 6.0, 11.0, 0.36, "Instructor: Davor Svetinovic", size=15, color=INK, align=PP_ALIGN.CENTER)
notes(s, "Good morning. I'm Yukun Wen, presenting with Shijie Zeng. Our project is about a simple problem: an engineer "
         "pastes a device log into a chatbot and asks about one customer. The customer's account number must stay secret, "
         "but the question needs it.")
DUR.append(30)


def table(s, x, y, widths, rows, header, size=13, row_h=0.48):
    """IEEE-style data table: navy header row, light banded body"""
    tb = s.shapes.add_table(len(rows) + 1, len(widths), Inches(x), Inches(y), Inches(sum(widths)), Inches(row_h * (len(rows) + 1))).table
    for j, w in enumerate(widths):
        tb.columns[j].width = Inches(w)
    for i, row in enumerate([header] + rows):
        tb.rows[i].height = Inches(row_h)
        for j, val in enumerate(row):
            cell = tb.cell(i, j)
            cell.fill.solid()
            cell.fill.fore_color.rgb = NAVY if i == 0 else (T_GREY if i % 2 == 0 else WHITE)
            cell.margin_left = cell.margin_right = Inches(0.12)
            cell.margin_top = cell.margin_bottom = Inches(0.04)
            cell.vertical_anchor = MSO_ANCHOR.MIDDLE
            tf = cell.text_frame
            tf.word_wrap = True
            tf.text = str(val)
            if not str(val):
                continue
            r = tf.paragraphs[0].runs[0]
            r.font.size = Pt(size)
            r.font.bold = i == 0 or (j == 0 and row[0] != "")
            r.font.color.rgb = WHITE if i == 0 else (NAVY if j == 0 else INK)
    el = s.shapes[-1]._element.graphic.graphicData.tbl
    el.tblPr.set("firstRow", "0")
    el.tblPr.set("bandRow", "0")
    return tb


# 2 · Where these logs come from: a photo wall
s = title_only("Where these logs come from", (
    "Smart homes are full of devices: speakers, cameras, doorbells, locks, thermostats, plugs, routers. Each one writes "
    "a log: what it did, when, and for which account. Every record in these logs carries private values: account "
    "numbers, serial numbers, e-mails, phone numbers. And the logs are long. One log in our test set has almost "
    "twenty thousand tokens."), 40)
devices = [("speaker", "Smart speaker"), ("camera", "Camera"), ("doorbell", "Doorbell"), ("lock", "Smart lock"),
           ("thermostat", "Thermostat"), ("lights", "Hub & lights"), ("plug", "Smart plug"), ("router", "Wi-Fi router")]
tw, gap = (XW - 3 * 0.18) / 4, 0.18
th = 1.7
for i, (slug, name) in enumerate(devices):
    r, c = divmod(i, 4)
    x, y = X0 + c * (tw + gap), 1.95 + r * (th + gap)
    photo(s, slug, x, y, tw, th, f"Photo: {name.lower()}")
    lw = 0.13 * len(name) + 0.4
    rect(s, x + 0.12, y + th - 0.5, lw, 0.38, fill=NAVY, radius=0.5, name=f"Label {name}")
    txt(s, x + 0.12, y + th - 0.5, lw, 0.38, name, size=12, bold=True, color=WHITE, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
y = 1.95 + 2 * th + gap + 0.2
txt(s, X0, y + 0.06, 2.4, 0.4, "Every record holds", size=16, bold=True, color=NAVY)
cx = X0 + 2.4
for lab in ("accounts", "serials", "e-mails", "phones"):
    cw = chip(s, cx, y, lab, "real", size=14, h=0.46)
    cx += cw + 0.12
txt(s, X0 + 7.0, y - 0.1, XW - 7.0, 0.7,
    [[("up to 19,838", {"bold": True, "color": BLUE, "size": 24}), ("  tokens per log", {"color": GREY, "size": 13})]], size=13, align=PP_ALIGN.RIGHT)
fig(s, "Smart-home devices and the private values their logs hold (photos: Wikimedia Commons, see Image credits). "
    f"Our test logs {cite('own')} come from PEC-Home {cite('pechome')}, SimuHome {cite('simuhome')}, "
    f"SmartBench {cite('smartbench')}, PrivacyLens {cite('privacylens')} and ToolMem {cite('toolmem')}.")

# 3 · How a log reaches a language model
s = title_only("How a log reaches a chatbot", (
    "How does such a log end up in a chatbot? The devices report to the vendor's cloud, the cloud collects the events "
    "into a log, and when something breaks, an engineer pastes the log into a chatbot and asks about one customer: "
    "which device belongs to the customer Alan? The chatbot runs outside the company. So the name in the question is "
    "exactly the value that must not leave."), 40)
nw, ng = 1.78, 0.5
ny, nph = 2.45, 1.55
steps = [("thermostat", "Home devices"), ("cloud", "Cloud server"), ("LOG", "Operation logs"), ("operator", "Engineer"), ("CHAT", "LLM")]
for i, (slug, name) in enumerate(steps):
    x = X0 + i * (nw + ng)
    if slug == "LOG":
        rect(s, x, ny, nw, nph, fill=WHITE, line=MIST, lw=1.5, name="Log screen")
        for k, (t_, c_, b_) in enumerate([("customer: Alan", CORAL, True), ("plan: basic", INK, False), ("device: porch camera", INK, False),
                                          ("customer: Bob", CORAL, True), ("device: hall lamp", INK, False)]):
            txt(s, x + 0.12, ny + 0.12 + k * 0.27, nw - 0.2, 0.27, t_, size=10, bold=b_, color=c_)
    elif slug == "CHAT":
        rect(s, x, ny, nw, nph, fill=T_CORAL, name="LLM panel")
        icon(s, "bot", x + nw / 2 - 0.5, ny + 0.3, 1.0, CORAL)
    else:
        photo(s, slug, x, ny, nw, nph, f"Photo: {name.lower()}")
    txt(s, x, ny + nph + 0.12, nw, 0.35, name, size=15, bold=True, color=CORAL if slug == "CHAT" else NAVY, align=PP_ALIGN.CENTER)
    if i < 4:
        arrow(s, x + nw + 0.08, ny + nph / 2, x + nw + ng - 0.08, ny + nph / 2, color=CORAL if i == 3 else BLUE, w=3)
rect(s, X0 - 0.15, ny - 0.2, 4 * nw + 3 * ng + 0.3, nph + 0.85, line=BLUE, lw=1.5, dash=MSO_LINE_DASH_STYLE.DASH, name="Company boundary")
txt(s, X0 - 0.15, ny - 0.55, 4, 0.3, "Inside the company", size=13, bold=True, color=BLUE)
txt(s, X0 + 4 * (nw + ng) - 0.1, ny - 0.55, nw + 0.3, 0.3, "Outside", size=13, bold=True, color=CORAL, align=PP_ALIGN.CENTER)
bubble(s, X0, 5.3, 6.6, [("Which device belongs to ", None), ("Alan", "real"), ("?", None)], name="Engineer question")
icon(s, "alert", X0 + 6.95, 5.25, 0.85, CORAL)
txt(s, X0 + 8.0, 5.2, XW - 8.0, 1.0, [[("The question needs the name, ", {}), ("but the name must not leave.", {"bold": True, "color": CORAL})]], size=17, anchor=MSO_ANCHOR.MIDDLE)
fig(s, f"How a device log reaches an outside chatbot; an illustration of the setting in {cite('own')}. Photos: Wikimedia Commons.")

# 4 · Roadmap
s = title_only("Roadmap", "The talk has four parts: the problem, our method, the evidence, and what can still break it.", 20)
cw, cg = (XW - 3 * 0.3) / 4, 0.3
for n in (1, 2, 3, 4):
    col, tint, name = SECTION[n]
    x = X0 + (n - 1) * (cw + cg)
    rect(s, x, 2.45, cw, 3.4, fill=tint, radius=0.06, name=f"Part card {n}")
    rect(s, x + 0.3, 2.75, 1.1, 1.1, fill=col, shape=MSO_SHAPE.OVAL, name=f"Part number {n}")
    txt(s, x + 0.3, 2.75, 1.1, 1.1, f"0{n}", size=30, bold=True, color=WHITE, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
    txt(s, x + 0.3, 4.1, cw - 0.4, 0.4, name, size=18, bold=True, color=NAVY)
    txt(s, x + 0.3, 4.65, cw - 0.6, 1.2, ["The secret is also the pointer", "Keep the record, rename the secret",
                                          "Same accuracy, no leaks", "What can break it"][n - 1], size=15, color=GREY)

# ---------------------------------------------------------------- Part 1 · the problem
section(1, "The secret value is also what the question points to", "clip1_problem")

# 6 · the conflict
s = title_only("One value, two jobs", (
    "Here is the example we will follow all talk. A record in the log belongs to the customer Alan, and the answer, "
    "porch camera, sits a few lines below. The engineer asks: which device belongs to Alan? The name Alan has two jobs "
    "at once. Job one: it is a secret, so it must not leave the company. Job two: it is the pointer, the only way the "
    "question can tell which record it means. Hide it and the question breaks; keep it and the secret leaks. In our test "
    "set the secrets are account IDs, e-mails and phone numbers, but the problem is the same. We have 2,728 such cases."), 50)
log_card(s, X0, 2.0, 4.6, [("[record]", "", None), ("customer", "Alan", "real"), ("plan", "basic", None),
                           ("room", "living room", None), ("status", "online", None), ("device", "porch camera", "bold")], size=16, lh=0.5)
txt(s, X0, 5.55, 4.6, 0.4, [[("answer: ", {"color": GREY}), ("porch camera", {"bold": True, "color": TEAL})]], size=15)
bubble(s, X0 + 5.1, 2.0, 5.8, [("Which device belongs to ", None), ("Alan", "real"), ("?", None)], size=18, name="Question")
arrow(s, X0 + 5.35, 2.6, X0 + 2.95, 2.95, color=CORAL, w=2.5, name="Points at")
jobs = [("lock", CORAL, T_CORAL, "Job 1 · a secret", "must not leave the company"),
        ("router", BLUE, T_BLUE, "Job 2 · a pointer", "the question needs it to find Alan's record")]
for k, (ic, col, tint, head_, body) in enumerate(jobs):
    y = 3.05 + k * 1.3
    rect(s, X0 + 5.1, y, 5.8, 1.12, fill=tint, radius=0.1, name=head_)
    icon(s, ic, X0 + 5.3, y + 0.18, 0.76, col)
    txt(s, X0 + 6.25, y + 0.14, 4.5, 0.45, head_, size=19, bold=True, color=col)
    txt(s, X0 + 6.25, y + 0.58, 4.5, 0.45, body, size=15, color=INK)
txt(s, X0 + 5.1, 5.75, 5.8, 0.5, [[("Hide it: ", {"bold": True, "color": NAVY}), ("the question breaks.  ", {"color": INK}),
                                   ("Keep it: ", {"bold": True, "color": NAVY}), ("the secret leaks.", {"color": INK})]], size=15)
fig(s, f"One value, two jobs. Simplified example: the name stands for the secrets in our test set (account IDs, e-mails, phone numbers) {cite('own')}.")

# 7 · both fixes fail, each with the same example
s = title_only("Both usual fixes fail", (
    "There are two usual fixes, and both fail on this example. Left, masking: black out the name everywhere. Nothing "
    "leaks, but the question now asks about a blank, so the model cannot find the record. F1 drops to 0.17. Right, "
    "compression: keep only the lines that look important. The line with the porch camera looks ordinary, so it is "
    "dropped, while the name line looks important and is kept, and the question still contains the name. So the answer "
    "is lost and the secret leaks. Published compressors lose the answer record in 11 to 54 percent of cases and leak in "
    "92.6 to 100 percent. And neither method warns you: both still print an answer."), 75)
hw = (XW - 0.4) / 2
for k, (head, col) in enumerate((("Masking: black it out", INK), ("Compression: keep \"important\" lines", VIOLET))):
    x = X0 + k * (hw + 0.4)
    rect(s, x, 1.95, hw, 4.2, fill=T_GREY if k == 0 else T_VIOLET, radius=0.05, name=f"Panel {k}")
    txt(s, x + 0.3, 2.05, hw - 0.6, 0.45, head, size=18, bold=True, color=col)
x = X0
bubble(s, x + 0.3, 2.6, hw - 0.6, [("Which device belongs to ", None), ("XXXXX", "black"), ("?", None)], size=15, name="Masked question")
txt(s, x + 0.3, 3.42, 3.6, 0.3, "the log after masking", size=12, color=GREY)
log_card(s, x + 0.3, 3.72, 3.6, [("customer", "XXXXX", "black"), ("device", "porch camera", None)], size=13, lh=0.38, pad=0.2)
txt(s, x + 4.0, 3.5, 0.9, 1.3, "?", size=72, bold=True, color=CORAL, align=PP_ALIGN.CENTER)
stat(s, x + 0.3, 5.0, hw - 0.6, "F1 0.17", "the question points at nothing", color=CORAL, vsize=30, lsize=13)
x = X0 + hw + 0.4
bubble(s, x + 0.3, 2.6, hw - 0.6, [("Which device belongs to ", None), ("Alan", "real"), ("?", None)], size=15, name="Compressed question")
txt(s, x + 0.3, 3.42, 3.6, 0.3, "the log after compression", size=12, color=GREY)
log_card(s, x + 0.3, 3.72, 3.6, [("customer", "Alan", "real"), ("status", "online", None), ("device", "dropped", "gone")], size=13, lh=0.36, pad=0.18)
txt(s, x + 4.05, 3.75, hw - 4.25, 1.2, [[("answer lost", {"bold": True, "color": CORAL})], [("name leaks", {"bold": True, "color": CORAL})]], size=15)
stat(s, x + 0.3, 5.15, 2.3, "11–54%", "answer record lost", color=VIOLET, vsize=28, lsize=13)
stat(s, x + 2.7, 5.15, 2.3, "92.6–100%", "cases that leak", color=CORAL, vsize=28, lsize=13)
txt(s, X0, 6.28, XW, 0.45, [[("Masking loses the pointer", {"bold": True, "color": INK}), ("   ·   ", {"color": GREY}),
                             ("compression loses the answer", {"bold": True, "color": VIOLET}), ("   ·   neither one warns you", {"color": GREY})]], size=16)
fig(s, f"The same example under masking (+ LLMLingua-2 {cite('llmlingua2')}) and under published compressors "
       f"{cite('llmlingua2', 'longllmlingua', 'selective', 'cpc', 'provence', 'quitox', 'lexcomp')}; rates over 2,728 cases, 50% budget {cite('own')}.")

# 8 · threat model: where DARK plugs in, with two examples (home router first, then the tested company setting)
s = title_only("Threat model: who sees the prompt", (
    "Who sees the prompt, and where does DARK sit? Two examples. First, a home router. The home's devices report to the "
    "router, the local processor, which only builds the prompt and sends it to a language model outside the home. DARK "
    "runs on the router, right before the prompt is sent: Alan becomes User A, only User A leaves the home, and the map "
    "and the key stay at home. Same rule, but we did not test this setting. Second, company support, the setting we "
    "tested on 2,728 cases. The devices report to the cloud server, the events go into the operation logs, and an "
    "engineer asks the model about one customer. DARK sits between the engineer and the model, inside the company. In "
    "both cases the model provider is not trusted: it can read and store every prompt. Think of a hosted Qwen2.5-7B or "
    "Mistral-7B, the two models in our tests."), 75)
nw8, nh8 = 1.2, 0.85
step8 = (XW - nw8) / 5
xs8 = [X0 + i * step8 for i in range(6)]
rows8 = [("Example 1 · home router", "same rule · not tested", GREY, T_GREY, "Inside the home",
          [(0, "thermostat", "Home devices"), (1, "router", "Router (local processor)")]),
         ("Example 2 · company support", "✓ tested on 2,728 cases", TEAL, T_TEAL, "Inside the company",
          [(0, "thermostat", "Home devices"), (1, "cloud", "Cloud server"), (2, "LOG", "Operation logs"), (3, "operator", "Engineer")])]
for r, (title, tag, tcol, ttint, zone, nodes) in enumerate(rows8):
    y0 = 1.85 + r * 2.45
    txt(s, X0 - 0.1, y0, 6.0, 0.4, title, size=17, bold=True, color=NAVY)
    rect(s, X0 + 3.9, y0 + 0.03, 2.7, 0.36, fill=ttint, radius=0.5, name=f"Tag {r}")
    txt(s, X0 + 3.9, y0 + 0.03, 2.7, 0.36, tag, size=12, bold=True, color=tcol, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
    ny = y0 + 0.85
    zx1 = xs8[4] + nw8 + 0.16
    rect(s, X0 - 0.15, ny - 0.38, zx1 - X0 + 0.15, nh8 + 1.05, fill=T_BLUE, radius=0.06, name=f"Trusted zone {r}")
    rect(s, X0 - 0.15, ny - 0.38, zx1 - X0 + 0.15, nh8 + 1.05, line=BLUE, lw=1.25, dash=MSO_LINE_DASH_STYLE.DASH, radius=0.06, name=f"Trusted border {r}")
    txt(s, X0 - 0.05, ny - 0.36, 3.0, 0.3, zone, size=11, bold=True, color=BLUE)
    rect(s, xs8[5] - 0.16, ny - 0.38, nw8 + 0.32, nh8 + 1.05, fill=T_CORAL, radius=0.06, name=f"Outside zone {r}")
    txt(s, xs8[5] - 0.16, ny + nh8 + 0.38, nw8 + 0.32, 0.28, "Outside", size=11, bold=True, color=CORAL, align=PP_ALIGN.CENTER)
    for i, slug, name in nodes:
        x = xs8[i]
        if slug == "LOG":
            rect(s, x, ny, nw8, nh8, fill=WHITE, line=MIST, lw=1.25, name="Log screen 8")
            for k in range(4):
                rect(s, x + 0.12, ny + 0.14 + k * 0.17, nw8 * (0.55 + 0.1 * (k % 3)), 0.07, fill=CORAL if k == 1 else MIST, name=f"Log line {k}")
        else:
            photo(s, slug, x, ny, nw8, nh8, f"Photo: {name.lower()}")
        txt(s, x - 0.3, ny + nh8 + 0.05, nw8 + 0.6, 0.3, name, size=11, bold=True, color=NAVY, align=PP_ALIGN.CENTER)
    for (i1, _, _), (i2, _, _) in zip(nodes, nodes[1:]):
        arrow(s, xs8[i1] + nw8 + 0.06, ny + nh8 / 2, xs8[i2] - 0.06, ny + nh8 / 2, color=GREY, w=2)
    # question + log (still holds Alan) -> DARK -> only User A leaves
    last = nodes[-1][0]
    a1, a2 = xs8[last] + nw8 + 0.06, xs8[4] - 0.06
    arrow(s, a1, ny + nh8 / 2, a2, ny + nh8 / 2, color=CORAL, w=2.5)
    chip(s, (a1 + a2) / 2 - 0.3, ny - 0.08, "Alan", "real", size=10, h=0.28)
    rect(s, xs8[4], ny, nw8, nh8, fill=BLUE, radius=0.12, name=f"DARK plug-in {r}")
    txt(s, xs8[4], ny + 0.1, nw8, 0.4, "DARK", size=18, bold=True, color=WHITE, align=PP_ALIGN.CENTER)
    txt(s, xs8[4], ny + 0.48, nw8, 0.3, "plug-in", size=11, color=WHITE, align=PP_ALIGN.CENTER)
    txt(s, xs8[4] - 0.3, ny + nh8 + 0.05, nw8 + 0.6, 0.3, "DARK runs here", size=11, bold=True, color=BLUE, align=PP_ALIGN.CENTER)
    txt(s, xs8[4] - 0.3, ny + nh8 + 0.3, nw8 + 0.6, 0.28, "map + key stay here", size=9.5, color=GREY, align=PP_ALIGN.CENTER)
    b1, b2 = xs8[4] + nw8 + 0.06, xs8[5] - 0.06
    arrow(s, b1, ny + nh8 / 2, b2, ny + nh8 / 2, color=BLUE, w=2.5)
    chip(s, xs8[5] + nw8 / 2 - 0.42, ny - 0.72, "User A", "alias", size=10, h=0.28)
    txt(s, xs8[5] + nw8 / 2 - 1.5, ny - 0.72, 1.03, 0.28, "only", size=10, bold=True, color=BLUE, align=PP_ALIGN.RIGHT, anchor=MSO_ANCHOR.MIDDLE)
    rect(s, xs8[5], ny, nw8, nh8, fill=WHITE, line=CORAL, lw=1.5, radius=0.12, name=f"LLM {r}")
    icon(s, "bot", xs8[5] + nw8 / 2 - 0.3, ny + 0.12, 0.6, CORAL)
    txt(s, xs8[5] - 0.3, ny + nh8 + 0.05, nw8 + 0.6, 0.3, "LLM provider", size=11, bold=True, color=CORAL, align=PP_ALIGN.CENTER)
fig(s, f"Where DARK plugs in, and who sees the prompt {cite('own')}. The LLM provider is not trusted. A leak means a secret value appears in the "
       "prompt or the answer: whole, as a piece (6 characters; 8 for phones), or reworded.")

# ---------------------------------------------------------------- Part 2 · the method
section(2, "Keep the whole record, rename the secret, use the same name in the question", "clip2_method")

# 10 · keep the whole record: three strategies side by side
s = title_only("Keep the whole record, not just one line", (
    "First observation. In these logs the answer lives in the customer's own record, usually a few lines below the "
    "name line. Look at three ways to shorten Alan's record. Keep the lines that look important: the device line looks "
    "ordinary and is often dropped; the answer survives in only 47.5 percent of cases. Always keep the name line: still "
    "not enough, 57.6 percent, because the answer is on another line. Keep the whole record: the answer "
    "survives every time. That is what DARK does."), 70)
cards3 = [("Keep lines that look important", GREY, MIST, [True, False, True, False], "47.5%", 0.475),
          ("Always keep the name line", BLUE, hexc("9DB4D9"), [True, True, False, False], "57.6%", 0.576),
          ("Keep the whole record", TEAL, TEAL, [True, True, True, True], "100%", 1.0)]
rows3 = [("customer", "Alan"), ("plan", "basic"), ("status", "online"), ("device", "porch camera")]
cw3 = (XW - 2 * 0.35) / 3
for k, (head_, col, barcol, keep, pct, val) in enumerate(cards3):
    x = X0 + k * (cw3 + 0.35)
    rect(s, x, 1.95, cw3, 4.7, fill=T_TEAL if k == 2 else T_GREY, radius=0.05, name=f"Strategy {k}")
    txt(s, x + 0.25, 2.08, cw3 - 0.5, 0.75, head_, size=16, bold=True, color=col if k else NAVY)
    rect(s, x + 0.25, 2.85, cw3 - 0.5, 1.9, fill=WHITE, line=MIST, lw=1.5, radius=0.06, name=f"Record {k}")
    for i, ((key, v), kept) in enumerate(zip(rows3, keep)):
        y = 2.98 + i * 0.43
        txt(s, x + 0.42, y, 1.2, 0.35, key, size=12, color=GREY if kept else MIST)
        if i == 0 and kept:
            chip(s, x + 1.45, y - 0.02, v, "real", size=11, h=0.32)
        else:
            txt(s, x + 1.48, y, 1.7, 0.35, v, size=12, bold=i == 3, color=(TEAL if i == 3 else INK) if kept else MIST)
        if not kept:
            arrow(s, x + 0.4, y + 0.17, x + cw3 - 0.45, y + 0.17, color=CORAL, w=1.5, head=False)
    if k == 2:
        rect(s, x + 0.17, 2.77, cw3 - 0.34, 2.06, line=TEAL, lw=3, radius=0.07, name="Whole record frame")
    ok = keep[3]
    rect(s, x + cw3 / 2 - 0.3, 4.95, 0.6, 0.6, fill=TEAL if ok else CORAL, shape=MSO_SHAPE.OVAL, name=f"Mark {k}")
    txt(s, x + cw3 / 2 - 0.3, 4.95, 0.6, 0.6, "✓" if ok else "✕", size=22, bold=True, color=WHITE, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
    rect(s, x + 0.25, 5.75, (cw3 - 0.5) * val, 0.26, fill=barcol, radius=0.5, name=f"Bar {k}")
    txt(s, x + 0.25, 6.07, cw3 - 0.5, 0.45, [[(pct, {"bold": True, "color": TEAL if k == 2 else col, "size": 22}), ("  answer kept", {"color": GREY, "size": 13})]], size=13)
fig(s, f"Three ways to shorten the same record; the share of cases whose answer record survives (n = 2,728) {cite('own')}.")

# 11 · two questions, four actions
s = title_only("DARK asks two questions about every line", (
    "DARK looks at every line of the log and asks two yes-or-no questions. One: is it sensitive, does it hold a value from "
    "the secret list? Two: is it needed, is it inside the record that the question asks about? The two answers give "
    "four actions. Sensitive and needed: rename it, Alan becomes User A. Sensitive but not needed, like another "
    "customer, Bob: delete it. Needed and harmless, like the device line: keep it. Everything else fills the space "
    "that is left."), 70)
qcards = [("1", "Is it sensitive?", "Does the line hold a value from the secret list?", CORAL, T_CORAL),
          ("2", "Is it needed?", "Is the line inside the record the question asks about?", BLUE, T_BLUE)]
for k, (n_, q, d, col, tint) in enumerate(qcards):
    y = 1.95 + k * 1.75
    rect(s, X0, y, 3.4, 1.55, fill=tint, radius=0.08, name=f"Question {n_}")
    rect(s, X0 + 0.2, y + 0.22, 0.55, 0.55, fill=col, shape=MSO_SHAPE.OVAL, name=f"Q number {n_}")
    txt(s, X0 + 0.2, y + 0.22, 0.55, 0.55, n_, size=18, bold=True, color=WHITE, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
    txt(s, X0 + 0.9, y + 0.2, 2.4, 0.45, q, size=17, bold=True, color=NAVY)
    txt(s, X0 + 0.25, y + 0.82, 3.0, 0.7, d, size=13, color=INK)
rect(s, X0, 5.5, 3.4, 1.2, fill=T_TEAL, radius=0.08, name="No training")
txt(s, X0 + 0.2, 5.58, 3.0, 1.1, ["✓ no training", "✓ no extra model", "✓ never looks at the answer"], size=13, bold=True, color=NAVY, spacing=2)
gx, gy, cw2, chh = X0 + 4.85, 2.45, 2.98, 1.95
txt(s, gx, 2.0, cw2, 0.4, "needed", size=15, bold=True, color=BLUE, align=PP_ALIGN.CENTER)
txt(s, gx + cw2 + 0.12, 2.0, cw2, 0.4, "not needed", size=15, bold=True, color=GREY, align=PP_ALIGN.CENTER)
txt(s, gx - 1.45, gy + 0.75, 1.35, 0.5, "sensitive", size=15, bold=True, color=CORAL, align=PP_ALIGN.RIGHT)
txt(s, gx - 1.45, gy + chh + 0.87, 1.35, 0.5, "harmless", size=15, bold=True, color=GREY, align=PP_ALIGN.RIGHT)
cells = [(0, 0, "rename", AMBER, T_AMBER, ("Alan", "real"), ("[User A]", "alias"), "the customer we ask about"),
         (0, 1, "delete", CORAL, T_CORAL, ("Bob", "real"), ("removed", "gone"), "another customer, not asked about"),
         (1, 0, "keep", TEAL, T_TEAL, ("device: porch camera", None), None, "the answer line"),
         (1, 1, "fill", BLUE, T_BLUE, ("status: online", None), None, "other lines, only if space is left")]
for r_, c_, op, col, tint, a, b, why in cells:
    x, y = gx + c_ * (cw2 + 0.12), gy + r_ * (chh + 0.12)
    rect(s, x, y, cw2, chh, fill=tint, radius=0.08, name=f"Cell {op}")
    txt(s, x + 0.22, y + 0.12, cw2 - 0.44, 0.5, op, size=24, bold=True, color=col)
    if b:
        w1 = chip(s, x + 0.2, y + 0.8, a[0], a[1], size=11, h=0.36)
        txt(s, x + 0.2 + w1, y + 0.77, 0.3, 0.4, "→", size=16, bold=True, color=GREY, align=PP_ALIGN.CENTER)
        chip(s, x + 0.5 + w1, y + 0.8, b[0], b[1], size=11, h=0.36)
    else:
        txt(s, x + 0.22, y + 0.82, cw2 - 0.44, 0.4, a[0], size=15, bold=True, color=col)
    txt(s, x + 0.22, y + 1.35, cw2 - 0.44, 0.5, why, size=13, color=GREY)
fig(s, f"The two questions DARK asks about every line, and the action each pair of answers selects {cite('own')}.")

# 12 · DARK step by step, with the running example
s = title_only("DARK step by step: one example", (
    "Now the whole method on our example, in five steps. Step one, split: cut the log into lines and group them into "
    "records, one per customer. Step two, find: the question names Alan, so Alan's record is the one we need. Step "
    "three, label: ask the two questions for every line. Step four, act: rename Alan to User A, delete Bob, keep the "
    "porch camera line, and mark harmless lines that are not needed, like status online, as fill: optional lines. Step "
    "five, fit: write the same new name into the question, then pack the budget, half the log. Alan's record goes in "
    "first; then the fill lines go in until the budget is full; whatever is left is dropped. The model gets a short prompt with "
    "no secret in it, and the question still points at the right record."), 80)
mods = [("1", "Split", "cut the log into lines, group them into records"),
        ("2", "Find", "find the record the question asks about"),
        ("3", "Label", "ask the two questions for every line"),
        ("4", "Act", "rename, delete, keep or fill"),
        ("5", "Fit", "rename the question too; fit the budget")]
mw, mg = (XW - 4 * 0.22) / 5, 0.22
for k, (n_, name, what) in enumerate(mods):
    x = X0 + k * (mw + mg)
    rect(s, x, 1.95, mw, 4.75, fill=T_AMBER if k in (3, 4) else T_GREY, radius=0.06, name=f"Step {name}")
    rect(s, x + 0.15, 2.08, 0.5, 0.5, fill=AMBER, shape=MSO_SHAPE.OVAL, name=f"Step number {n_}")
    txt(s, x + 0.15, 2.08, 0.5, 0.5, n_, size=16, bold=True, color=NAVY, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
    txt(s, x + 0.75, 2.1, mw - 0.85, 0.45, name, size=18, bold=True, color=NAVY)
    txt(s, x + 0.15, 2.7, mw - 0.3, 0.8, what, size=12, color=INK)
    if k < 4:
        arrow(s, x + mw + 0.02, 2.33, x + mw + mg - 0.02, 2.33, color=AMBER, w=2.5)
MW = mw - 0.3


def mini(x, y, rows, w=MW):
    """tiny log: rows of (label, kind, tag) where kind real|alias|gone|text|answer|dim"""
    for i, (lab, kind, tag) in enumerate(rows):
        yy = y + i * 0.42
        if kind in ("real", "alias", "gone"):
            chip(s, x, yy, lab, kind, size=9, h=0.3)
        else:
            rect(s, x, yy, w - (0.55 if tag else 0), 0.3, fill=WHITE, line=MIST, radius=0.2, name=f"Mini {lab}")
            txt(s, x + 0.08, yy + 0.04, w - 0.6, 0.26, lab, size=9, bold=kind == "answer",
                color=TEAL if kind == "answer" else (GREY if kind == "dim" else INK))
        if tag:
            txt(s, x + w - 0.5, yy + 0.02, 0.5, 0.28, tag, size=9, bold=True, color=NAVY, align=PP_ALIGN.RIGHT)


ex_y = 3.6
# 1 split: two records
for j, (acc, dev) in enumerate((("Alan", "porch camera"), ("Bob", "hall lamp"))):
    x = X0 + 0.15
    rect(s, x, ex_y + j * 1.35, MW, 1.2, line=GREY, lw=1.25, radius=0.08, dash=MSO_LINE_DASH_STYLE.DASH, name=f"Split record {j}")
    txt(s, x + 0.08, ex_y + j * 1.35 + 0.04, MW, 0.25, f"record {j + 1}", size=9, bold=True, color=GREY)
    mini(x + 0.08, ex_y + j * 1.35 + 0.32, [(acc, "real", ""), (dev, "text", "")], w=MW - 0.16)
# 2 find: the question names Alan -> his record
x = X0 + (mw + mg) + 0.15
txt(s, x, ex_y, MW, 0.3, "question asks about", size=10, color=GREY)
chip(s, x, ex_y + 0.3, "Alan", "real", size=11, h=0.32)
arrow(s, x + 0.6, ex_y + 0.7, x + 0.6, ex_y + 1.15, color=BLUE, w=2)
rect(s, x, ex_y + 1.2, MW, 0.9, fill=T_BLUE, line=BLUE, lw=2, radius=0.08, name="Found record")
txt(s, x + 0.1, ex_y + 1.3, MW - 0.2, 0.7, [[("Alan’s record", {"bold": True, "color": BLUE})], [("is the one we need", {"color": INK})]], size=11)
# 3 label: S / N tags
x = X0 + 2 * (mw + mg) + 0.15
txt(s, x, ex_y, MW, 0.3, "S = sensitive  N = needed", size=9, color=GREY)
mini(x, ex_y + 0.35, [("Alan", "real", "S N"), ("porch camera", "answer", "N"), ("Bob", "real", "S"), ("status online", "dim", "–")])
# 4 act: the four actions
x = X0 + 3 * (mw + mg) + 0.15
txt(s, x, ex_y, MW, 0.3, "after the actions", size=9, color=GREY)
mini(x, ex_y + 0.35, [("[User A]", "alias", "rename"), ("porch camera", "answer", "keep"), ("removed", "gone", "delete"), ("status online", "text", "fill")])
rect(s, x - 0.05, ex_y + 2.05, MW + 0.1, 1.0, fill=T_BLUE, radius=0.08, name="Fill note")
txt(s, x + 0.03, ex_y + 2.1, MW - 0.06, 0.95, [[("fill", {"bold": True, "color": BLUE}), (" = harmless and not needed: kept only if space is left (step 5)", {"color": INK})]], size=10)
# 5 fit: renamed question + budget
x = X0 + 4 * (mw + mg) + 0.15
txt(s, x, ex_y, MW, 0.3, "question sent", size=9, color=GREY)
rect(s, x, ex_y + 0.3, MW, 0.75, fill=WHITE, line=MIST, radius=0.2, name="Renamed question")
txt(s, x + 0.1, ex_y + 0.36, MW - 0.2, 0.3, "Which device belongs to", size=9, color=INK)
chip(s, x + 0.1, ex_y + 0.64, "[User A]?", "alias", size=10, h=0.3)
txt(s, x, ex_y + 1.15, MW, 0.3, "budget = 50% of the log", size=9, color=GREY)
rect(s, x, ex_y + 1.45, MW, 0.3, line=NAVY, lw=1.25, dash=MSO_LINE_DASH_STYLE.DASH, name="Budget box")
rect(s, x + 0.03, ex_y + 1.48, MW * 0.55, 0.24, fill=TEAL, name="Record first")
rect(s, x + 0.03 + MW * 0.55, ex_y + 1.48, MW * 0.4, 0.24, fill=BLUE, name="Then fill")
txt(s, x, ex_y + 1.85, MW, 1.2, [[("1 ", {"bold": True, "color": TEAL}), ("Alan's record goes in first", {"color": INK})],
                                 [("2 ", {"bold": True, "color": BLUE}), ("fill lines go in until the budget is full", {"color": INK})],
                                 [("3 ", {"bold": True, "color": GREY}), ("the rest is left out", {"color": INK})]], size=10, spacing=3)
fig(s, f"The five steps of DARK on the running example; each step is a fixed rule, no model is called {cite('own')}.")

# 13 · one shared map with a secret key: how the map is made and how the key protects it
s = title_only("How the map works, and why it needs a key", (
    "How is the map made? For each prompt, DARK gives every secret name in that log a stand-in letter: A, B, C. The "
    "simple way is alphabetical: Alan gets A, Bob gets B, Carol gets C. That is predictable. With a secret key, the "
    "order of the letters is shuffled by the key: here Alan gets A, Carol gets B, Bob gets C, and without the key no one "
    "can tell which letter belongs to whom. The same map is used for the question and the log, so both say User A. The "
    "map and the key never leave the company. Now the attack: someone who knows that Alan, Bob and Carol are in the log "
    "sorts the names and guesses A, B, C in order. Without the key every guess is right; with the key most guesses are "
    "wrong. Over 4,512 names: 100 percent found without the key, 19.1 percent with it, about one lucky guess in five."), 75)
names_ = ["Alan", "Bob", "Carol"]
txt(s, X0, 1.9, 5.9, 0.4, "1 · Make the map (new for every prompt)", size=16, bold=True, color=NAVY)
maps_ = [("No key: alphabetical", CORAL, T_CORAL, ["[User A]", "[User B]", "[User C]"], "predictable"),
         ("Secret key: order shuffled by the key", TEAL, T_TEAL, ["[User A]", "[User C]", "[User B]"], "unpredictable")]
for k, (head_, col, tint, letters, tag) in enumerate(maps_):
    y0 = 2.35 + k * 1.55
    rect(s, X0, y0, 5.9, 1.4, fill=tint, radius=0.08, name=f"Map {k}")
    if k == 1:
        icon(s, "lock", X0 + 0.15, y0 + 0.08, 0.42, AMBER, fg=NAVY)
    txt(s, X0 + (0.65 if k else 0.2), y0 + 0.1, 3.9, 0.35, head_, size=13, bold=True, color=col)
    txt(s, X0 + 4.3, y0 + 0.1, 1.45, 0.35, tag, size=12, bold=True, color=col, align=PP_ALIGN.RIGHT)
    x = X0 + 0.1
    for i, (nm, lt) in enumerate(zip(names_, letters)):
        w1 = chip(s, x, y0 + 0.7, nm, "real", size=9, h=0.32)
        txt(s, x + w1, y0 + 0.64, 0.2, 0.4, "→", size=13, bold=True, color=GREY, align=PP_ALIGN.CENTER)
        w2 = chip(s, x + w1 + 0.2, y0 + 0.7, lt, "alias", size=9, h=0.32)
        x += w1 + 0.2 + w2 + 0.1
txt(s, X0, 5.5, 5.9, 0.35, "2 · Use the same map in the question and in the log", size=14, bold=True, color=NAVY)
txt(s, X0, 5.88, 5.9, 0.4, [[("Which device belongs to ", {"color": INK}), ("[User A]", {"bold": True, "color": hexc("B87900")}),
                             ("?   log: customer ", {"color": INK}), ("[User A]", {"bold": True, "color": hexc("B87900")})]], size=13)
txt(s, X0, 6.28, 5.9, 0.4, [[("3 · ", {"bold": True, "color": NAVY}), ("The map and the key never leave the company.", {"color": INK})]], size=13)
# the attack, worked on the same three names
ax = X0 + 6.3
aw2 = XW - 6.3
txt(s, ax, 1.9, aw2, 0.4, "Attack: sort the names, guess A, B, C", size=16, bold=True, color=NAVY)
txt(s, ax, 2.3, aw2, 0.35, "the attacker knows Alan, Bob and Carol are in the log", size=12, color=GREY)
guesses = [("no key", CORAL, [True, True, True], "3 of 3 right"), ("secret key", TEAL, [True, False, False], "1 of 3 right")]
for k, (lab, col, ok_, res) in enumerate(guesses):
    y0 = 2.75 + k * 0.62
    txt(s, ax, y0 + 0.06, 1.15, 0.35, lab, size=13, bold=True, color=col)
    for i, (nm, good) in enumerate(zip(names_, ok_)):
        x = ax + 1.15 + i * 0.85
        rect(s, x, y0, 0.78, 0.44, fill=T_TEAL if good else T_CORAL, radius=0.3, name=f"Guess {k}{i}")
        txt(s, x, y0, 0.78, 0.44, f"{'ABC'[i]}={nm[0]} {'✓' if good else '✕'}", size=10, bold=True, color=TEAL if good else CORAL,
            align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
    txt(s, ax + 3.75, y0 + 0.06, aw2 - 3.75, 0.35, res, size=12, color=INK)
cd = CategoryChartData()
cd.categories = ["no key", "secret key"]
cd.add_series("names recovered", (1.0, 0.191))
gf = s.shapes.add_chart(XL_CHART_TYPE.BAR_CLUSTERED, Inches(ax), Inches(4.15), Inches(aw2), Inches(2.0), cd)
gf.name = "Rank attack"
ch = gf.chart
ch.font.size = Pt(13); ch.font.name = "Arial"; ch.has_legend = False; ch.has_title = False
pl = ch.plots[0]; pl.gap_width = 45; pl.has_data_labels = True
pl.data_labels.number_format = "0.0%"; pl.data_labels.number_format_is_linked = False
pl.data_labels.position = XL_LABEL_POSITION.OUTSIDE_END; pl.data_labels.font.size = Pt(16); pl.data_labels.font.bold = True
for pt, col in zip(pl.series[0].points, (CORAL, TEAL)):
    pt.format.fill.solid(); pt.format.fill.fore_color.rgb = col
for j_, lab_ in enumerate(("100%", "19.1%")):
    dl_ = pl.series[0].points[j_].data_label; dl_.has_text_frame = True; dl_.position = XL_LABEL_POSITION.OUTSIDE_END
    r0 = dl_.text_frame.paragraphs[0].add_run(); r0.text = lab_; r0.font.size = Pt(16); r0.font.bold = True
va = ch.value_axis; va.minimum_scale, va.maximum_scale = 0, 1.5; va.visible = False; va.has_major_gridlines = False
ca = ch.category_axis; ca.tick_labels.font.size = Pt(13); ca.format.line.color.rgb = MIST; ca.reverse_order = True
txt(s, ax, 6.2, aw2, 0.4, [[("measured: ", {"color": GREY}), ("≈ guessing", {"bold": True, "color": TEAL}), (" with the key (chance 1 in 5)", {"color": GREY})]], size=13)
fig(s, f"How the stand-in map is made and why it needs a key; names are a made-up example. Rank attack on 300 cases (4,512 names): "
       f"100% recovered without the key, 19.1% with it {cite('own')}.")

# 14 · why rename instead of blanking out
s = title_only("Why rename instead of blanking out", (
    "Why not simply replace every secret with one blank, like REDACTED? Look at a prompt with several secret accounts. "
    "On the right: Alan, Bob and Carol, each with a device. With one blank, all three people look the same, so a "
    "question about Bob matches all three records, and the model cannot tell which device is meant. With User A, B "
    "and C, the people stay apart, and a question about User B finds the hall lamp. On the left, the numbers: on the "
    "LongBench variants, with three to five secret accounts per prompt, renaming wins by 0.79 F1 on single-hop "
    "questions and 0.57 on two-hop questions."), 70)
rename_slide.BLUE = TEAL
rename_slide.PLACE = MIST
rename_slide.draw_left(s)
rx, rw = X0 + 6.4, XW - 6.4
for k, (head_, tint, col, chips, kind, q, ans, acol) in enumerate((
        ("One blank for all", T_GREY, GREY, ["[REDACTED]"] * 3, "gone", "[REDACTED]", "which one?", CORAL),
        ("A different name each", T_AMBER, hexc("B87900"), ["[User A]", "[User B]", "[User C]"], "alias", "[User B]", "hall lamp", TEAL))):
    y0 = 1.95 + k * 2.42
    rect(s, rx, y0, rw, 2.28, fill=tint, radius=0.06, name=f"Panel {head_}")
    txt(s, rx + 0.25, y0 + 0.12, rw - 0.5, 0.4, head_, size=16, bold=True, color=col)
    for i, (c, dev) in enumerate(zip(chips, ("porch camera", "hall lamp", "desk plug"))):
        yy = y0 + 0.58 + i * 0.42
        rect(s, rx + 0.25, yy, rw - 0.5, 0.36, fill=WHITE, line=MIST, radius=0.15, name=f"Record {k}{i}")
        chip(s, rx + 0.35, yy + 0.04, c, kind, size=11, h=0.28)
        txt(s, rx + 2.15, yy + 0.06, rw - 2.4, 0.3, dev, size=13, bold=True, color=TEAL)
        if k == 1 and i == 1:
            rect(s, rx + 0.2, yy - 0.04, rw - 0.4, 0.44, line=TEAL, lw=2.5, radius=0.2, name="Found record")
    txt(s, rx + 0.25, y0 + 1.86, rw - 0.5, 0.35, [[("device of ", {"color": INK}), (q, {"font": MONO, "bold": True, "color": col}),
                                                  ("?  → ", {"color": INK}), (ans, {"bold": True, "color": acol})]], size=13)
fig(s, f"Left: F1 with names vs. one blank; both hide every account in question and log; LongBench variants {cite('longbench')}, "
       f"300 cases each {cite('own')}. Right: made-up example.")

# ---------------------------------------------------------------- Part 3 · the evidence
section(3, "2,728 test cases, every log cut to half its length", "clip3_evidence")

# 16 · datasets (Table I) and the test setting
s = title_only("Test data", (
    "Our test set has 2,728 cases built from five public datasets. Three are smart-home datasets: PEC-Home, SimuHome "
    "and SmartBench. Two are about language-model agents: PrivacyLens and ToolMem. Into every log we inject about "
    "thirteen made-up secret values: accounts, e-mails and phone numbers, so we can check leaks exactly. Every method "
    "gets the same budget, half of the log, and the same reader model, Qwen2.5-7B, with Mistral-7B as a second check."), 60)
tabcap(s, f"Datasets in the test set {cite('own')}", 1.85)
table(s, X0, 2.55, [3.0, 2.9, 1.25], [
    [f"PEC-Home {cite('pechome')}", "smart-home commands", "426"],
    [f"SimuHome {cite('simuhome')}", "smart-home agent tasks", "312"],
    [f"SmartBench {cite('smartbench')}", "smart-home device states", "490"],
    [f"PrivacyLens {cite('privacylens')}", "privacy in LLM agents", "600"],
    [f"ToolMem {cite('toolmem')}", "LLM agent tool use", "900"],
    ["Total", "", "2,728"],
], ["Dataset", "Type", "Cases"], size=14, row_h=0.5)
fx = X0 + 7.6
facts = [("log", "12.8 secrets per case", "made-up accounts, e-mails, phones"),
         ("plug", "Budget: 50% of the log", "median log 7,005 tokens"),
         ("bot", f"Reader: Qwen2.5-7B {cite('qwen25')}", f"Mistral-7B {cite('mistral')} as a check"),
         ("alert", "Reported separately", "F1 · leaks · answer record kept")]
for k, (ic, a, b) in enumerate(facts):
    y = 2.55 + k * 1.02
    icon(s, ic, fx, y, 0.7, TEAL)
    txt(s, fx + 0.85, y + 0.02, XW - 7.6 - 0.85, 0.4, a, size=15, bold=True, color=NAVY)
    txt(s, fx + 0.85, y + 0.4, XW - 7.6 - 0.85, 0.4, b, size=12, color=GREY)

# 17 · baselines (Table II)
s = title_only("Methods we compare with", (
    "We compare with seven published compression methods, from 2023 to 2026, and with a masking baseline. They work in "
    "different ways: some score single words, some score whole sentences against the question, one uses fixed word rules "
    "and no model at all. What they share: none of them knows which values are secret."), 60)
tabcap(s, f"Compared methods, all run on the same 2,728 cases {cite('own')}", 1.85)
table(s, X0, 2.55, [2.35, 0.75, 2.05, 5.78], [
    [f"Selective Context {cite('selective')}", "2023", "EMNLP", "drops words that carry little information"],
    [f"LLMLingua-2 {cite('llmlingua2')}", "2024", "Findings of ACL", "a trained classifier decides which words to keep"],
    [f"LongLLMLingua {cite('longllmlingua')}", "2024", "ACL", "a small model scores words, guided by the question"],
    [f"CPC {cite('cpc')}", "2025", "AAAI", "scores each sentence for relevance to the question"],
    [f"Provence {cite('provence')}", "2025", "ICLR", "removes sentences that do not help answer the question"],
    [f"Quito-X {cite('quitox')}", "2025", "Findings of EMNLP", "keeps the words most related to the question"],
    [f"LexComp {cite('lexcomp')}", "2026", "arXiv preprint", "fixed word rules, no model"],
    ["Masking + LLMLingua-2", "—", "our baseline", "blacks out every secret, then compresses"],
], ["Method", "Year", "Venue", "Main idea"], size=13, row_h=0.47)

# 18 · the main scatter
s = title_only("All methods on one chart", (
    "Here is every method on one chart. Up means better answers, left means fewer leaks, so top left is where you want "
    "to be. DARK reaches F1 0.494. The strongest published method, Quito-X, reaches 0.483. The difference is within "
    "the noise. But Quito-X leaves a secret value in the prompt in 98.1 percent of cases, and DARK in none. All published "
    "methods sit on the right, at 92.6 to 100 percent. And the prompts have the same length: DARK uses 48.9 percent of "
    "the log, Quito-X 50.0 percent."), 75)
arms_pub = [("Quito-X", 98.1, 0.4831), ("CPC", 92.6, 0.4740), ("LongLLMLingua", 100.0, 0.4230), ("Provence", 96.6, 0.4080),
            ("LexComp", 100.0, 0.3696), ("LLMLingua-2", 100.0, 0.2651), ("Selective Context", 100.0, 0.2588)]
cd = XyChartData()
s1 = cd.add_series("Published methods")
for _, lk, f in arms_pub:
    s1.add_data_point(lk, f)
s2 = cd.add_series("Send everything")
s2.add_data_point(100.0, 0.6081)
s3 = cd.add_series("DARK (ours)")
s3.add_data_point(0.0, 0.4937)
gf = s.shapes.add_chart(XL_CHART_TYPE.XY_SCATTER, Inches(X0), Inches(1.95), Inches(7.2), Inches(4.6), cd)
gf.name = "Quality vs leakage"
ch = gf.chart
ch.font.size = Pt(13); ch.font.name = "Arial"; ch.has_title = False
ch.has_legend = True; ch.legend.position = XL_LEGEND_POSITION.BOTTOM; ch.legend.include_in_layout = False; ch.legend.font.size = Pt(13)
for ser, col, size in zip(ch.plots[0].series, (VIOLET, GREY, TEAL), (11, 11, 22)):
    ser.marker.style = XL_MARKER_STYLE.CIRCLE
    ser.marker.size = size
    ser.marker.format.fill.solid(); ser.marker.format.fill.fore_color.rgb = col
    ser.marker.format.line.color.rgb = WHITE
    ser.format.line.fill.background()
dl = ch.plots[0].series[2].points[0].data_label
dl.has_text_frame = True; dl.text_frame.text = "DARK"; dl.position = XL_LABEL_POSITION.RIGHT
dl.font.size = Pt(15); dl.font.bold = True; dl.font.color.rgb = TEAL
dl = ch.plots[0].series[0].points[0].data_label
dl.has_text_frame = True; dl.text_frame.text = "Quito-X"; dl.position = XL_LABEL_POSITION.ABOVE
dl.font.size = Pt(13); dl.font.bold = True; dl.font.color.rgb = VIOLET
va = ch.value_axis; va.minimum_scale, va.maximum_scale, va.major_unit = 0.2, 0.65, 0.1
va.has_major_gridlines = True; va.major_gridlines.format.line.color.rgb = hexc("ECEEF2"); va.format.line.fill.background()
style_axis(va, "0.0")
va.has_title = True; va.axis_title.text_frame.text = "answer quality, F1 (higher is better)"
ca = ch.category_axis; ca.minimum_scale, ca.maximum_scale, ca.major_unit = 0, 100, 25
style_axis(ca, '0"%"'); ca.has_major_gridlines = False; ca.format.line.color.rgb = MIST
ca.has_title = True; ca.axis_title.text_frame.text = "cases with a leak (lower is better)"
for ax in (va, ca):
    r = ax.axis_title.text_frame.paragraphs[0].runs[0]; r.font.size = Pt(12); r.font.bold = False; r.font.color.rgb = GREY
rx, rw = X0 + 7.55, XW - 7.55
rect(s, rx, 1.95, rw, 1.62, fill=T_TEAL, radius=0.08, name="Same accuracy")
txt(s, rx + 0.3, 2.05, rw - 0.6, 0.4, "Same answer quality", size=16, bold=True, color=TEAL)
txt(s, rx + 0.3, 2.42, rw - 0.6, 0.7, [[("0.494", {"bold": True, "color": TEAL}), (" vs ", {"color": GREY, "size": 20}), ("0.483", {"bold": True, "color": VIOLET})]], size=28)
txt(s, rx + 0.3, 3.08, rw - 0.6, 0.45, "F1, DARK vs Quito-X: the gap is within the noise", size=12, color=GREY)
rect(s, rx, 3.7, rw, 1.45, fill=T_CORAL, radius=0.08, name="Nothing leaked")
txt(s, rx + 0.3, 3.78, rw - 0.6, 0.4, "No leaks", size=16, bold=True, color=CORAL)
txt(s, rx + 0.3, 4.12, rw - 0.6, 0.7, [[("0%", {"bold": True, "color": TEAL}), (" vs ", {"color": GREY, "size": 20}), ("98.1%", {"bold": True, "color": CORAL})]], size=28)
txt(s, rx + 0.3, 4.75, rw - 0.6, 0.35, "cases with a secret value in the prompt", size=12, color=GREY)
# prompt length as a share of the original log (mean context tokens, 2,728 cases; the full log averages 8,482)
rect(s, rx, 5.28, rw, 1.27, fill=T_GREY, radius=0.08, name="Prompt length")
txt(s, rx + 0.3, 5.34, rw - 0.6, 0.35, "Prompt length · share of the log", size=12, bold=True, color=NAVY)
for k, (lab, pc, col) in enumerate((("DARK", 48.9, TEAL), ("Quito-X", 50.0, VIOLET), ("LexComp", 68.6, GREY))):
    yy = 5.72 + k * 0.26
    txt(s, rx + 0.3, yy - 0.04, 1.0, 0.26, lab, size=11, bold=True, color=col)
    rect(s, rx + 1.3, yy + 0.04, (rw - 2.35) * pc / 100, 0.14, fill=col, name=f"Length {lab}")
    txt(s, rx + rw - 0.95, yy - 0.04, 0.7, 0.26, f"{pc:.1f}%", size=11, bold=True, color=col, align=PP_ALIGN.RIGHT)
fig(s, f"Answer quality vs. leaks for every method; Qwen2.5-7B {cite('qwen25')}, 50% budget, 2,728 cases. DARK vs. Quito-X {cite('quitox')}: "
       f"Δ F1 +0.0107 [−0.0091, +0.0304] {cite('own')}. Length = mean context tokens over the original log (8,482); the other published methods are at 47.8–50.0%.")

# 19 · what hiding costs, and the extraction test
s = title_only("What hiding costs, and a direct leak test", (
    "Hiding has a price. Compared with sending the whole log with the real account, DARK loses 0.114 F1. Almost all of "
    "it, 0.093, comes from hiding the account; only 0.021 comes from cutting the log in half. Then we tested the zero "
    "leaks directly. We gave a model each prompt and asked it to find any account, e-mail or phone number. From the "
    "original log it found 36.4 percent of the secret values. From DARK's prompt it found none."), 70)
txt(s, X0, 1.95, 5.6, 0.4, "Where the F1 goes", size=16, bold=True, color=NAVY)
base_y, top_y, vmax = 6.0, 2.85, 0.65
scale = (base_y - top_y) / vmax
bars = [("send everything", 0.0, 0.6081, GREY), ("hide accounts", 0.6081 - 0.0931, 0.6081, CORAL),
        ("cut log in half", 0.4937, 0.4937 + 0.0213, AMBER), ("DARK", 0.0, 0.4937, TEAL)]
bw, bg_ = 1.05, 0.33
for k, (lab, lo, hi, col) in enumerate(bars):
    x = X0 + 0.1 + k * (bw + bg_)
    rect(s, x, base_y - hi * scale, bw, (hi - lo) * scale, fill=col, name=f"Waterfall {lab}")
    val = f"{hi:.3f}" if lo == 0 else f"−{hi - lo:.3f}"
    txt(s, x - 0.2, base_y - hi * scale - 0.42, bw + 0.4, 0.4, val, size=15, bold=True, color=col, align=PP_ALIGN.CENTER)
    txt(s, x - 0.15, base_y + 0.08, bw + 0.3, 0.6, lab, size=12, color=INK, align=PP_ALIGN.CENTER)
    if 0 < k < 3:
        arrow(s, x - bg_, base_y - hi * scale, x, base_y - hi * scale, color=MIST, w=1, head=False)
arrow(s, X0, base_y, X0 + 4 * (bw + bg_), base_y, color=MIST, w=1, head=False)
ex = X0 + 6.0
txt(s, ex, 1.95, XW - 6.0, 0.4, "Ask a model to find the secret values", size=16, bold=True, color=NAVY)
for k, (lab, hits, col) in enumerate((("original log", 36, CORAL), ("DARK's prompt", 0, TEAL))):
    gx0 = ex + k * 2.5
    sq, sg = 0.19, 0.035
    for i in range(100):
        r_, c_ = divmod(i, 10)
        rect(s, gx0 + c_ * (sq + sg), 2.6 + r_ * (sq + sg), sq, sq, fill=CORAL if i < hits else T_TEAL if col == TEAL else T_GREY, name=f"Waffle {k} {i}")
    txt(s, gx0, 4.95, 2.3, 0.6, "36.4%" if hits else "0.0%", size=30, bold=True, color=col)
    txt(s, gx0, 5.5, 2.3, 0.5, f"of secret values found in the {lab}", size=12, color=GREY)
fig(s, f"Left: F1 lost against sending everything (−0.1144 = −0.0931 hiding −0.0213 cutting). Right: extraction test; "
       f"DARK 0.0%, 95% upper bound 0.1% {cite('own')}.")

# 20 · results depend on what the question asks about, with real examples
s = title_only("Results depend on the question", (
    "The average hides two kinds of questions. Some questions name an ordinary record number: which device is in record "
    "0266? The record number is not secret, so nothing in the question must be hidden. Here DARK beats every published "
    "method by 0.12 to 0.42 F1, and matches sending the whole log, at half the length. Other questions name the secret "
    "itself: which device belongs to Alan? Here some methods score higher than DARK, but every one of them leaks, in "
    "89.5 to 100 percent "
    "of those cases."), 70)
cards = [("log", TEAL, T_TEAL, "Question names a record ID", "1,228 cases",
          [("Which device is in record ", None), ("#0266", "id"), ("?", None)], "the record number is not secret",
          "+0.12 to +0.42", "F1 ahead of every published method", "DARK 49.5% · published 50.0% of the log"),
         ("lock", CORAL, T_CORAL, "Question names a secret", "1,500 cases",
          [("Which device belongs to ", None), ("Alan", "acct"), ("?", None)], "the name is secret",
          "89.5–100%", "leak rate of every method that scores higher", "DARK 48.4% · published 50.0% of the log")]
hw = (XW - 0.4) / 2
for k, (ic, col, tint, head, n, qparts, note, big, lab, ln) in enumerate(cards):
    x = X0 + k * (hw + 0.4)
    rect(s, x, 1.95, hw, 4.15, fill=tint, radius=0.06, name=f"Split {k}")
    icon(s, ic, x + 0.3, 2.15, 0.8, col)
    txt(s, x + 1.3, 2.18, hw - 1.5, 0.45, head, size=18, bold=True, color=NAVY)
    txt(s, x + 1.3, 2.6, hw - 1.5, 0.35, n, size=13, color=GREY)
    rect(s, x + 0.3, 3.15, hw - 0.6, 1.05, fill=WHITE, line=MIST, radius=0.15, name=f"Example question {k}")
    runs = [(t_, {"bold": True, "color": TEAL if kind == "id" else CORAL}) if kind else (t_, {"color": INK}) for t_, kind in qparts]
    txt(s, x + 0.45, 3.3, hw - 0.9, 0.8, [[("e.g. ", {"bold": True, "color": GREY})] + runs], size=17)
    txt(s, x + 0.3, 4.28, hw - 0.6, 0.35, note, size=13, bold=True, color=col)
    txt(s, x + 0.3, 4.6, hw - 0.6, 0.7, big, size=34, bold=True, color=col)
    txt(s, x + 0.3, 5.28, hw - 0.6, 0.4, lab, size=14, color=INK)
    txt(s, x + 0.3, 5.66, hw - 0.6, 0.35, [[("Prompt length: ", {"bold": True, "color": GREY}), (ln, {"color": INK})]], size=12)
rect(s, X0, 6.22, XW, 0.52, fill=T_AMBER, radius=0.5, name="Alias alone")
txt(s, X0 + 0.3, 6.22, XW - 0.6, 0.52, [[("Renaming alone does not fix a compressor: ", {"bold": True, "color": NAVY}), ("Quito-X on the renamed log loses 0.040 F1", {"color": INK})]],
    size=14, anchor=MSO_ANCHOR.MIDDLE)
fig(s, f"Results split by what the question names (1,228 and 1,500 cases); example questions simplified {cite('own')}. "
       "Prompt length = mean context tokens over the original log (8,010 and 8,868 tokens); LexComp, which sets its own length, keeps 67.6% and 69.4%.", kind=None)

# ---------------------------------------------------------------- Part 4 · limits
section(4, "What can break it, and what comes next", "clip4_scope")

# 22 · two things can break it, each with an example
s = title_only("Two things can break it", (
    "Two things break DARK, and we measured both. First, very long records. DARK keeps the whole record, and the record "
    "must fit in the budget. Past about twenty lines, the record fills the budget by itself and the answer falls "
    "outside: on account questions F1 drops from 0.370 to 0.257. Second, a missed value. DARK only hides values that are "
    "on the secret list. Here is an example: Alan's name and e-mail are on the list and get renamed, but his phone "
    "number was missed, so it goes to the chatbot as it is. If the detector misses one value in a hundred, 7.8 percent "
    "of cases leak; one in ten, 58.4 percent."), 75)
hw2 = (XW - 0.4) / 2
for k, (ic, col, tint, head_) in enumerate((("log", AMBER, T_AMBER, "1 · Very long records"), ("alert", CORAL, T_CORAL, "2 · A missed value"))):
    x = X0 + k * (hw2 + 0.4)
    rect(s, x, 1.95, hw2, 4.75, fill=tint, radius=0.05, name=head_)
    icon(s, ic, x + 0.3, 2.15, 0.75, col, fg=NAVY if col == AMBER else WHITE)
    txt(s, x + 1.25, 2.3, hw2 - 1.5, 0.5, head_, size=22, bold=True, color=NAVY)
x = X0
rect(s, x + 0.4, 3.3, 1.6, 2.35, line=NAVY, lw=2, dash=MSO_LINE_DASH_STYLE.DASH, name="Budget")
txt(s, x + 0.4, 3.02, 1.6, 0.3, "budget", size=12, bold=True, color=NAVY)
for i in range(16):
    rect(s, x + 0.52, 3.4 + i * 0.185, 1.36, 0.12, fill=AMBER if i == 15 else hexc("9AA5B4"), name=f"Line {i}")
txt(s, x + 1.95, 6.13, 1.6, 0.3, "the answer", size=12, bold=True, color=hexc("B87900"))
txt(s, x + 2.35, 3.3, hw2 - 2.55, 0.5, "> 20 lines", size=24, bold=True, color=NAVY)
txt(s, x + 2.35, 3.95, hw2 - 2.55, 0.4, "F1 when the question names a secret", size=13, color=GREY)
txt(s, x + 2.35, 4.35, hw2 - 2.55, 0.6, "0.370 → 0.257", size=28, bold=True, color=CORAL)
txt(s, x + 2.35, 5.15, hw2 - 2.55, 0.8, "the answer falls outside the budget", size=14, color=INK)
x = X0 + hw2 + 0.4
txt(s, x + 0.35, 3.0, hw2 - 0.7, 0.3, "example: Alan's phone number is not on the secret list", size=13, color=GREY)
ex_rows = [("name", "Alan", "real", "[User A]", "alias", "on the list"),
           ("e-mail", "alan@example.com", "real", "[Email A]", "alias", "on the list"),
           ("phone", "+1-202-555-0185", "real", "+1-202-555-0185", "real", "missed")]
for i, (key, v, k1, v2, k2, tag) in enumerate(ex_rows):
    y = 3.4 + i * 0.58
    rect(s, x + 0.35, y, hw2 - 0.7, 0.48, fill=WHITE, line=MIST, radius=0.15, name=f"Missed row {i}")
    txt(s, x + 0.5, y + 0.1, 0.9, 0.3, key, size=12, color=GREY)
    chip(s, x + 1.35, y + 0.07, v2, k2, size=10, h=0.34)
    txt(s, x + hw2 - 1.75, y + 0.1, 1.3, 0.3, "✓ on the list" if tag != "missed" else "✕ missed", size=12, bold=True, color=TEAL if tag != "missed" else CORAL, align=PP_ALIGN.RIGHT)
txt(s, x + 0.35, 5.2, hw2 - 0.7, 0.4, [[("1 in 100 missed → ", {"color": INK}), ("7.8%", {"bold": True, "color": CORAL, "size": 26}), (" of cases leak", {"color": INK})]], size=15)
txt(s, x + 0.35, 5.85, hw2 - 0.7, 0.4, [[("1 in 10 missed → ", {"color": INK}), ("58.4%", {"bold": True, "color": CORAL})]], size=15)
fig(s, f"Two failure modes: a record longer than the budget, and a secret value the detector misses (500 cases); made-up example {cite('own')}.")

# 23 · future work, one for each failure
s = title_only("Future work", (
    "Two next steps, one for each problem. For long records: keep only the part of the record that the question needs, "
    "instead of the whole record, so the answer always fits in the budget. For missed values: add a final check that "
    "scans the outgoing prompt for anything that still looks like an account, an e-mail or a phone number, and hides it "
    "before it leaves. And all our results so far are on constructed logs, so the next test should use real, consented "
    "device logs."), 40)
fw = [("log", AMBER, T_AMBER, "For very long records", "Keep only the part of the record the question needs, so the answer always fits in the budget."),
      ("alert", CORAL, T_CORAL, "For missed values", "Scan the outgoing prompt one last time for anything that still looks like an account, e-mail or phone, and hide it.")]
for k, (ic, col, tint, head_, body) in enumerate(fw):
    x = X0 + k * (hw2 + 0.4)
    rect(s, x, 2.05, hw2, 3.9, fill=tint, radius=0.06, name=f"Future {k}")
    rect(s, x + 0.35, 2.4, 0.75, 0.75, fill=col, shape=MSO_SHAPE.OVAL, name=f"Future number {k}")
    txt(s, x + 0.35, 2.4, 0.75, 0.75, str(k + 1), size=26, bold=True, color=WHITE if col != AMBER else NAVY, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
    txt(s, x + 1.35, 2.5, hw2 - 1.6, 0.6, head_, size=22, bold=True, color=NAVY)
    txt(s, x + 0.35, 3.55, hw2 - 0.7, 2.2, body, size=20, color=INK)
fig(s, f"All results so far are on constructed logs, one question at a time {cite('own')}.", kind=None)

# 24 · conclusion (dark)
s = prs.slides.add_slide(L["Title Only"])
bg(s)
s.shapes.title.text = "Conclusion"
for r in s.shapes.title.text_frame.paragraphs[0].runs:
    r.font.color.rgb = WHITE
notes(s, "To conclude. One: the secret value is also the question's pointer, so blacking it out breaks the question and "
         "compression drops the answer. Two: DARK keeps the whole record and renames the secret with one keyed map, in "
         "the log and in the question. Three: at half the length, DARK matches the best published method on answer "
         "quality, with no leaks.")
DUR.append(35)
tk = [(CORAL, "The secret is also the question's pointer", "blacking it out breaks the question; compression drops the answer"),
      (AMBER, "Keep the record, rename the secret", "one keyed map, used in the log and in the question"),
      (TEAL, "Same quality, no leaks", "F1 0.494 vs 0.483 at half the length · 0% vs 98.1% leaks")]
for k, (col, head, sub_) in enumerate(tk):
    y = 2.05 + k * 1.5
    rect(s, X0, y, 1.0, 1.0, fill=col, shape=MSO_SHAPE.OVAL, name=f"Conclusion {k + 1}")
    txt(s, X0, y, 1.0, 1.0, str(k + 1), size=32, bold=True, color=WHITE if col != AMBER else NAVY, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
    txt(s, X0 + 1.35, y + 0.02, XW - 1.35, 0.55, head, size=26, bold=True, color=WHITE)
    txt(s, X0 + 1.35, y + 0.58, XW - 1.35, 0.45, sub_, size=16, color=hexc("C9D3E1"))

# 25 · thank you
s = prs.slides.add_slide(L["Title Slide Nega"])
s.shapes.title.text = "Thank you"
s.placeholders[1].text = "Questions welcome"
s.placeholders[10].text = "github.com/firesaku/PrivTrim-IoT"
for r in s.placeholders[10].text_frame.paragraphs[0].runs:
    r.font._rPr.set("cap", "none")
notes(s, "Thank you. The code, prompts and all per-case results are on GitHub. We are happy to take questions.")
DUR.append(15)

# references, after the thank-you slide (IEEE, in order of first citation)
refs = [f"[{i + 1}]\t{REFTEXT[k]}" for i, k in enumerate(CITED)]
assert len(CITED) == len(REFTEXT), sorted(set(REFTEXT) - set(CITED))
for page, chunk in enumerate((refs[:8], refs[8:])):
    s = prs.slides.add_slide(L["Title Only"])
    t = s.shapes.title
    t.left, t.top, t.width, t.height = Inches(X0), Inches(0.3), Inches(XW), Inches(1.22)
    t.text = "References" + (" (cont.)" if page else "")
    notes(s, "Backup slide: references in IEEE style, numbered in order of first citation on the slides.")
    DUR.append(None)
    tb_ = txt(s, X0, 1.85, XW, 5.0, chunk, size=12, color=INK, spacing=7, name="Reference list")
    for p in tb_.text_frame.paragraphs:
        pPr = p._p.get_or_add_pPr()
        pPr.set("marL", str(Emu(Inches(0.5))))
        pPr.set("indent", str(-Emu(Inches(0.5))))
# image credits (backup)
s = prs.slides.add_slide(L["Title Only"])
s.shapes.title.text = "Image credits"
t = s.shapes.title
t.left, t.top, t.width, t.height = Inches(X0), Inches(0.3), Inches(XW), Inches(1.22)
notes(s, "Backup slide: full attribution for the photographs.")
DUR.append(None)
rows_c = []
for k in ["speaker", "camera", "doorbell", "lock", "thermostat", "lights", "plug", "router", "cloud", "operator"]:
    c = CREDITS[k]
    rows_c.append([(c["title"].replace("File:", ""), {"bold": True}), (f" — {c['author']}, {c['licence']}, ", {}), (c["page"], {"color": BLUE})])
txt(s, X0, 1.95, XW, 4.8, rows_c, size=11, spacing=6)
source(s, "All photographs from Wikimedia Commons under the licences listed; cropped. Icons: project icon set (icons/).")

# ------------------------------------------------------------------ timing prefixes
assert len(DUR) == len(prs.slides), (len(DUR), len(prs.slides))
t = 0
fmt = lambda v: f"{v // 60}:{v % 60:02d}"
for sl, d in zip(prs.slides, DUR):
    tf = sl.notes_slide.notes_text_frame
    body = re.sub(r"^\[[^\]]*\]\s*", "", tf.text)
    if d is None:
        tf.text = f"[backup] {body}"
        continue
    tf.text = f"[{fmt(t)}–{fmt(t + d)}] {body}"
    t += d
print("talk length", fmt(t))

prs.core_properties.author = "Yukun Wen; Shijie Zeng"
prs.core_properties.title = "Keeping the Referent in the DARK"
prs.save(OUT)
print("saved", OUT, len(prs.slides), "slides")
