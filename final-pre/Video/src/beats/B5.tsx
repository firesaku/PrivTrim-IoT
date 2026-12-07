import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { At, BeatFrame, C, EASE, KeyIcon, M, MONO, N, prog, Source, sync, Title, Txt, ArrowGlyph , useSpring , pulse } from "../lib";

const GX = M + 40, GY = 640, GW = 1400, GH = 64; // gauge

/** crossfade between the raw value and its alias at frame `at` */
const Swap: React.FC<{ p: number }> = ({ p }) => (
  <span style={{ position: "relative", display: "inline-block", verticalAlign: "bottom", width: `${(10 - 2 * p) * 0.6}em`, fontFamily: MONO, color: C.ox, fontWeight: 700, whiteSpace: "nowrap" }}>
    <span style={{ position: "absolute", left: 0, top: 0, opacity: p < 0.5 ? 1 : 0, transform: `perspective(400px) rotateX(${Math.min(1, p * 2) * 90}deg)`, transformOrigin: "50% 50%" }}>ACCT-4cd0…</span>
    <span style={{ visibility: "hidden" }}>[ACCT-A]</span>
    <span style={{ position: "absolute", left: 0, top: 0, opacity: p >= 0.5 ? 1 : 0, whiteSpace: "nowrap", transform: `perspective(400px) rotateX(${(1 - Math.max(0, p * 2 - 1)) * -90}deg)`, transformOrigin: "50% 50%" }}>[ACCT-A]</span>
  </span>
);

export const B5: React.FC = () => {
  const f = useCurrentFrame();
  const { s, w } = sync("B5");
  const pIn = prog(f, s(0) - 10, 12);
  const pSwap = prog(f, w(0, "renamed"), 16);
  const sp = useSpring();
  const keyS = sp(w(1, "key"), 10);
  const pMap = prog(f, w(0, "map"), 12);
  const pKey = prog(f, w(1, "key"), 12);
  const pG = prog(f, s(2), 12);
  const tDown = w(3, "recover");
  const pDown = interpolate(f, [tDown, tDown + 45], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE });
  // gauge counts up while the narration describes the unkeyed attack, then drains when the key is applied
  const tUp = w(2, "recovers");
  const pUp = interpolate(f, [tUp, tUp + 36], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE });
  const v = pDown > 0 ? 100 - (100 - 19.1) * pDown : 100 * pUp;
  const shown = pDown >= 1 ? N.rank_keyed : pDown > 0 ? `${v.toFixed(1)}%` : pUp >= 1 ? N.rank_unkeyed : `${v.toFixed(1)}%`;
  // five aliases: scrambled → sorted by the attacker → scrambled again under the key
  const ALIAS = ["A", "B", "C", "D", "E"];
  const ORDERS = [[2, 0, 4, 1, 3], [0, 1, 2, 3, 4], [3, 0, 2, 4, 1]];
  const pSort = sp(w(2, "sorts"), 16), pKeyed = sp(tDown, 16);
  const slotOf = (k: number) => {
    const o0 = ORDERS[0].indexOf(k), o1 = ORDERS[1].indexOf(k), o2 = ORDERS[2].indexOf(k);
    return o0 + (o1 - o0) * Math.min(1.05, pSort) + (o2 - o1) * Math.min(1.05, pKeyed);
  };
  const pChips = prog(f, s(2) - 4, 12);
  const pChance = prog(f, w(3, "guessing"), 12);
  const pLine = prog(f, tDown + 50, 12);

  return (
    <BeatFrame>
      <Title>The renaming is shared and keyed</Title>
      {/* question and log rewritten in the same frame */}
      <At x={M} y={214} o={pIn} style={{ fontSize: 30, color: C.grey }}>question</At>
      <At x={M} y={256} w={900} o={pIn} style={{ border: `2px solid ${C.ink}`, padding: "16px 24px", boxSizing: "border-box", fontSize: 36, background: "#FFFFFF" }}>
        Which device is bound to <Swap p={pSwap} />?
      </At>
      <At x={M} y={370} o={pIn} style={{ fontSize: 30, color: C.grey }}>log</At>
      <At x={M} y={412} w={900} o={pIn} style={{ border: `2px solid ${C.rule}`, padding: "16px 24px", boxSizing: "border-box", fontSize: 32, fontFamily: MONO, background: "#FFFFFF", whiteSpace: "pre" }}>
        {"  account    "}
        <Swap p={pSwap} />
      </At>
      {/* the shared map */}
      <At x={1090} y={300} o={pMap} style={{ border: `2px solid ${C.ink}`, padding: "20px 28px", fontSize: 32, background: "#FFFFFF" }}>
        <div style={{ fontSize: 30, color: C.grey, marginBottom: 8 }}>one map, both sides</div>
        <span style={{ fontFamily: MONO, color: C.ox, fontWeight: 700 }}>
          ACCT-4cd0…<ArrowGlyph />[ACCT-A]
        </span>
      </At>
      <At x={1600} y={322} o={pKey}>
        <div style={{ transform: `rotate(${(1 - keyS) * -120}deg)`, transformOrigin: "20px 42px" }}><KeyIcon size={84} /></div>
      </At>
      <At x={1590} y={420} o={pKey} style={{ fontSize: 30, color: C.grey }}>secret key</At>

      {/* the attacker sorts the aliases */}
      {ALIAS.map((a, k) => (
        <At key={a} x={M + slotOf(k) * 176} y={510} o={pChips} style={{ fontFamily: MONO, fontSize: 26, padding: "4px 12px", border: `2px solid ${k === 0 ? C.ox : C.rule}`, background: "#FFFFFF", color: k === 0 ? C.ox : C.grey, fontWeight: k === 0 ? 700 : 400 }}>
          [ACCT-{a}]
        </At>
      ))}
      {/* rank attack gauge */}
      <At x={GX} y={GY - 56} o={pG} style={{ fontSize: 30, color: C.grey }}>aliases recovered by sorting (rank attack)</At>
      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, opacity: pG }}>
        <rect x={GX} y={GY} width={GW} height={GH} fill="none" stroke={C.rule} strokeWidth={2.5} />
        <rect x={GX} y={GY} width={(GW * v) / 100} height={GH} fill={C.ink} />
        <line x1={GX} x2={GX} y1={GY - 10} y2={GY + GH + 10} stroke={C.ink} strokeWidth={2.5} />
        <line x1={GX + GW * 0.2} x2={GX + GW * 0.2} y1={GY - 18} y2={GY + GH + 18} stroke={C.grey} strokeWidth={2.5} strokeDasharray="8 7" opacity={pChance} />
      </svg>
      <At x={GX + GW + 24} y={GY + 2} o={f >= tUp ? pG : 0} style={{ fontSize: 52, fontWeight: 700, transform: `scale(${pulse(f, tDown + 45, 0.16) * pulse(f, tUp + 36, 0.1)})`, transformOrigin: "left center" }}>{shown}</At>
      <At x={GX + GW * 0.2 - 120} y={GY + GH + 24} w={240} o={pChance} style={{ fontSize: 30, color: C.grey, textAlign: "center" }}>chance (1 of 5)</At>
      <At x={GX} y={GY + GH + 24} o={pG * (1 - pDown)} style={{ fontSize: 30 }}>without key</At>
      <At x={GX} y={GY + GH + 24} o={pDown} style={{ fontSize: 30, fontWeight: 600 }}>with key</At>
      <At x={GX} y={GY + GH + 96} o={pLine} style={{ fontSize: 30 }}>
        <Txt>{"rank attack: 100.0% → 19.1% (864 / 4,512) · chance 20%"}</Txt>
      </At>
      <Source>Source: docs/method.md; src/rank_attack.py</Source>
    </BeatFrame>
  );
};
