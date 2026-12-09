"""Build the ~20-minute talk deck on the KU template, with the four explainer clips embedded.

Run from the PPT folder:  python build_deck.py
Inputs : D:/KU-Assignment/KU_template.pptx, media/clip*.mp4 (+ _poster.png)
Output : DARK_PrivTrim_talk.pptx
Every number on a slide comes from the paper (paper/tables, paper/sections) or src/data/numbers.json.
"""
from __future__ import annotations

import copy
from pptx import Presentation
from pptx.chart.data import CategoryChartData, XyChartData
from pptx.dml.color import RGBColor
from pptx.enum.chart import XL_CHART_TYPE, XL_LABEL_POSITION, XL_MARKER_STYLE, XL_TICK_LABEL_POSITION, XL_LEGEND_POSITION, XL_DATA_LABEL_POSITION
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Emu, Inches, Pt

TEMPLATE = "D:/KU-Assignment/KU_template.pptx"
OUT = "DARK_PrivTrim_talk.pptx"

BLUE = RGBColor(0x00, 0x47, 0xBA)   # KU blue (theme dk2)
INK = RGBColor(0x14, 0x14, 0x14)
GREY = RGBColor(0x6B, 0x6B, 0x6B)
LIGHT = RGBColor(0xEE, 0xF2, 0xFA)  # pale KU-blue tint for cards
RULE = RGBColor(0xD0, 0xCF, 0xCD)   # theme accent6
OX = RGBColor(0x7B, 0x1E, 0x1E)     # the video's colour for the protected value / alias
WHITE = RGBColor(0xFF, 0xFF, 0xFF)

prs = Presentation(TEMPLATE)
L = {l.name: l for l in prs.slide_layouts}
X0, XW = 1.49, 10.93  # content column = the template's title column
TOP = 1.95

# ------------------------------------------------------------------ helpers
def text(slide, x, y, w, h, runs, size=16, color=INK, bold=False, align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP, name=None, spacing=6):
    """runs: str | list of paragraphs; a paragraph is str or list of (text, {bold,color,size,font}) tuples"""
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    if name:
        tb.name = name
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    tf.vertical_anchor = anchor
    paras = runs if isinstance(runs, list) else [runs]
    for i, para in enumerate(paras):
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
            if "font" in o:
                f.name = o["font"]
    return tb


def bullets(slide, x, y, w, h, items, size=16, color=INK, name=None):
    tb = text(slide, x, y, w, h, items, size=size, color=color, name=name, spacing=10)
    for p in tb.text_frame.paragraphs:
        pPr = p._p.get_or_add_pPr()
        pPr.set("marL", str(Emu(Inches(0.28))))
        pPr.set("indent", str(-Emu(Inches(0.28))))
        bu = pPr.makeelement("{http://schemas.openxmlformats.org/drawingml/2006/main}buChar", {"char": "•"})
        pPr.append(bu)
    return tb


def card(slide, x, y, w, h, fill=LIGHT, line=None, name=None):
    s = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    s.adjustments[0] = 0.06
    s.fill.solid()
    s.fill.fore_color.rgb = fill
    if line is None:
        s.line.fill.background()
    else:
        s.line.color.rgb = line
        s.line.width = Pt(1.5)
    s.shadow.inherit = False
    if name:
        s.name = name
    return s


def stat(slide, x, y, w, value, label, color=BLUE, vsize=40, name=None):
    text(slide, x, y, w, 0.75, value, size=vsize, color=color, bold=True, name=name)
    text(slide, x, y + 0.78, w, 0.7, label, size=14, color=GREY)


def source(slide, s):
    text(slide, X0, 6.92, XW, 0.3, s, size=10, color=GREY, name="Source")


def title_only(title, notes):
    s = prs.slides.add_slide(L["Title Only"])
    s.shapes.title.text = title
    s.notes_slide.notes_text_frame.text = notes
    return s


def section(title, sub, notes):
    """white divider: 'Part N · Name' → blue kicker 'Part N', big title 'Name', grey line below"""
    kicker, name = title.split(" · ", 1)
    s = prs.slides.add_slide(L["Title Only"])
    t = s.shapes.title
    t.left, t.top, t.width, t.height = Inches(X0), Inches(3.05), Inches(XW), Inches(1.2)
    t.text = name
    for r in t.text_frame.paragraphs[0].runs:
        r.font.size = Pt(54)
    text(s, X0, 2.35, XW, 0.6, kicker, size=26, bold=True, color=BLUE)
    text(s, X0, 4.4, XW, 1.0, sub, size=22, color=GREY)
    s.notes_slide.notes_text_frame.text = notes
    return s


def video_slide(title, clip, dur, caption, notes):
    s = title_only(title, notes)
    w = 8.3
    h = w * 9 / 16
    x = X0 + (XW - w) / 2
    mv = s.shapes.add_movie(f"media/{clip}.mp4", Inches(x), Inches(1.95), Inches(w), Inches(h),
                            poster_frame_image=f"media/{clip}_poster.png", mime_type="video/mp4")
    mv.name = f"Video {clip}"
    text(s, x, 1.95 + h + 0.1, w, 0.3, [[(f"Video · {dur}", {"bold": True, "color": BLUE}), (f"   {caption}", {"color": GREY})]], size=12)
    return s


def style_chart(chart, size=12):
    chart.font.size = Pt(size)
    chart.font.name = "Arial"
    chart.font.color.rgb = INK


def figure(slide, name, x, y, w, h, alt):
    """publication figure from make_figures.py (600-dpi PNG; vector PDF/SVG alongside in figures/)"""
    pic = slide.shapes.add_picture(f"figures/{name}.png", Inches(x), Inches(y), Inches(w), Inches(h))
    pic.name = name
    pic._element.nvPicPr.cNvPr.set("descr", alt)
    return pic


def bar_chart(slide, x, y, w, h, cats, vals, fmt, colors, axis_title=None, vmin=None, vmax=None, name=None, axis_fmt=None, unit=None):
    cd = CategoryChartData()
    cd.categories = cats
    cd.add_series("s", vals)
    gf = slide.shapes.add_chart(XL_CHART_TYPE.COLUMN_CLUSTERED, Inches(x), Inches(y), Inches(w), Inches(h), cd)
    if name:
        gf.name = name
    ch = gf.chart
    style_chart(ch)
    ch.has_title = False
    ch.has_legend = False
    pl = ch.plots[0]
    pl.gap_width = 70
    pl.has_data_labels = True
    dl = pl.data_labels
    dl.number_format = fmt
    dl.number_format_is_linked = False
    dl.position = XL_LABEL_POSITION.OUTSIDE_END
    dl.font.size = Pt(14)
    dl.font.bold = True
    for i, pt in enumerate(pl.series[0].points):
        pt.format.fill.solid()
        pt.format.fill.fore_color.rgb = colors[i % len(colors)]
    va = ch.value_axis
    va.has_major_gridlines = True
    va.major_gridlines.format.line.color.rgb = RULE
    va.format.line.fill.background()
    va.tick_labels.font.size = Pt(11)
    va.tick_labels.font.color.rgb = GREY
    va.tick_labels.number_format = axis_fmt or fmt
    va.tick_labels.number_format_is_linked = False
    if vmin is not None:
        va.minimum_scale = vmin
    if vmax is not None:
        va.maximum_scale = vmax
    if unit is not None:
        va.major_unit = unit
    if axis_title:
        va.has_title = True
        va.axis_title.text_frame.text = axis_title
        va.axis_title.text_frame.paragraphs[0].runs[0].font.size = Pt(11)
        va.axis_title.text_frame.paragraphs[0].runs[0].font.color.rgb = GREY
        va.axis_title.text_frame.paragraphs[0].runs[0].font.bold = False
    ca = ch.category_axis
    ca.tick_label_position = XL_TICK_LABEL_POSITION.LOW
    ca.tick_labels.font.size = Pt(12)
    ca.format.line.color.rgb = GREY
    return ch


# ------------------------------------------------------------------ slides
# 1 · Title
s = prs.slides.add_slide(L["Title Slide Nega"])
s.shapes.title.text = "Keeping the Referent in the DARK"
s.placeholders[1].text = "Anchor-preserving prompt compression for privacy-aware inference on IoT logs"
for r in s.placeholders[1].text_frame.paragraphs[0].runs:
    r.font.size = Pt(24)
sub = s.placeholders[1]
sub.left, sub.top, sub.width, sub.height = Inches(1.67), Inches(5.05), Inches(10.0), Inches(1.1)
s.placeholders[10].text = "Yukun Wen · Shijie Zeng   |   Khalifa University"
s.notes_slide.notes_text_frame.text = (
    "[0:00–0:40] Good morning. I'm Yukun Wen, presenting with Shijie Zeng. The talk is about a small conflict "
    "that appears whenever someone pastes a device log into a language model and asks about one customer: "
    "the identifier we must hide is the same identifier the question needs. Four one-minute clips carry the "
    "story; I'll stop after each one to go deeper.")

# ---------------------------------------------------------------- Background (before the roadmap)
import json as _json
from PIL import Image as _Image

CREDITS = _json.load(open("photos/credits.json", encoding="utf-8"))
# focal point (fx, fy in 0..1) for each 4:3 crop
FOCUS = {"speaker": (0.25, 0.55), "camera": (0.6, 0.4), "doorbell": (0.62, 0.5), "lock": (0.5, 0.4), "thermostat": (0.55, 0.35),
         "lights": (0.45, 0.5), "plug": (0.5, 0.5), "router": (0.5, 0.6), "operator": (0.5, 0.6), "cloud": (0.5, 0.5)}


def crop43(slug, ratio=4 / 3):
    out = f"photos/crop_{slug}.jpg"
    im = _Image.open(f"photos/{slug}.jpg").convert("RGB")
    w, h = im.size
    fx, fy = FOCUS.get(slug, (0.5, 0.5))
    if w / h > ratio:
        nw = int(h * ratio); x0 = int(min(max(fx * w - nw / 2, 0), w - nw)); box = (x0, 0, x0 + nw, h)
    else:
        nh = int(w / ratio); y0 = int(min(max(fy * h - nh / 2, 0), h - nh)); box = (0, y0, w, y0 + nh)
    im.crop(box).resize((1200, 900), _Image.LANCZOS).save(out, quality=90)
    return out


def photo(slide, slug, x, y, w, h, alt):
    p = slide.shapes.add_picture(crop43(slug, w / h), Inches(x), Inches(y), Inches(w), Inches(h))
    p.name = f"Photo {slug}"
    p._element.nvPicPr.cNvPr.set("descr", alt)
    return p


def credit_line(slugs):
    lic = sorted({CREDITS[s]["licence"] for s in slugs})
    return "Photos: Wikimedia Commons (" + ", ".join(lic) + "); authors and links on the image-credits slide."


s = title_only("Where these logs come from", (
    "[BG1] Background. Consumer IoT deployments produce operational logs: speakers, cameras, doorbells, locks, "
    "thermostats, hubs, plugs and routers each report what they did, when, and for which account. These are real "
    "products of the kind that feed such logs. What matters is what every record carries: account handles, device "
    "serials and contact fields. The logs are long; one excerpt in our benchmark reaches 19,838 tokens. Our benchmark "
    "builds such logs from five public corpora: three smart-home benchmarks and two on language-model agents."))
devices = [("speaker", "Smart speaker", "voice commands, linked account"),
           ("camera", "Camera", "motion events, device serial"),
           ("doorbell", "Video doorbell", "rings, visitor events"),
           ("lock", "Smart lock", "door events, user codes"),
           ("thermostat", "Thermostat", "set-points, schedules"),
           ("lights", "Hub & lights", "pairings, scenes"),
           ("plug", "Smart plug", "on/off states, energy use"),
           ("router", "Wi-Fi router", "connected devices")]
tw, gx, gy = 1.6, 0.17, 0.18
ph = tw * 3 / 4
th = ph + 0.95
for i, (slug, name, what) in enumerate(devices):
    r, c = divmod(i, 4)
    x, y = X0 + c * (tw + gx), 2.0 + r * (th + gy)
    card(s, x, y, tw, th, fill=WHITE, line=RULE, name=f"Source {name}")
    photo(s, slug, x, y, tw, ph, f"Photo: {name.lower()}")
    text(s, x + 0.1, y + ph + 0.1, tw - 0.2, 0.3, name, size=13, bold=True, align=PP_ALIGN.CENTER)
    text(s, x + 0.1, y + ph + 0.42, tw - 0.2, 0.5, what, size=11, color=GREY, align=PP_ALIGN.CENTER)
rx = X0 + 4 * (tw + gx) + 0.2
w = X0 + XW - rx
card(s, rx, 2.0, w, 2 * th + gy, fill=LIGHT, name="What a record carries")
text(s, rx + 0.3, 2.2, w - 0.6, 0.4, "Every record carries", size=16, bold=True, color=BLUE)
bullets(s, rx + 0.3, 2.7, w - 0.6, 1.4, [[("Account handles", {"bold": True})], [("Device serials", {"bold": True})], [("Contact fields", {"bold": True})]], size=15)
text(s, rx + 0.3, 4.0, w - 0.6, 0.6, "19,838", size=30, bold=True, color=BLUE)
text(s, rx + 0.3, 4.6, w - 0.6, 0.5, "tokens in the longest benchmark excerpt", size=12, color=GREY)
text(s, rx + 0.3, 5.25, w - 0.6, 1.1, [[("Benchmark sources: ", {"bold": True}), ("PEC-Home, SimuHome, SmartBench (smart homes); PrivacyLens, ToolMem (LLM agents)", {})]], size=11, color=INK)
text(s, X0, 6.62, XW, 0.28, credit_line([d[0] for d in devices]), size=8, color=GREY, name="Photo credits")
source(s, "Sources: Wen & Zeng, Sec. introduction; Sec. benchmark (Shan et al. 2026; Seo et al. 2026; Zou et al. 2026; Shao et al. 2024; Xiao et al. 2025).")

s = title_only("How a log reaches a language model", (
    "[BG2] How does such a log end up in a model prompt? Devices in the home report to the vendor's cloud, which "
    "aggregates events per account into an operational log. When something goes wrong, an operator or support "
    "engineer exports the log and asks a language model about one customer: which device is bound to this account? "
    "The model service sits outside the company. So the account the question names is itself the value that must "
    "not cross that boundary. Part 1 shows why the two standard fixes both fail here."))
nw, ng = 1.85, 0.42
ny = 2.3
nph = nw * 3 / 4
nh = nph + 0.95
steps = [("thermostat", "Devices", "Homes emit events"),
         ("cloud", "Vendor cloud", "Events grouped per account"),
         ("LOG", "Operational log", "Long, repetitive, identifier-dense"),
         ("operator", "Operator", "Asks about one customer"),
         ("CHAT", "LLM service", "Hosted outside the company")]
DARKBG = RGBColor(0x1E, 0x1E, 0x1E)
for i, (slug, name, what) in enumerate(steps):
    x = X0 + i * (nw + ng)
    outside = i == 4
    card(s, x, ny, nw, nh, fill=WHITE, line=BLUE if outside else RULE, name=f"Step {name}")
    if slug == "LOG":
        bg = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(x), Inches(ny), Inches(nw), Inches(nph))
        bg.fill.solid(); bg.fill.fore_color.rgb = DARKBG; bg.line.fill.background(); bg.shadow.inherit = False; bg.name = "Log screen"
        lines = [("[record]", RGBColor(0x9A, 0x9A, 0x9A)), ("account   ACCT-4cd0…", RGBColor(0xF2, 0x8B, 0x82)),
                 ("plan      home-basic", WHITE), ("status    active", WHITE), ("bound_dev cam-porch", WHITE),
                 ("[record]", RGBColor(0x9A, 0x9A, 0x9A)), ("account   ACCT-91f2…", RGBColor(0xF2, 0x8B, 0x82))]
        text(s, x + 0.12, ny + 0.1, nw - 0.2, nph - 0.15, [[(t, {"color": c, "font": "Courier New"})] for t, c in lines], size=9, spacing=0)
    elif slug == "CHAT":
        bg = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(x), Inches(ny), Inches(nw), Inches(nph))
        bg.fill.solid(); bg.fill.fore_color.rgb = LIGHT; bg.line.fill.background(); bg.shadow.inherit = False; bg.name = "Chat panel"
        b1 = s.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(x + 0.35), Inches(ny + 0.15), Inches(nw - 0.5), Inches(0.5))
        b1.fill.solid(); b1.fill.fore_color.rgb = BLUE; b1.line.fill.background(); b1.shadow.inherit = False; b1.name = "Chat bubble user"
        text(s, x + 0.45, ny + 0.19, nw - 0.7, 0.45, [[("Which device is bound to ", {"color": WHITE}), ("ACCT-4cd0…", {"color": WHITE, "bold": True, "font": "Courier New"}), ("?", {"color": WHITE})]], size=9, spacing=0)
        b2 = s.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(x + 0.15), Inches(ny + 0.78), Inches(nw - 0.75), Inches(0.42))
        b2.fill.solid(); b2.fill.fore_color.rgb = WHITE; b2.line.color.rgb = RULE; b2.shadow.inherit = False; b2.name = "Chat bubble model"
        text(s, x + 0.25, ny + 0.84, nw - 0.95, 0.35, "cam-porch", size=9, color=INK)
    else:
        photo(s, slug, x, ny, nw, nph, f"Photo: {name.lower()}")
    text(s, x + 0.1, ny + nph + 0.1, nw - 0.2, 0.3, name, size=14, bold=True, align=PP_ALIGN.CENTER, color=BLUE if outside else INK)
    text(s, x + 0.1, ny + nph + 0.43, nw - 0.2, 0.5, what, size=11, color=GREY, align=PP_ALIGN.CENTER)
    if i < 4:
        a = s.shapes.add_shape(MSO_SHAPE.RIGHT_ARROW, Inches(x + nw + 0.07), Inches(ny + nph / 2 - 0.13), Inches(ng - 0.14), Inches(0.26))
        a.fill.solid(); a.fill.fore_color.rgb = BLUE; a.line.fill.background(); a.shadow.inherit = False
        a.name = f"Flow arrow {i + 1}"
bx2 = X0 + 4 * nw + 3 * ng + 0.12
bnd = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(X0 - 0.12), Inches(ny - 0.15), Inches(bx2 - X0 + 0.12), Inches(nh + 0.3))
bnd.fill.background(); bnd.line.color.rgb = BLUE; bnd.line.width = Pt(1.25); bnd.line.dash_style = 4; bnd.shadow.inherit = False
bnd.name = "Company boundary"
text(s, X0 - 0.12, ny + nh + 0.2, 4.0, 0.3, "Inside the company", size=11, bold=True, color=BLUE)
card(s, X0, 5.55, 6.2, 1.0, fill=WHITE, line=RULE, name="Example question")
text(s, X0 + 0.3, 5.65, 5.7, 0.3, "The operator's question", size=12, bold=True, color=GREY)
text(s, X0 + 0.3, 5.98, 5.7, 0.45, [[("Which device is bound to ", {}), ("ACCT-4cd0…", {"color": OX, "bold": True, "font": "Courier New"}), ("?", {})]], size=17)
text(s, X0 + 6.55, 5.6, XW - 6.55, 1.0, [[("The account the question names ", {}), ("is itself the value that must not cross the boundary.", {"bold": True, "color": BLUE})]], size=16)
text(s, X0, 6.62, XW, 0.28, credit_line(["thermostat", "cloud", "operator"]), size=8, color=GREY, name="Photo credits")
source(s, "Illustrative deployment flow; setting as described in Wen & Zeng, Sec. introduction and Sec. problem.")

# 2 · Roadmap
s = title_only("Roadmap: four parts, one clip each", (
    "[0:40–1:30] Each part opens with a one-minute clip from our explainer video, then two or three slides of detail. "
    "Problem, method, evidence, and where the method applies and where it does not."))
parts = [("01", "The problem", "Hiding the value breaks the question; shortening the log drops the answer"),
         ("02", "The method", "Protect the whole record; rename with one shared, keyed map"),
         ("03", "The evidence", "Same accuracy as the best compressor, nothing recoverable"),
         ("04", "Scope & limits", "When renaming matters, what breaks it, what we did not test")]
cw, gap = (XW - 3 * 0.3) / 4, 0.3
for i, (n, h, d) in enumerate(parts):
    x = X0 + i * (cw + gap)
    card(s, x, 2.15, cw, 3.9, name=f"Part card {n}")
    text(s, x + 0.3, 2.4, cw - 0.6, 0.8, n, size=40, color=BLUE, bold=True)
    text(s, x + 0.3, 3.3, cw - 0.6, 0.5, h, size=20, bold=True)
    text(s, x + 0.3, 4.3, cw - 0.6, 1.1, d, size=14, color=GREY)
    play = s.shapes.add_shape(MSO_SHAPE.ISOSCELES_TRIANGLE, Inches(x + 0.32), Inches(5.68), Inches(0.24), Inches(0.22))
    play.rotation = 90
    play.fill.solid(); play.fill.fore_color.rgb = BLUE; play.line.fill.background()
    text(s, x + 0.7, 5.63, cw - 0.9, 0.35, "~1 min clip", size=13, color=BLUE, bold=True)

# ---------------------------------------------------------------- Part 1
section("Part 1 · The problem", "When the value that must stay hidden is the value the question points at",
        "[1:30–1:40] Part one: the problem.")
video_slide("One string, two jobs", "clip1_problem", "1:00", "The scene, and why both standard fixes fail",
            "[1:40–2:45] Play the clip (click the video). It shows the scene and the two standard fixes.")

# setting
s = title_only("Setting: dense logs, one question", (
    "[2:45–3:55] The benchmark: 2,728 cases built from six public sources. Each prompt is a long device log, "
    "median about 7,000 tokens, with about thirteen protected values injected. The question names exactly one "
    "entity. Important: the answer sits in the queried entity's record in 100% of cases because the constructor "
    "builds it that way. That is a design condition of the benchmark, not a claim about logs in the wild."))
card(s, X0, 2.1, 5.1, 4.55, fill=WHITE, line=RULE, name="Log example")
log = [("[record]", GREY, False), ("  account    ACCT-4cd0…", OX, True), ("  plan       home-basic", INK, False),
       ("  region     north", INK, False), ("  status     active", INK, False), ("  last_seen  today", INK, False),
       ("  bound_dev  cam-porch", INK, True)]
text(s, X0 + 0.35, 2.35, 4.6, 2.9, [[(t, {"color": c, "bold": b, "font": "Courier New"})] for t, c, b in log], size=15, spacing=2)
text(s, X0 + 0.35, 5.3, 4.6, 1.2, [[("Q: ", {"bold": True}), ("Which device is bound to ", {}), ("ACCT-4cd0…", {"color": OX, "bold": True, "font": "Courier New"}), ("?", {})]], size=16)
sx = X0 + 5.6
stat(s, sx, 2.1, 2.5, "2,728", "test cases from six public sources")
stat(s, sx + 2.75, 2.1, 2.5, "7,005", "median context tokens per case")
stat(s, sx, 3.85, 2.5, "12.8", "protected values injected per case")
stat(s, sx + 2.75, 3.85, 2.5, "100%", "answers co-located with the queried account (by construction)")
text(s, sx, 5.65, 5.3, 0.9, "Constructed example in the benchmark's format; the identifier the question needs is the one that must not leave.", size=13, color=GREY)
source(s, "Source: Wen & Zeng, Table tab_dataset (overall row).")

# threat model (shared with patch_threat_slide.py)
import threat_slide
threat_slide.draw(title_only(threat_slide.TITLE, threat_slide.NOTES))

# both fixes fail
s = title_only("Both fixes fail, for opposite reasons", (
    "[3:55–5:20] Masking: delete or black out the account. Nothing leaks, but the question now points at nothing. "
    "Masking followed by LLMLingua-2 scores F1 0.1712. Compression: rank lines by redundancy and keep half. The "
    "answer line looks ordinary, so the record that carries it is dropped in 11 to 54 percent of cases, and the "
    "account itself survives: published compressors leak in 88.8 to 100 percent of cases. Neither warns you; "
    "every method still prints an answer."))
for i, (h, sub, val, vl, val2, vl2) in enumerate([
        ("Masking", "Black out the identifier", "0.1712", "F1, masking + LLMLingua-2", "0.0%", "cases with a recoverable value"),
        ("Compression", "Keep the lines that look important", "11–54%", "of cases lose the answer record", "88.8–100%", "of cases leak a protected value")]):
    x = X0 + i * (XW / 2 + 0.15)
    w = XW / 2 - 0.15
    card(s, x, 2.1, w, 4.55, name=f"{h} card")
    text(s, x + 0.35, 2.3, w - 0.7, 0.5, h, size=24, bold=True, color=BLUE)
    text(s, x + 0.35, 2.85, w - 0.7, 0.4, sub, size=15, color=GREY)
    stat(s, x + 0.35, 3.45, w - 0.7, val, vl, color=BLUE)
    stat(s, x + 0.35, 4.85, w - 0.7, val2, vl2, color=BLUE)
text(s, X0, 6.45, XW, 0.4, [[("Failure mode: ", {"bold": True, "color": BLUE}), ("masking loses the referent, compression loses the record. Neither raises a warning.", {"bold": True})]], size=14)
source(s, "Source: Wen & Zeng, Table tab_external (F1, GIC and leak columns; n = 2,728, 50% budget).")

# ---------------------------------------------------------------- Part 2
section("Part 2 · The method", "Protect the record, rename the value, and write the same names into the question",
        "[5:20–5:30] Part two: the method.")
video_slide("Protect the record; four operations", "clip2_method", "1:06", "Why the record matters, and the rule",
            "[5:30–6:40] Play the clip. It covers the record observation and the two-by-two rule.")

s = title_only("Protect the record, not the line", (
    "[6:40–7:50] The answer lives in the queried account's record, usually several lines below the account line. "
    "A redundancy-only order keeps that record 47.5% of the time. Protecting only the account line raises it to "
    "57.6%. Protecting the whole record keeps it every time. On account questions the account and answer are "
    "always on different lines; on record-ID questions 43.6% are."))
figure(s, "fig1_answer_record_kept", X0, 1.95, 6.6, 4.75, "Bar chart: answer record kept, 47.5% / 57.6% / 100% by protection region")
rx = X0 + 7.0
card(s, rx, 2.1, XW - 7.0, 4.55, name="Record facts")
stat(s, rx + 0.3, 2.35, 3.3, "100%", "answer in the account's record (by construction)")
stat(s, rx + 0.3, 3.75, 3.3, "100%", "different lines, account questions (n = 1,500)")
stat(s, rx + 0.3, 5.15, 3.3, "43.6%", "different lines, record-ID questions (n = 1,228)")
source(s, "Source: Wen & Zeng, Table tab_external (GIC; n = 2,728); Table tab_dataset; Sec. analysis.")

s = title_only("DARK: four operations on two labels", (
    "[7:50–9:10] Each unit of the log gets two yes/no labels: is it sensitive, and does the question need it? "
    "Relevance is read from the question alone, as the record block that mentions the queried entity. "
    "Sensitive and needed: alias it. Sensitive and not needed: delete. Needed and harmless: keep. Everything else "
    "refills the remaining budget. No training, no model call, and it never looks at the reference answer."))
gx, gy, cw2, chh = X0 + 1.6, 2.45, 3.0, 1.75
text(s, gx, 2.0, cw2, 0.4, "needed (R)", size=15, bold=True, align=PP_ALIGN.CENTER)
text(s, gx + cw2, 2.0, cw2, 0.4, "not needed (¬R)", size=15, bold=True, color=GREY, align=PP_ALIGN.CENTER)
text(s, X0, gy + 0.65, 1.5, 0.5, "sensitive (S)", size=15, bold=True, align=PP_ALIGN.RIGHT)
text(s, X0, gy + chh + 0.65, 1.5, 0.5, "not sensitive (¬S)", size=15, bold=True, color=GREY, align=PP_ALIGN.RIGHT)
cells = [(0, 0, "alias", [("ACCT-4cd0… → [ACCT-A]", {"color": OX, "bold": True, "font": "Courier New"})], BLUE),
         (0, 1, "delete", [("ACCT-91f2… → removed", {"color": GREY, "font": "Courier New"})], INK),
         (1, 0, "keep", [("bound_dev cam-porch", {"font": "Courier New"})], INK),
         (1, 1, "refill", [("other lines, while room remains", {"color": GREY})], INK)]
for r, c, op, ex, col in cells:
    x, y = gx + c * cw2, gy + r * chh
    sh = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(x), Inches(y), Inches(cw2), Inches(chh))
    sh.fill.solid(); sh.fill.fore_color.rgb = LIGHT if (r, c) == (0, 0) else WHITE
    sh.line.color.rgb = INK; sh.line.width = Pt(1.25); sh.shadow.inherit = False
    sh.name = f"Cell {op}"
    text(s, x + 0.25, y + 0.25, cw2 - 0.5, 0.6, op, size=26, bold=True, color=col)
    text(s, x + 0.25, y + 1.0, cw2 - 0.4, 0.5, [ex], size=13)
px = gx + 2 * cw2 + 0.45
props = ["Training-free", "No model call", "Relevance read from the question alone", "Never reads the reference answer"]
text(s, px, 2.45, X0 + XW - px, 0.4, "Properties", size=18, bold=True, color=BLUE)
bullets(s, px, 3.0, X0 + XW - px, 3.2, props, size=15)
source(s, "Source: Wen & Zeng, Sec. method; docs/method.md.")

s = title_only("One shared, keyed alias map", (
    "[9:10–10:20] Two details make the renaming work. First, the question is rewritten with the same map, so the "
    "question and the log still name the same account. Second, aliases are assigned with a secret key. If they "
    "were assigned in sorted order, an attacker who sorts the aliases recovers every one: 100%. With the key, the "
    "rank attack recovers 19.1%, 864 of 4,512, about the same as guessing one in five."))
card(s, X0, 2.1, 5.0, 4.55, name="Shared map")
text(s, X0 + 0.35, 2.3, 4.3, 0.4, "Question", size=14, bold=True, color=GREY)
text(s, X0 + 0.35, 2.7, 4.3, 0.5, [[("Which device is bound to ", {}), ("[ACCT-A]", {"color": OX, "bold": True, "font": "Courier New"}), ("?", {})]], size=16)
text(s, X0 + 0.35, 3.45, 4.3, 0.4, "Log", size=14, bold=True, color=GREY)
text(s, X0 + 0.35, 3.85, 4.3, 0.5, [[("account    ", {"font": "Courier New"}), ("[ACCT-A]", {"color": OX, "bold": True, "font": "Courier New"})]], size=16)
text(s, X0 + 0.35, 4.6, 4.3, 0.4, "Map (kept on the user's side)", size=14, bold=True, color=GREY)
text(s, X0 + 0.35, 5.0, 4.3, 0.5, [[("ACCT-4cd0… → [ACCT-A]", {"color": OX, "bold": True, "font": "Courier New"})]], size=16)
text(s, X0 + 0.35, 5.6, 4.3, 0.9, "Same map on both sides, so the question keeps its referent.", size=14, color=GREY)
figure(s, "fig2_rank_attack", X0 + 5.4, 1.95, 5.5, 4.3, "Bar chart: aliases recovered by sorting, 100.0% unkeyed vs 19.1% keyed, chance 20%")
source(s, "Source: docs/method.md; src/rank_attack.py.")

# ---------------------------------------------------------------- Part 3
section("Part 3 · The evidence", "2,728 cases at half the log length",
        "[10:20–10:30] Part three: the evidence.")
video_slide("Same accuracy, nothing leaked", "clip3_evidence", "1:18", "Keyed renaming, the main comparison and its price",
            "[10:30–11:50] Play the clip. It covers the keyed map, the main scatter and the cost decomposition.")

s = title_only("Every arm on one chart: quality vs. leakage", (
    "[11:50–13:10] Every arm from the external-baselines table on the same 2,728 cases with Qwen2.5-7B at a 50% "
    "budget. Top-left is where you want to be. DARK reaches F1 0.4937; Quito-X, the strongest compressor, 0.4831. "
    "The difference, +0.0107 with interval minus 0.0091 to plus 0.0304, is within the noise. But Quito-X leaves a "
    "protected value recoverable in 98.1% of cases, DARK in 0%. Every published compressor sits at 88.8 to 100%."))
figure(s, "fig3_quality_vs_leakage", X0, 1.95, 7.1, 4.8, "Scatter: F1 against leak rate for every arm in Table tab_external; DARK top-left, Quito-X top-right")
rx = X0 + 7.45
w = XW - 7.45
card(s, rx, 2.1, w, 4.55, name="Headline numbers")
stat(s, rx + 0.3, 2.3, w - 0.5, "0.4937 vs 0.4831", "F1, DARK vs Quito-X (2025)", vsize=26)
text(s, rx + 0.3, 3.45, w - 0.5, 0.6, "Δ +0.0107 [−0.0091, +0.0304]: within the noise", size=13, color=INK)
stat(s, rx + 0.3, 4.15, w - 0.5, "0.0% vs 98.1%", "cases leaking a protected value", vsize=26, color=BLUE)
text(s, rx + 0.3, 5.3, w - 0.5, 1.2, "All published compressors: 88.8–100% leak", size=13, color=INK)
source(s, "Source: Wen & Zeng, Table tab_external (Qwen2.5-7B-Instruct, 50% budget, n = 2,728). Quito-X: Wang et al., 2025.")

s = title_only("What hiding costs; a direct leak test", (
    "[13:10–14:30] Hiding the account does cost accuracy against sending it openly: minus 0.1144 F1 in total. "
    "Almost all of it, minus 0.0931, comes from the hiding itself; only minus 0.0213 comes from halving the log. "
    "And the zero leakage was tested directly: asked to find the protected values, a model recovers 36.4% of them "
    "from the original log and none from DARK's prompt, with a 95% upper bound of 0.1%."))
figure(s, "fig4_cost_decomposition", X0, 1.95, 5.6, 4.6, "Bar chart: F1 cost versus the uncompressed prompt, split into hiding and halving, with 95% CIs")
ex = X0 + 6.1
w = XW - 6.1
figure(s, "fig5_extraction", ex, 1.95, 4.8, 4.1, "Bar chart: protected values recovered by a model, 36.4% from the original log vs 0.0% from DARK")
source(s, "Source: Wen & Zeng, Sec. results; results/diag/frontier.json; extraction test in Sec. results (results/diag/recall.json).")

s = title_only("The utility result depends on the question", (
    "[14:30–15:30] The aggregate hides which half is which. On the 1,228 questions that name an ordinary record "
    "identifier, DARK leads every compressor by 0.1196 to 0.4198 F1 and matches the uncompressed prompt at half its "
    "length. On the 1,500 that name a protected account, compressors score higher than DARK, but every one of them "
    "leaks on 89.5 to 100% of those cases. Aliasing alone does not rescue a compressor: Quito-X run on the aliased "
    "passage costs 0.0402 F1."))
for i, (h, n, big, lab, note) in enumerate([
        ("Questions naming a record ID", "n = 1,228", "+0.1196 to +0.4198", "F1 lead over every compressor", "Matches the uncompressed prompt at half the length"),
        ("Questions naming the account", "n = 1,500", "89.5–100%", "leak rate of every compressor scoring above DARK", "Here the comparison is quality with leakage vs. quality without")]):
    x = X0 + i * (XW / 2 + 0.15)
    w = XW / 2 - 0.15
    card(s, x, 2.1, w, 3.7, name=f"Split card {i}")
    text(s, x + 0.35, 2.3, w - 0.7, 0.5, h, size=20, bold=True, color=BLUE)
    text(s, x + 0.35, 2.85, w - 0.7, 0.4, n, size=14, color=GREY)
    stat(s, x + 0.35, 3.35, w - 0.7, big, lab, vsize=30, color=BLUE)
    text(s, x + 0.35, 4.95, w - 0.7, 0.7, note, size=14)
text(s, X0, 6.0, XW, 0.8, [[("Aliasing alone is not enough: ", {"bold": True, "color": BLUE}), ("Quito-X on the aliased passage costs 0.0402 F1. The operation, not the compression, is the contribution.", {})]], size=15)
source(s, "Source: Wen & Zeng, Abstract; Table tab_split.")

# ---------------------------------------------------------------- Part 4
section("Part 4 · Scope & limits", "When renaming matters, what breaks it, and what we have not tested",
        "[15:30–15:40] Part four: scope and limits.")
video_slide("Where it applies", "clip4_scope", "1:03", "Question types, large records, detector misses",
            "[15:40–16:45] Play the clip. It covers where renaming matters, two failure modes, and the close.")

s = title_only("Renaming pays only for account questions", (
    "[16:45–17:55] Rename versus delete, by question type. When the question names the protected account, renaming "
    "is worth plus 0.3273 F1. When it names an ordinary record ID, the difference is minus 0.0010, inside the "
    "noise; with no entity, plus 0.0013, not significant. Two failure modes: records longer than about twenty lines "
    "push the answer outside the kept window, F1 falls from 0.370 to 0.257 on account questions. And the zero "
    "depends on the detector: missing one value in a hundred leaks in 7.8% of cases, one in ten in 58.4%."))
figure(s, "fig6_rename_vs_delete", X0, 1.95, 6.0, 4.75, "Bar chart: F1 gain of renaming over deleting, by question type, with 95% CIs")
rx = X0 + 6.4
w = XW - 6.4
card(s, rx, 2.1, w, 2.15, name="Large records")
text(s, rx + 0.3, 2.25, w - 0.6, 0.4, "Large records", size=16, bold=True, color=BLUE)
text(s, rx + 0.3, 2.7, w - 0.6, 0.6, "0.370 → 0.257", size=28, bold=True, color=BLUE)
text(s, rx + 0.3, 3.35, w - 0.6, 0.8, "F1 on account questions when the record exceeds ~20 lines", size=13, color=GREY)
card(s, rx, 4.45, w, 2.2, name="Detector recall")
text(s, rx + 0.3, 4.6, w - 0.6, 0.4, "Detector misses (n = 500)", size=16, bold=True, color=BLUE)
text(s, rx + 0.3, 5.05, w - 0.6, 1.5, [[("1 in 100 missed → ", {}), ("7.8%", {"bold": True, "color": BLUE}), (" of cases leak", {})],
                                      [("1 in 10 missed → ", {}), ("58.4%", {"bold": True, "color": BLUE}), (" of cases leak", {})]], size=15)
source(s, "Source: Wen & Zeng, Table tab_ablation_alias; Table tab_split; Sec. analysis; Sec. discussion (results/diag/recall.json).")

s = title_only("Not tested yet, and what comes next", (
    "[17:55–18:55] Be clear about scope. Everything was tested on constructed logs, one question at a time. We have "
    "not tested real personal data, multi-turn chats, answers outside the account's record, two entities sharing an "
    "ID, a disclosed alias map, or linking across prompts. Two directions follow from the evidence: make the kept "
    "region cover the answer instead of relying on the fallback window, and a guarantee that survives an adversary "
    "holding the alias map."))
card(s, X0, 2.1, XW / 2 - 0.15, 4.55, name="Not tested")
text(s, X0 + 0.35, 2.3, XW / 2 - 0.8, 0.5, "Not tested", size=20, bold=True, color=BLUE)
bullets(s, X0 + 0.35, 2.9, XW / 2 - 0.8, 3.6, ["Real personal data", "Multi-turn chats", "Answer outside the account's record",
                                               "Two entities sharing one ID", "Alias map disclosed", "Linking across prompts"], size=15)
x2 = X0 + XW / 2 + 0.15
card(s, x2, 2.1, XW / 2 - 0.15, 4.55, name="Next steps")
text(s, x2 + 0.35, 2.3, XW / 2 - 0.8, 0.5, "Next", size=20, bold=True, color=BLUE)
bullets(s, x2 + 0.35, 2.9, XW / 2 - 0.8, 3.6, ["Widen the relevant region so it covers the answer, instead of relying on the fallback window",
                                               "A guarantee that holds against an adversary who has the alias map",
                                               "Evaluation on real, consented device logs"], size=15)
source(s, "Source: Wen & Zeng, Sec. discussion; Sec. conclusion. All results are on constructed benchmark logs.")

# take-aways (dark)
s = title_only("Take-aways", "")
s.notes_slide.notes_text_frame.text = (
    "[18:55–19:40] Three things to remember. The identifier is both the obstacle and the pointer. Keep its record "
    "and rename it with one keyed map shared by question and log. And at half the length that gives the strongest "
    "compressor's accuracy with nothing recoverable, on these constructed logs.")
tk = [("1", [("The value to hide is also the question's pointer: ", {"bold": True, "color": BLUE}), ("masking breaks the question, compression drops the answer.", {})]),
      ("2", [("Keep the whole record and rename the value ", {"bold": True, "color": BLUE}), ("with one keyed map, written into both the log and the question.", {})]),
      ("3", [("At half the length: Quito-X-level F1 (0.4937 vs 0.4831) with 0.0% leakage, ", {"bold": True, "color": BLUE}), ("on constructed logs.", {})])]
for i, (n, t) in enumerate(tk):
    y = 2.35 + i * 1.35
    circ = s.shapes.add_shape(MSO_SHAPE.OVAL, Inches(X0), Inches(y), Inches(0.75), Inches(0.75))
    circ.fill.solid(); circ.fill.fore_color.rgb = BLUE; circ.line.fill.background(); circ.shadow.inherit = False
    circ.name = f"Take-away {n}"
    text(s, X0, y, 0.75, 0.75, n, size=26, bold=True, color=WHITE, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
    text(s, X0 + 1.05, y + 0.02, XW - 1.05, 0.9, [t], size=20, color=INK, anchor=MSO_ANCHOR.MIDDLE)

# end
s = prs.slides.add_slide(L["Title Slide Nega"])
s.shapes.title.text = "Thank you"
s.placeholders[1].text = "Questions welcome"
s.placeholders[10].text = "github.com/firesaku/PrivTrim-IoT"
for r in s.placeholders[10].text_frame.paragraphs[0].runs:
    r.font._rPr.set("cap", "none")  # the template's footer style is all caps; keep the URL as typed
s.notes_slide.notes_text_frame.text = "[19:40–20:00] Thank you. Code, prompts and per-case records: github.com/firesaku/PrivTrim-IoT. Questions."

# image credits (backup slide after the close)
s = title_only("Image credits", "Backup slide: full attribution for the photographs used on the background slides.")
order = ["speaker", "camera", "doorbell", "lock", "thermostat", "lights", "plug", "router", "cloud", "operator"]
rows_c = []
for k in order:
    c = CREDITS[k]
    rows_c.append([(c["title"].replace("File:", ""), {"bold": True}), (f" — {c['author']}, {c['licence']}, ", {}), (c["page"], {"color": BLUE})])
text(s, X0, 1.95, XW, 4.8, rows_c, size=11, spacing=6)
source(s, "All photographs from Wikimedia Commons under the licences listed; cropped. CC BY-SA licences: https://creativecommons.org/licenses/by-sa/4.0/")

# ------------------------------------------------------------------ talk timing: rewrite the [mm:ss–mm:ss] prefix of every note
import re as _re
# seconds per slide, in deck order (after the template's five sample slides): ~21 min in total
DUR = [35, 50, 50, 30,            # cover, background ×2, roadmap
       10, 65, 50, 60, 80,        # Part 1: divider, video 1, setting, threat model, both fixes fail
       10, 70, 65, 75, 65,        # Part 2: divider, video 2, record, rule, keyed map
       10, 85, 75, 75, 60,        # Part 3: divider, video 3, scatter, cost, split
       10, 70, 65, 55,            # Part 4: divider, video 4, rename, not tested
       35, 20,                    # take-aways, thank you
       None]                      # image credits (backup, not timed)
_own = list(prs.slides)[5:]
assert len(_own) == len(DUR), (len(_own), len(DUR))
_t = 0
_fmt = lambda v: f"{v // 60}:{v % 60:02d}"
for _sl, _d in zip(_own, DUR):
    _tf = _sl.notes_slide.notes_text_frame
    _body = _re.sub(r"^\[[^\]]*\]\s*", "", _tf.text)
    if _d is None:
        _tf.text = f"[backup] {_body}"
        continue
    _tf.text = f"[{_fmt(_t)}–{_fmt(_t + _d)}] {_body}"
    _t += _d
print("talk length", _fmt(_t))

# ------------------------------------------------------------------ remove the template's sample slides (first five)
sldIdLst = prs.slides._sldIdLst
for sldId in list(sldIdLst)[:5]:
    prs.part.drop_rel(sldId.rId)
    sldIdLst.remove(sldId)

prs.core_properties.author = "Yukun Wen; Shijie Zeng"
prs.core_properties.title = "Keeping the Referent in the DARK"
prs.save(OUT)
print("saved", OUT, len(prs.slides), "slides")
