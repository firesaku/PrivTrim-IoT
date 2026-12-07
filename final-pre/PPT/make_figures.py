"""Publication-style figures for the talk deck (also usable in the paper).

Each figure is written as vector PDF (TrueType embedded), SVG (text kept as text) and a 600-dpi PNG
to figures/. Sizes match their slot on the 13.33 x 7.5 in slides, so fonts are 1:1 on screen.

Style: Arial; colour-blind-safe (KU blue for DARK, Okabe-Ito vermillion for methods that leak, greys
for the rest); direct labels instead of legends; 95 % CI whiskers wherever the paper reports one;
n on every panel. Every number comes from paper/tables, paper/sections or src/data/numbers.json.
"""
from __future__ import annotations

import os

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.ticker import FuncFormatter, MultipleLocator, PercentFormatter

OUT = "figures"
os.makedirs(OUT, exist_ok=True)

BLUE = "#0047BA"      # KU blue: DARK
VERM = "#D55E00"      # Okabe-Ito vermillion: methods that leak
INK = "#1A1A1A"
G1 = "#6E6E6E"
G2 = "#A8A8A8"
G3 = "#D9D9D9"
MINUS = "−"

plt.rcParams.update({
    "font.family": "Arial",
    "font.size": 13,
    "axes.labelsize": 13,
    "axes.titlesize": 13,
    "xtick.labelsize": 12,
    "ytick.labelsize": 12,
    "axes.edgecolor": INK,
    "axes.labelcolor": INK,
    "xtick.color": INK,
    "ytick.color": INK,
    "axes.linewidth": 0.9,
    "xtick.major.width": 0.9,
    "ytick.major.width": 0.9,
    "xtick.major.size": 3.5,
    "ytick.major.size": 3.5,
    "axes.spines.top": False,
    "axes.spines.right": False,
    "axes.unicode_minus": True,
    "pdf.fonttype": 42,
    "ps.fonttype": 42,
    "svg.fonttype": "none",
    "savefig.dpi": 600,
    "figure.dpi": 100,
})


def ygrid(ax):
    ax.yaxis.grid(True, color=G3, linewidth=0.7)
    ax.set_axisbelow(True)


def signed(v, nd=4):
    s = f"{abs(v):.{nd}f}"
    return ("+" if v > 0 else MINUS if v < 0 else "") + s


def save(fig, name):
    for ext in ("pdf", "svg", "png"):
        fig.savefig(f"{OUT}/{name}.{ext}", bbox_inches=None, facecolor="white")
    plt.close(fig)
    print("wrote", name)


# ---------------------------------------------------------------- 1 · answer record kept
def fig_gic():
    fig, ax = plt.subplots(figsize=(6.6, 4.75))
    fig.subplots_adjust(left=0.13, right=0.98, top=0.93, bottom=0.17)
    cats = ["Redundancy\norder", "+ account\nline", "+ whole\nrecord"]
    vals = [47.5, 57.6, 100.0]
    labs = ["47.5%", "57.6%", "100%"]
    cols = [G2, G1, BLUE]
    b = ax.bar(cats, vals, width=0.58, color=cols, edgecolor="none")
    for r, l in zip(b, labs):
        ax.text(r.get_x() + r.get_width() / 2, r.get_height() + 2, l, ha="center", va="bottom", fontsize=14, fontweight="bold",
                color=BLUE if l == "100%" else INK)
    ax.set_ylim(0, 112)
    ax.yaxis.set_major_locator(MultipleLocator(25))
    ax.yaxis.set_major_formatter(PercentFormatter(decimals=0))
    ax.set_ylim(0, 112)
    ax.spines["left"].set_bounds(0, 100)
    ax.set_ylabel("Answer record kept (% of cases)")
    ygrid(ax)
    ax.tick_params(axis="x", length=0)
    ax.text(0.0, -0.20, "Protection region (cumulative) · n = 2,728 cases · 50% budget", transform=ax.transAxes, fontsize=11, color=G1)
    save(fig, "fig1_answer_record_kept")


# ---------------------------------------------------------------- 2 · rank attack
def fig_rank():
    fig, ax = plt.subplots(figsize=(5.5, 4.3))
    fig.subplots_adjust(left=0.16, right=0.97, top=0.93, bottom=0.17)
    b = ax.bar(["Unkeyed\n(sorted order)", "Keyed\n(secret key)"], [100.0, 19.1], width=0.55, color=[VERM, BLUE])
    for r, l in zip(b, ["100.0%", "19.1%"]):
        ax.text(r.get_x() + r.get_width() / 2, max(r.get_height(), 22) + 2, l, ha="center", va="bottom", fontsize=14, fontweight="bold",
                color=VERM if l.startswith("100") else BLUE)
    ax.axhline(20, color=INK, linestyle=(0, (4, 3)), linewidth=1.0)
    ax.text(0.5, 21.5, "chance (1 in 5)", ha="center", va="bottom", fontsize=11, color=INK)
    ax.text(1, 9.5, "864 / 4,512", ha="center", va="center", fontsize=11, color="white", fontweight="bold")
    ax.set_ylim(0, 112)
    ax.spines["left"].set_bounds(0, 100)
    ax.yaxis.set_major_locator(MultipleLocator(25))
    ax.yaxis.set_major_formatter(PercentFormatter(decimals=0))
    ax.set_ylabel("Aliases recovered by sorting")
    ax.tick_params(axis="x", length=0)
    ygrid(ax)
    save(fig, "fig2_rank_attack")


# ---------------------------------------------------------------- 3 · quality vs leakage, every arm
def fig_frontier():
    # (label, leak %, F1, kind)   kind: dark | quito | pub | pubnative | mask | abl | full
    rows = [
        ("Uncompressed", 100.0, 0.6081, "full"),
        ("DARK", 0.0, 0.4937, "dark"),
        ("Quito-X", 98.1, 0.4831, "quito"), ("Quito-X", 98.1, 0.4862, "pubnative"),
        ("CPC", 92.6, 0.4740, "pub"), ("CPC", 93.4, 0.4523, "pubnative"),
        ("LongLLMLingua", 100.0, 0.4230, "pub"),
        ("Provence", 90.8, 0.4080, "pub"), ("Provence", 88.8, 0.4047, "pubnative"),
        ("LexComp", 100.0, 0.3696, "pub"),
        ("LLMLingua-2", 100.0, 0.2651, "pub"), ("LLMLingua-2", 100.0, 0.2433, "pubnative"),
        ("Selective Context", 100.0, 0.2588, "pub"),
        ("Masking + LLMLingua-2", 0.0, 0.1712, "mask"), ("Masking + LLMLingua-2", 0.0, 0.1663, "masknative"),
        ("abl", 0.0, 0.3482, "abl"), ("abl", 55.4, 0.3352, "abl"), ("abl", 0.0, 0.3142, "abl"),
        ("abl", 0.0, 0.1469, "abl"), ("abl", 0.5, 0.0981, "abl"),
    ]
    fig, ax = plt.subplots(figsize=(7.1, 4.8))
    fig.subplots_adjust(left=0.11, right=0.80, top=0.95, bottom=0.14)
    style = {
        "full": dict(marker="D", s=46, facecolor=INK, edgecolor=INK),
        "dark": dict(marker="o", s=120, facecolor=BLUE, edgecolor="white", linewidth=1.2, zorder=6),
        "quito": dict(marker="o", s=90, facecolor=VERM, edgecolor="white", linewidth=1.0, zorder=5),
        "pub": dict(marker="o", s=42, facecolor=VERM, edgecolor="none", alpha=0.55),
        "pubnative": dict(marker="o", s=42, facecolor="none", edgecolor=VERM, linewidth=1.0, alpha=0.8),
        "mask": dict(marker="s", s=44, facecolor=G1, edgecolor="none"),
        "masknative": dict(marker="s", s=44, facecolor="none", edgecolor=G1, linewidth=1.0),
        "abl": dict(marker="o", s=34, facecolor=G3, edgecolor=G1, linewidth=0.6),
    }
    for lab, lk, f1, k in rows:
        ax.scatter(lk, f1, **style[k])
    # direct labels
    ax.annotate("DARK", (0, 0.4937), xytext=(10, 6), textcoords="offset points", fontsize=13, fontweight="bold", color=BLUE)
    ax.annotate("Quito-X", (98.1, 0.4831), xytext=(-10, 8), textcoords="offset points", ha="right", fontsize=13, fontweight="bold", color=VERM)
    ax.annotate("Uncompressed", (100, 0.6081), xytext=(10, 0), textcoords="offset points", ha="left", va="center", fontsize=11, color=INK)
    ax.annotate("Masking + LLMLingua-2", (0, 0.1712), xytext=(10, 0), textcoords="offset points", va="center", fontsize=11, color=G1)
    ax.annotate("DARK ablations", (0, 0.3482), xytext=(10, 2), textcoords="offset points", va="center", fontsize=11, color=G1)
    # labels for the published compressors, placed to the right of the plot
    right = [("CPC", 0.4740), ("LongLLMLingua", 0.4230), ("Provence", 0.4080), ("LexComp", 0.3696),
             ("LLMLingua-2", 0.2651), ("Selective Context", 0.2588)]
    ys = [0.470, 0.430, 0.395, 0.360, 0.285, 0.250]
    for (name, f1), y in zip(right, ys):
        ax.annotate(name, xy=(101.5, f1), xytext=(108, y), textcoords="data", fontsize=10.5, va="center",
                    color=VERM if name == "Quito-X" else G1, annotation_clip=False,
                    arrowprops=dict(arrowstyle="-", color=G2, linewidth=0.6, shrinkA=0, shrinkB=2))
    # the comparison that matters
    ax.annotate("", xy=(4.5, 0.4937), xytext=(93.5, 0.4831),
                arrowprops=dict(arrowstyle="-|>", color=INK, linewidth=1.0, mutation_scale=12, connectionstyle="arc3,rad=0.18"))
    ax.text(45, 0.605, "ΔF1 +0.0107 [−0.0091, +0.0304]\nleak 98.1% → 0.0%", ha="center", va="center", fontsize=11, color=INK)
    ax.set_xlim(-5, 105)
    ax.set_ylim(0, 0.7)
    ax.spines["bottom"].set_bounds(0, 100)
    ax.spines["left"].set_bounds(0, 0.7)
    ax.xaxis.set_major_locator(MultipleLocator(25))
    ax.xaxis.set_major_formatter(PercentFormatter(decimals=0))
    ax.yaxis.set_major_locator(MultipleLocator(0.1))
    ax.yaxis.set_major_formatter(FuncFormatter(lambda v, _: f"{v:.1f}"))
    ax.set_xlabel("Leak: cases with a recoverable protected value")
    ax.set_ylabel("F1 (higher is better)")
    ygrid(ax)
    ax.text(0, -0.155, "Filled: matched 50% budget · hollow: method's own default length · n = 2,728 · Qwen2.5-7B-Instruct",
            transform=ax.transAxes, fontsize=10, color=G1)
    save(fig, "fig3_quality_vs_leakage")


# ---------------------------------------------------------------- 4 · cost decomposition with 95% CIs
def fig_cost():
    fig, ax = plt.subplots(figsize=(5.6, 4.6))
    fig.subplots_adjust(left=0.17, right=0.95, top=0.92, bottom=0.16)
    cats = ["Total", "Hiding", "Halving"]
    v = [-0.1144, -0.0931, -0.0213]
    lo = [-0.1319, -0.1085, -0.0394]
    hi = [-0.0971, -0.0780, -0.0031]
    y = [2, 1, 0]
    cols = [INK, BLUE, G2]
    ax.barh(y, v, height=0.55, color=cols)
    ax.errorbar(v, y, xerr=[[a - b for a, b in zip(v, lo)], [b - a for a, b in zip(v, hi)]], fmt="none", ecolor=INK, elinewidth=1.1, capsize=4)
    for yy, vv, l, h in zip(y, v, lo, hi):
        ax.text(l - 0.006, yy + 0.09, f"{signed(vv)}", ha="right", va="center", fontsize=13, fontweight="bold", color=INK)
        ax.text(l - 0.006, yy - 0.17, f"[{signed(l)}, {signed(h)}]", ha="right", va="center", fontsize=10, color=G1)
    ax.axvline(0, color=INK, linewidth=0.9)
    ax.set_yticks(y)
    ax.set_yticklabels(cats)
    ax.tick_params(axis="y", length=0)
    ax.set_xlim(-0.235, 0.005)
    ax.set_ylim(-0.55, 2.55)
    ax.xaxis.set_major_locator(MultipleLocator(0.05))
    ax.xaxis.set_major_formatter(FuncFormatter(lambda x, _: "0" if abs(x) < 1e-9 else f"{MINUS}{abs(x):.2f}"))
    ax.spines["left"].set_visible(False)
    ax.set_xlabel("Change in F1 (95% CI)")
    ax.xaxis.grid(True, color=G3, linewidth=0.7)
    ax.set_axisbelow(True)
    save(fig, "fig4_cost_decomposition")


# ---------------------------------------------------------------- 5 · extraction attack
def fig_extract():
    fig, ax = plt.subplots(figsize=(4.8, 4.1))
    fig.subplots_adjust(left=0.18, right=0.96, top=0.92, bottom=0.17)
    b = ax.bar(["Original log", "DARK prompt"], [36.4, 0.0], width=0.55, color=[VERM, BLUE])
    ax.text(0, 36.4 + 1.5, "36.4%", ha="center", va="bottom", fontsize=14, fontweight="bold", color=VERM)
    ax.plot([1 - 0.08, 1 + 0.08], [0.1, 0.1], color=BLUE, linewidth=2)
    ax.text(1, 2.2, "0.0%", ha="center", va="bottom", fontsize=14, fontweight="bold", color=BLUE)
    ax.text(1, 7.2, "95% upper bound 0.1%", ha="center", va="bottom", fontsize=10, color=G1)
    ax.set_ylim(0, 45)
    ax.spines["left"].set_bounds(0, 40)
    ax.yaxis.set_major_locator(MultipleLocator(10))
    ax.yaxis.set_major_formatter(PercentFormatter(decimals=0))
    ax.set_ylabel("Protected values recovered by a model")
    ax.tick_params(axis="x", length=0)
    ygrid(ax)
    save(fig, "fig5_extraction")


# ---------------------------------------------------------------- 6 · rename vs delete by question type
def fig_rename():
    fig, ax = plt.subplots(figsize=(6.0, 4.75))
    fig.subplots_adjust(left=0.15, right=0.97, top=0.93, bottom=0.2)
    cats = ["Names an\naccount", "Names a\nrecord ID", "Names\nnothing"]
    ns = ["n = 1,500", "n = 1,228", "n = 300"]
    v = [0.3273, -0.0010, 0.0013]
    ci = [(0.3040, 0.3513), (-0.0105, 0.0086), None]
    x = [0, 1, 2]
    ax.bar(x, v, width=0.55, color=[BLUE, G2, G2])
    for xi, vi, c in zip(x, v, ci):
        if c:
            ax.errorbar(xi, vi, yerr=[[vi - c[0]], [c[1] - vi]], fmt="none", ecolor=INK, elinewidth=1.1, capsize=4)
    ax.text(0, 0.3513 + 0.034, f"{signed(0.3273)}", ha="center", va="bottom", fontsize=14, fontweight="bold", color=BLUE)
    ax.text(0, 0.3513 + 0.012, "[+0.3040, +0.3513]", ha="center", va="bottom", fontsize=10, color=G1)
    ax.text(1, 0.0086 + 0.012, f"{signed(-0.0010)}", ha="center", va="bottom", fontsize=13, fontweight="bold", color=INK)
    ax.text(1, 0.0086 + 0.042, "[−0.0105, +0.0086]", ha="center", va="bottom", fontsize=10, color=G1)
    ax.text(2, 0.0013 + 0.012, f"{signed(0.0013)} n.s.", ha="center", va="bottom", fontsize=13, fontweight="bold", color=INK)
    ax.axhline(0, color=INK, linewidth=0.9)
    ax.set_xticks(x)
    ax.set_xticklabels([f"{c}\n({n})" for c, n in zip(cats, ns)])
    ax.tick_params(axis="x", length=0)
    ax.spines["bottom"].set_visible(False)
    ax.set_ylim(-0.05, 0.45)
    ax.yaxis.set_major_locator(MultipleLocator(0.1))
    ax.yaxis.set_major_formatter(FuncFormatter(lambda v, _: "0" if abs(v) < 1e-9 else signed(v, 1)))
    ax.set_ylabel("F1 gain, rename vs. delete (95% CI)")
    ygrid(ax)
    save(fig, "fig6_rename_vs_delete")


if __name__ == "__main__":
    fig_gic()
    fig_rank()
    fig_frontier()
    fig_cost()
    fig_extract()
    fig_rename()
