import React from "react";
import { useCurrentFrame } from "remotion";
import { At, BeatFrame, C, M, N, prog, Source, sync, Title, Txt , useSpring , pulse, FlowCurve } from "../lib";
import T from "../data/tab_external.json";

// scatter geometry
const X0 = 210, X1 = 1000, Y0 = 680, YTOP = 230, F1MAX = 0.7;
const px = (leak: number) => X0 + ((X1 - X0) * leak) / 100;
const py = (f1: number) => Y0 - ((Y0 - YTOP) * f1) / F1MAX;
// cost geometry
const RX = 1110, ZERO = 1800, CS = 600 / 0.1319;
// extraction geometry
const EX = 1110, ES = 6.6;

const Whisker: React.FC<{ a: number; b: number; y: number; o: number }> = ({ a, b, y, o }) => (
  <g opacity={o} stroke={C.ink} strokeWidth={2.5}>
    <line x1={a} x2={b} y1={y} y2={y} />
    <line x1={a} x2={a} y1={y - 10} y2={y + 10} />
    <line x1={b} x2={b} y1={y - 10} y2={y + 10} />
  </g>
);

export const B6: React.FC = () => {
  const f = useCurrentFrame();
  const { s, w } = sync("B6");
  const sp = useSpring();
  const pAx = prog(f, s(0), 12);
  const pPts = prog(f, w(0, "test"), 14);
  const pPair = prog(f, w(1, "strongest"), 12);
  const pCap1 = prog(f, w(1, "noise"), 12);
  const pQLeak = prog(f, w(2, "keeps"), 12);
  const pDLeak = prog(f, w(3, "none"), 12);
  const pCost = prog(f, s(4), 12);
  const pCostHide = prog(f, w(4, "hiding", 1), 15);
  const pCostHalve = prog(f, w(4, "shortening"), 15);
  const pEx = prog(f, s(5) + 20, 12);
  const pExFull = prog(f, w(5, "recovers"), 15);
  const pExDark = prog(f, w(5, "none"), 12);

  const rows = T.rows;
  const dark = rows.find((r) => r.arm === "DARK")!;
  const quito = rows.find((r) => r.arm === "Quito-X")!;
  const full = rows.find((r) => r.arm === "full")!;
  const mask = rows.find((r) => r.arm === "mask_llmlingua2")!;

  const hideW = 0.0931 * CS, halveW = 0.0213 * CS;
  const rowY = [292, 392, 492];

  return (
    <BeatFrame>
      <Title>The evidence, and its price</Title>
      {/* ---------------- scatter ---------------- */}
      <At x={M} y={172} o={pAx} style={{ fontSize: 30, color: C.grey }}>F1 (answer quality, higher is better)</At>
      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
        <g opacity={pAx} stroke={C.ink} strokeWidth={2.5}>
          <line x1={X0} x2={X1 + 20} y1={Y0} y2={Y0} />
          <line x1={X0} x2={X0} y1={YTOP - 10} y2={Y0} />
          <line x1={X1} x2={X1} y1={Y0} y2={Y0 + 10} />
        </g>
        {/* bracket over the published compressors' leak range */}
        <g opacity={pQLeak} stroke={C.grey} strokeWidth={2.5} fill="none">
          <path d={`M ${px(88.8)} ${YTOP + 30} v -14 H ${px(100)} v 14`} />
        </g>
        {rows.map((r, idx) => {
          const ps = sp(w(0, "test") + idx * 2, 12);
          const isD = r.arm === "DARK", isQ = r.arm === "Quito-X";
          const fam = r.family;
          const rad = isD || isQ ? 13 : 9;
          const fill = isD ? C.ink : fam === "published" ? C.grey : "none";
          const stroke = isD || isQ ? C.ink : fam === "ours-variant" ? C.faint : C.grey;
          return <circle key={r.arm} cx={px(r.leak)} cy={py(r.f1)} r={rad * Math.max(0, ps)} fill={fill} stroke={stroke} strokeWidth={2.5} />;
        })}
        {/* same quality, leak taken away: a flow from Quito-X across to DARK */}
        <FlowCurve pts={[[px(quito.leak) - 26, py(quito.f1) + 22], [px(quito.leak) - 220, py(quito.f1) + 120], [px(dark.leak) + 90, py(dark.f1) + 170], [px(dark.leak) + 6, py(dark.f1) + 28]]} p={prog(f, w(3, "none"), 18)} color={C.grey} period={70} />
        <circle cx={px(dark.leak)} cy={py(dark.f1)} r={24} fill="none" stroke={C.ink} strokeWidth={2.5} opacity={pPair} />
        <circle cx={px(quito.leak)} cy={py(quito.f1)} r={24} fill="none" stroke={C.ink} strokeWidth={2.5} opacity={pPair} />
      </svg>
      {/* direct labels */}
      <At x={px(dark.leak) + 34} y={py(dark.f1) - 22} o={pPair} style={{ fontSize: 30, fontWeight: 700 }}>DARK {N.f1_dark}</At>
      <At x={px(dark.leak) + 34} y={py(dark.f1) + 14} o={pDLeak} style={{ fontSize: 30, fontWeight: 700, transform: `scale(${pulse(f, w(3, "none"), 0.2)})`, transformOrigin: "left center" }}>leak {N.leak_dark}</At>
      <At x={560} w={320} y={py(quito.f1) - 22} o={pPair} style={{ fontSize: 30, fontWeight: 700, textAlign: "right" }}>Quito-X {N.f1_quito}</At>
      <At x={560} w={320} y={py(quito.f1) + 14} o={pQLeak} style={{ fontSize: 30, textAlign: "right", transform: `scale(${pulse(f, w(2, "keeps"), 0.2)})`, transformOrigin: "right center" }}>leak {N.leak_quito}</At>
      <At x={px(full.leak) - 300} w={270} y={py(full.f1) - 20} o={pPts} style={{ fontSize: 30, color: C.grey, textAlign: "right" }}>uncompressed</At>
      <At x={px(mask.leak) + 26} y={py(mask.f1) - 2} o={pPts} style={{ fontSize: 30, color: C.grey }}>masking + LLMLingua-2</At>
      <At x={px(dark.leak) + 26} y={py(0.3142) - 6} o={pPts} style={{ fontSize: 30, color: C.grey }}>DARK ablations</At>
      <At x={px(88.8) - 420} w={(px(100) - px(88.8)) + 420} y={YTOP - 30} o={pQLeak} style={{ fontSize: 30, color: C.grey, textAlign: "right" }}>published compressors</At>
      {/* x axis */}
      <At x={X0 - 40} w={80} y={Y0 + 12} o={pAx} style={{ fontSize: 30, textAlign: "center" }}>{N.leak_dark}</At>
      <At x={X1 - 50} w={100} y={Y0 + 12} o={pAx} style={{ fontSize: 30, textAlign: "center" }}>{N.retain_block}</At>
      <At x={X0 + 100} w={X1 - X0 - 200} y={Y0 + 12} o={pAx} style={{ fontSize: 30, color: C.grey, textAlign: "center" }}>leak (share of cases) · n = {N.n_all}</At>
      <At x={M} w={960} y={772} o={pCap1} style={{ fontSize: 30, lineHeight: 1.25 }}>F1 0.4937 vs 0.4831 (Quito-X, 2025) · Δ +0.0107 [−0.0091, +0.0304]</At>
      <At x={M} w={960} y={850} o={pDLeak} style={{ fontSize: 30, lineHeight: 1.25 }}>leak 0.0% vs 98.1% · all published compressors 88.8–100%</At>

      {/* ---------------- cost ---------------- */}
      <At x={RX} y={180} o={pCost} style={{ fontSize: 30, color: C.grey }}>accuracy cost (F1)</At>
      <At x={RX} y={rowY[0] - 40} o={pCost} style={{ fontSize: 30 }}>cost vs uncompressed −0.1144 [−0.1319, −0.0971]</At>
      <At x={RX} y={rowY[1] - 40} o={pCostHide} style={{ fontSize: 30 }}>= hiding −0.0931 [−0.1085, −0.0780]</At>
      <At x={RX} y={rowY[2] - 40} o={pCostHalve} style={{ fontSize: 30 }}>+ halving −0.0213 [−0.0394, −0.0031]</At>
      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
        <line x1={ZERO} x2={ZERO} y1={rowY[0] - 4} y2={rowY[2] + 40} stroke={C.ink} strokeWidth={2.5} opacity={pCost} />
        {/* stacked total: hiding (ink) + halving (grey) */}
        <rect x={ZERO - hideW * pCostHide} y={rowY[0]} width={hideW * pCostHide} height={28} fill={C.ink} />
        <rect x={ZERO - hideW - halveW * pCostHalve} y={rowY[0]} width={halveW * pCostHalve} height={28} fill={C.grey} opacity={pCostHalve > 0 ? 1 : 0} />
        <rect x={ZERO - (hideW + halveW)} y={rowY[0]} width={hideW + halveW} height={28} fill="none" stroke={C.ink} strokeWidth={2.5} opacity={pCost} />
        <Whisker a={ZERO - 0.1319 * CS} b={ZERO - 0.0971 * CS} y={rowY[0] + 44} o={pCost} />
        <rect x={ZERO - hideW * pCostHide} y={rowY[1]} width={hideW * pCostHide} height={28} fill={C.ink} />
        <Whisker a={ZERO - 0.1085 * CS} b={ZERO - 0.078 * CS} y={rowY[1] + 44} o={pCostHide} />
        <rect x={ZERO - halveW * pCostHalve} y={rowY[2]} width={halveW * pCostHalve} height={28} fill={C.grey} />
        <Whisker a={ZERO - 0.0394 * CS} b={ZERO - 0.0031 * CS} y={rowY[2] + 44} o={pCostHalve} />
      </svg>

      {/* ---------------- extraction ---------------- */}
      <At x={EX} y={574} w={714} o={pEx} style={{ fontSize: 30, lineHeight: 1.25 }}>
        <Txt>{"extraction: 36.4% of values → 0.0%"}</Txt>
        <br />
        (95% upper bound 0.1%)
      </At>
      <At x={EX} y={664} o={pExFull} style={{ fontSize: 30 }}>original log</At>
      <At x={EX} y={782} o={pExDark} style={{ fontSize: 30, fontWeight: 700 }}>DARK</At>
      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
        <line x1={EX} x2={EX} y1={706} y2={870} stroke={C.ink} strokeWidth={2.5} opacity={pEx} />
        <rect x={EX} y={714} width={36.4 * ES * pExFull} height={34} fill={C.ink} />
        <line x1={EX} x2={EX + 0.1 * ES + 1} y1={846} y2={846} stroke={C.ink} strokeWidth={2.5} opacity={pExDark} />
      </svg>
      <At x={EX + 36.4 * ES + 16} y={712} o={pExFull} style={{ fontSize: 30, fontWeight: 700, transform: `scale(${pulse(f, w(5, "recovers") + 12, 0.2)})`, transformOrigin: "left center" }}>{N.extract_full}</At>
      <At x={EX + 16} y={826} o={pExDark} style={{ fontSize: 30, fontWeight: 700, transform: `scale(${pulse(f, w(5, "none"), 0.25)})`, transformOrigin: "left center" }}>{N.extract_dark}</At>
      <Source>
        Source: Wen & Zeng, Keeping the Referent in the DARK, Table tab_external; Sec. results · Quito-X (Wang et al., 2025), CPC (Liskavets et al., 2025), Provence (Chuang et al., 2025), LongLLMLingua (Jiang et al., 2024), LLMLingua-2 (Pan et al., 2024), Selective Context (Li et al., 2023) · n = 2,728
      </Source>
    </BeatFrame>
  );
};
