import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { FlowCurve } from "../lib";
import { At, BeatFrame, C, DrawPath, EASE, M, MONO, prog, Source, sync, Title, lerp , useSpring } from "../lib";
import { Record } from "../record";

const LX = M, LW = 800; // masking panel
const RX = 1024, RW = 800; // compression panel
const TOP = 210;

/** a compact "card" standing for one record; answer card carries the 3 px left bar */
const Card: React.FC<{ answer?: boolean; color?: string }> = ({ answer, color = C.ink }) => (
  <div style={{ width: 104, height: 78, border: `2px solid ${color}`, background: "#FFFFFF", boxSizing: "border-box", position: "relative", padding: "12px 12px" }}>
    {[0, 1, 2].map((i) => (
      <div key={i} style={{ height: 4, width: i === 1 ? 52 : 74, background: color === C.ink ? C.faint : C.rule, marginBottom: 14 }} />
    ))}
    {answer ? <div style={{ position: "absolute", left: 6, top: 10, width: 3, height: 54, background: color }} /> : null}
  </div>
);

const METHODS = ["Masking", "Selective Context", "LLMLingua-2", "LongLLMLingua", "CPC", "Provence", "Quito-X"];

export const B2: React.FC = () => {
  const f = useCurrentFrame();
  const { s, w } = sync("B2");
  const pPanels = prog(f, w(0, "two"), 12);
  const pMask = prog(f, w(1, "black"), 14);
  const pPtr = prog(f, w(1, "points"), 15);
  const pCapL = prog(f, w(1, "nothing"), 12);
  const pFunnel = prog(f, s(2), 12);
  const pKeep = interpolate(f, [w(2, "keep"), w(2, "keep") + 15], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE });
  const pDrop = prog(f, w(3, "thrown"), 15);
  const pCapR = prog(f, w(3, "thrown") + 8, 12);
  const pHalf = prog(f, s(4), 12);
  const tiles0 = s(5) + 10;
  const sp = useSpring();

  // compression: 6 cards above the funnel; kept = 0,2,4 ; answer card = 3 (looks plain → dropped)
  const cardsY0 = TOP + 90, cardsY1 = TOP + 330;
  const cardX0 = (k: number) => RX + 30 + k * 126;
  const keptSlot: Record<number, number> = { 0: 0, 2: 1, 4: 2 };
  return (
    <BeatFrame>
      <Title>Both standard fixes fail</Title>
      {/* ---------- masking ---------- */}
      <At x={LX} y={TOP} o={pPanels} style={{ fontSize: 40, fontWeight: 600 }}>Masking</At>
      <At x={LX} y={TOP + 70} w={LW} o={pPanels} style={{ border: `2px solid ${C.ink}`, padding: "16px 22px", boxSizing: "border-box", fontSize: 34, background: "#FFFFFF" }}>
        Which device is bound to{" "}
        <span style={{ position: "relative", fontFamily: MONO, fontSize: 30 }}>
          ACCT-4cd0…
          <span style={{ position: "absolute", left: -2, right: -2, top: 4, bottom: 0, background: C.ink, transformOrigin: "left", transform: `scaleX(${pMask})` }} />
        </span>
        ?
      </At>
      <At x={LX + 120} y={TOP + 230} o={pPanels}>
        <Record acct="ACCT-4cd0…" dev="cam-porch" fs={20} width={560} style={(i) => (i === 1 ? { masked: true, maskP: pMask } : {})} />
      </At>
      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
        {/* the question's pointer ends in empty space */}
        <FlowCurve pts={[[LX + 560, TOP + 128], [LX + 760, TOP + 200], [LX + 760, TOP + 330], [LX + 740, TOP + 420]]} p={pPtr} fadeEnd period={60} />
        <circle cx={LX + 740} cy={TOP + 432} r={12} fill="none" stroke={C.ink} strokeWidth={2.5} strokeDasharray="4 5" opacity={pPtr > 0.95 ? 1 : 0} />
        {/* the lost part in each panel, marked when the narration names both */}
        <circle cx={LX + 740} cy={TOP + 432} r={34} fill="none" stroke={C.grey} strokeWidth={2.5} strokeDasharray="8 8" opacity={pHalf} />
        <rect x={RX + 40 - 14} y={cardsY1 + 20 - 14} width={132} height={106} fill="none" stroke={C.grey} strokeWidth={2.5} strokeDasharray="8 8" opacity={pHalf} />
      </svg>
      <At x={LX} y={TOP + 466} o={pCapL} style={{ fontSize: 30 }}>
        Masking: question loses its referent
      </At>

      {/* ---------- compression ---------- */}
      <At x={RX} y={TOP} o={pPanels} style={{ fontSize: 40, fontWeight: 600 }}>Compression</At>
      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, opacity: pFunnel }}>
        <path d={`M ${RX + 20} ${TOP + 190} L ${RX + 780} ${TOP + 190} L ${RX + 560} ${TOP + 300} L ${RX + 240} ${TOP + 300} Z`} fill="none" stroke={C.ink} strokeWidth={2.5} strokeLinejoin="round" />
      </svg>
      {[0, 1, 2, 3, 4, 5].map((k) => {
        const kept = k in keptSlot;
        const isAns = k === 3;
        const x0 = cardX0(k), y0 = cardsY0;
        let x = x0, y = y0, o = pFunnel, color = C.ink;
        if (kept) {
          x = lerp(x0, RX + 250 + keptSlot[k] * 126, pKeep);
          y = lerp(y0, cardsY1, pKeep);
        } else if (isAns) {
          // falls through with the others, then is thrown out and greys
          // enters the funnel with the others, waits in its mouth, then is thrown out to the side
          const mx = RX + 348, my = TOP + 205;
          x = lerp(lerp(x0, mx, pKeep), RX + 40, pDrop);
          y = lerp(lerp(y0, my, pKeep), cardsY1 + 20, pDrop);
          color = pDrop > 0.5 ? C.faint : C.ink;
        } else {
          o = pFunnel * (1 - pKeep);
          y = lerp(y0, y0 + 60, pKeep);
        }
        return (
          <At key={k} x={x} y={y} o={o} style={{ transform: isAns ? `rotate(${-14 * pDrop}deg)` : undefined }}>
            <Card answer={isAns} color={color} />
          </At>
        );
      })}
      <At x={RX + 640} y={cardsY1 + 20} o={pKeep} style={{ fontSize: 30, color: C.grey }}>kept (half)</At>
      <At x={RX} y={TOP + 466} o={pCapR} style={{ fontSize: 30 }}>
        Compression: answer record dropped
      </At>

      {/* ---------- every method still prints an answer ---------- */}
      {METHODS.map((m, k) => {
        const p = prog(f, tiles0 + k * 5, 10);
        const sc = 0.85 + 0.15 * sp(tiles0 + k * 5);
        return (
          <At key={m} x={M + k * 249} y={738} w={232} h={170} o={p} style={{ transform: `scale(${sc})`, border: `2px solid ${C.rule}`, padding: "10px 14px", boxSizing: "border-box", background: "#FFFFFF" }}>
            <div style={{ fontSize: 30, fontWeight: 600, lineHeight: 1.08, height: 66, display: "flex", alignItems: "flex-end" }}>{m}</div>
            <div style={{ fontSize: 30, color: C.ink, lineHeight: 1.2, marginTop: 6 }}>output: yes</div>
            <div style={{ fontSize: 30, color: C.grey, lineHeight: 1.2 }}>warning: none</div>
          </At>
        );
      })}
      <Source>
        Source: Wen & Zeng, Table tab_external · Selective Context (Li et al., 2023) · LLMLingua-2 (Pan et al., 2024) · LongLLMLingua (Jiang et al., 2024) · CPC (Liskavets et al., 2025) · Provence (Chuang et al., 2025) · Quito-X (Wang et al., 2025)
      </Source>
    </BeatFrame>
  );
};
