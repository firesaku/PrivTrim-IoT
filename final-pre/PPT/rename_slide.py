"""Left half of the "when renaming pays" slide (slide 22), shared by build_deck.py and patch_rename_slide.py.

Numbers: paper/tables/tab_ablation_alias.tex, "delete, question redacted" columns, i.e. both arms hide
every protected account in the question and the log. LongBench single-hop and two-hop keep 3-5
protected accounts in every prompt (results/latency/entity_count.md).
"""
from __future__ import annotations

from pptx.chart.data import CategoryChartData
from pptx.dml.color import RGBColor
from pptx.enum.chart import XL_CHART_TYPE, XL_LABEL_POSITION, XL_LEGEND_POSITION, XL_TICK_LABEL_POSITION
from pptx.enum.text import PP_ALIGN
from pptx.util import Inches, Pt

BLUE = RGBColor(0x00, 0x47, 0xBA)
INK = RGBColor(0x14, 0x14, 0x14)
GREY = RGBColor(0x6B, 0x6B, 0x6B)
RULE = RGBColor(0xD0, 0xCF, 0xCD)
PLACE = RGBColor(0xA9, 0xA9, 0xA9)
X0 = 1.49

TITLE = "Renaming pays when several accounts share a prompt"
NOTES = (
    "[0:00–1:05] When does renaming matter most? When several protected accounts end up in the same prompt. In the "
    "LongBench variants every prompt keeps three to five protected accounts. Both arms here hide every account in the "
    "question and in the log; the only difference is the replacement. A single placeholder collapses all the accounts "
    "into one token, and the reader can no longer tell which record is which. Renaming gives each account its own "
    "alias: plus 0.79 F1 on single-hop and plus 0.57 on two-hop. On the right, two failure modes: records longer "
    "than about twenty lines push the answer outside the kept window, F1 falls from 0.370 to 0.257 on account "
    "questions. And the zero depends on the detector: missing one value in a hundred leaks in 7.8% of cases, one in "
    "ten in 58.4%.")
SOURCE = ("Source: Wen & Zeng, Table tab_ablation_alias (both arms hide every account in question and log; "
          "LongBench, n = 300 each); Table tab_split; Sec. discussion (results/diag/recall.json).")

CATS = ["Single-hop", "Two-hop"]
DARK = (0.9607, 0.6700)        # two-hop: the re-run DARK the redacted delta is measured against
PLACEHOLDER = (0.1667, 0.0956)
DELTA = ["+0.79 [+0.74, +0.84]", "+0.57 [+0.51, +0.64]"]


def _text(slide, x, y, w, h, runs, size=13, color=INK, bold=False, align=PP_ALIGN.LEFT):
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    p = tf.paragraphs[0]
    p.alignment = align
    for t, o in ([(runs, {})] if isinstance(runs, str) else runs):
        r = p.add_run()
        r.text = t
        r.font.size = Pt(o.get("size", size))
        r.font.bold = o.get("bold", bold)
        r.font.color.rgb = o.get("color", color)
    return tb


def draw_left(slide):
    """Chart and labels in the left column (x 1.49-7.49, y 1.95-6.70)."""
    _text(slide, X0, 1.95, 6.0, 0.35, [("3–5 secret accounts in every prompt", {"bold": True, "color": BLUE}),
                                       ("   LongBench, n = 300", {"color": GREY})], size=14)
    cd = CategoryChartData()
    cd.categories = CATS
    cd.add_series("Rename (DARK)", DARK)
    cd.add_series("One blank", PLACEHOLDER)
    gf = slide.shapes.add_chart(XL_CHART_TYPE.COLUMN_CLUSTERED, Inches(X0), Inches(2.35), Inches(6.0), Inches(3.65), cd)
    gf.name = "Rename vs placeholder"
    ch = gf.chart
    ch.font.size = Pt(12)
    ch.font.name = "Arial"
    ch.font.color.rgb = INK
    ch.has_title = False
    ch.has_legend = True
    ch.legend.position = XL_LEGEND_POSITION.TOP
    ch.legend.include_in_layout = False
    ch.legend.font.size = Pt(12)
    pl = ch.plots[0]
    pl.gap_width = 80
    pl.overlap = -10
    pl.has_data_labels = True
    dl = pl.data_labels
    dl.number_format = "0.00"
    dl.number_format_is_linked = False
    dl.position = XL_LABEL_POSITION.OUTSIDE_END
    dl.font.size = Pt(14)
    dl.font.bold = True
    for ser, col in zip(pl.series, (BLUE, PLACE)):
        ser.format.fill.solid()
        ser.format.fill.fore_color.rgb = col
    va = ch.value_axis
    va.minimum_scale, va.maximum_scale, va.major_unit = 0, 1.0, 0.25
    va.has_major_gridlines = True
    va.major_gridlines.format.line.color.rgb = RULE
    va.format.line.fill.background()
    va.tick_labels.font.size = Pt(11)
    va.tick_labels.font.color.rgb = GREY
    va.tick_labels.number_format = "0.00"
    va.tick_labels.number_format_is_linked = False
    va.has_title = True
    va.axis_title.text_frame.text = "F1"
    r = va.axis_title.text_frame.paragraphs[0].runs[0]
    r.font.size, r.font.bold, r.font.color.rgb = Pt(11), False, GREY
    ca = ch.category_axis
    ca.tick_label_position = XL_TICK_LABEL_POSITION.LOW
    ca.tick_labels.font.size = Pt(13)
    ca.format.line.color.rgb = GREY
    # gain under each group, aligned with the two category halves of the plot area
    for i, d in enumerate(DELTA):
        _text(slide, X0 + 0.55 + i * 2.75, 6.08, 2.6, 0.55,
              [("Δ ", {"color": GREY}), (d.split(" ", 1)[0], {"bold": True, "color": BLUE, "size": 18}),
               ("  " + d.split(" ", 1)[1], {"color": GREY, "size": 11})], align=PP_ALIGN.CENTER)
    return gf
