import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { At, BeatFrame, C, DrawPath, FlowCurve, EASE, LockIcon, M, MONO, prog, Source, sync, Title, lerp, useSpring } from "../lib";
import { Record, recordHeight } from "../record";

const ACCTS: [string, string][] = [
  ["ACCT-91f2…", "hub-garage"],
  ["ACCT-a7e3…", "lamp-hall"],
  ["ACCT-4cd0…", "cam-porch"],
  ["ACCT-2b6d…", "lock-door"],
];
export const TARGET = 2;
const FS = 28, LH = FS * 1.45, GAP = 22;
const STRIDE = recordHeight(FS) + GAP;
const PX = M, PY = 250, PW = 860, PH = 650; // log window
const SCROLL = STRIDE * 1.35;

export const B1: React.FC = () => {
  const f = useCurrentFrame();
  const { s, w } = sync("B1");
  const scroll = interpolate(f, [s(0) + 10, s(0) + 70], [0, SCROLL], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE });
  const sp = useSpring();
  const pBox = prog(f, w(1, "chatbot") - 6, 12);
  const pQ = prog(f, w(1, "account"), 14);
  // typewriter: the question types itself while the narration says it
  const Q1 = "Which device is bound to ", Q2 = "ACCT-4cd0…", Q3 = "?";
  const tType0 = w(1, "chatbot") + 4, tType1 = w(1, "account") + 6;
  const nType = Math.floor(interpolate(f, [tType0, tType1], [0, Q1.length + Q2.length + Q3.length], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  const typed = (Q1 + Q2 + Q3).slice(0, nType);
  const caret = f < tType1 + 30 && Math.floor(f / 8) % 2 === 0;
  const pLockS = sp(s(2));
  const pLock = prog(f, s(2), 12);
  const pArrow = prog(f, s(3), 15);
  const pStmt = prog(f, w(3, "only"), 12);

  // geometry of the target account value inside the log window
  const accY = PY + TARGET * STRIDE + FS * 0.55 + 2 + LH * 1 + LH / 2 - scroll;
  const accX = PX + FS * 0.8 + 2 + FS * 0.6 * 13; // start of value (monospace advance ≈ 0.6 em)
  const accX2 = accX + FS * 0.6 * 10;
  const QX = 1080, QY = 330;

  return (
    <BeatFrame>
      <Title>The scene</Title>
      <At x={PX} y={PY - 52} style={{ fontSize: 30, color: C.grey }}>device log (excerpt)</At>
      <At x={PX} y={PY} w={PW} h={PH} style={{ overflow: "hidden", borderTop: `2px solid ${C.rule}`, borderBottom: `2px solid ${C.rule}` }}>
        <div style={{ transform: `translateY(${-scroll}px)` }}>
          {ACCTS.map(([a, d], k) => (
            <div key={k} style={{ marginBottom: GAP }}>
              <Record acct={a} dev={d} fs={FS} width={PW} style={(i) => (k === TARGET && i === 1 ? { accent: pQ > 0.5 } : {})} />
            </div>
          ))}
        </div>
      </At>
      {/* lock on the protected value */}
      <At x={accX2 + 14} y={accY - 26} o={pLock} style={{ transform: `scale(${0.4 + 0.6 * pLockS})`, transformOrigin: "center" }}>
        <LockIcon size={44} />
      </At>
      {/* prompt box */}
      <At x={QX} y={QY - 52} o={pBox} style={{ fontSize: 30, color: C.grey }}>prompt to the chatbot</At>
      <At x={QX} y={QY} w={W_Q} o={pBox} style={{ border: `2px solid ${C.ink}`, padding: "26px 30px", boxSizing: "border-box", fontSize: 40, lineHeight: 1.3, background: "#FFFFFF", height: 108 }}>
        {typed.slice(0, Q1.length)}
        {typed.length > Q1.length ? <span style={{ fontFamily: MONO, color: C.ox, fontWeight: 700, fontSize: 36 }}>{typed.slice(Q1.length, Q1.length + Q2.length)}</span> : null}
        {typed.slice(Q1.length + Q2.length)}
        <span style={{ display: "inline-block", width: 3, height: 40, marginLeft: 3, verticalAlign: "-6px", background: C.ink, opacity: caret ? 1 : 0 }} />
      </At>
      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
        <FlowCurve pts={[[QX + 560, QY + 104], [QX + 480, QY + 260], [accX2 + 260, accY - 10], [accX2 + 70, accY]]} p={pArrow} color={C.ox} />
        <path d={`M ${accX2 + 86} ${accY - 12} L ${accX2 + 70} ${accY} L ${accX2 + 88} ${accY + 8}`} fill="none" stroke={C.ox} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" opacity={pArrow > 0.95 ? 1 : 0} />
      </svg>
      <At x={QX} y={640} w={744} o={pStmt} style={{ fontSize: 40, lineHeight: 1.25, transform: `translateY(${lerp(12, 0, pStmt)}px)` }}>
        Same string: what must stay hidden = what the question points at
      </At>
      <Source>Illustration: a constructed log in the format of the benchmark (Wen & Zeng, Keeping the Referent in the DARK, Table tab_dataset)</Source>
    </BeatFrame>
  );
};
const W_Q = 744;
