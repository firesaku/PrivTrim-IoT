import React from "react";
import { useCurrentFrame } from "remotion";
import { At, BeatFrame, C, DrawPath, FlowCurve, M, MONO, prog, sync } from "../lib";
import { Record, ANSWER_LINE, ACCOUNT_LINE } from "../record";

const FS = 30, LH = FS * 1.45;
const RX = 560, RY = 420, RW = 800;
export const END_CARD_FRAMES = 165; // 5.5 s end card: ~1.2 s stagger in, then ≥ 4 s static

export const B8: React.FC = () => {
  const f = useCurrentFrame();
  const { s, w, frames } = sync("B8");
  const pIn = prog(f, s(0) - 12, 12);
  const pPtr = prog(f, w(1, "pointer"), 15);
  const pFull = prog(f, w(2, "keep"), 14);
  const pHi = prog(f, w(2, "works"), 12);
  const endAt = frames - END_CARD_FRAMES;

  if (f >= endAt) {
    return (
      <BeatFrame chapters={false}>
        <At x={M} y={330} w={1728} style={{ textAlign: "center" }}>
          {[
            <div style={{ fontSize: 72, fontWeight: 700, letterSpacing: -0.5 }}>Keeping the Referent in the DARK</div>,
            <div style={{ fontSize: 40, marginTop: 28 }}>Wen & Zeng</div>,
            <div style={{ fontSize: 40, marginTop: 64, color: C.ink }}>Rename the protected value and keep its whole record: the question still finds its answer.</div>,
            <div style={{ fontSize: 32, marginTop: 64, color: C.grey, fontFamily: MONO }}>github.com/firesaku/PrivTrim-IoT</div>,
          ].map((el, k) => {
            const q = prog(f - endAt, 4 + k * 7, 12);
            return <div key={k} style={{ opacity: q, transform: `translateY(${(1 - q) * 22}px)` }}>{el}</div>;
          })}
        </At>
      </BeatFrame>
    );
  }

  const grey = pFull < 0.5;
  const accY = RY + 2 + FS * 0.55 + LH * ACCOUNT_LINE + LH / 2;
  const accX = RX + FS * 0.8 + 2 + FS * 0.6 * 13;
  return (
    <BeatFrame>
      <At x={RX} y={200} w={RW} o={pIn} style={{ border: `2px solid ${C.ink}`, padding: "18px 26px", boxSizing: "border-box", fontSize: 40, background: "#FFFFFF" }}>
        Which device is bound to{" "}
        <span style={{ fontFamily: MONO, color: C.ox, fontWeight: 700, fontSize: 36, textDecoration: pHi > 0.5 ? "underline" : "none", textUnderlineOffset: 8, textDecorationThickness: 3 }}>[ACCT-A]</span>?
      </At>
      <At x={RX} y={RY} o={pIn}>
        <Record
          acct="[ACCT-A]"
          dev="cam-porch"
          fs={FS}
          width={RW}
          border={grey ? C.rule : C.ink}
          style={(i) => ({
            color: grey ? C.faint : undefined,
            accent: i === ACCOUNT_LINE && !grey,
            bold: i === ANSWER_LINE && !grey,
            bar: i === ANSWER_LINE && !grey ? 1 : 0,
          })}
        />
      </At>
      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
        <FlowCurve pts={[[RX + 640, 280], [RX + 760, 330], [accX + 260, accY - 30], [accX + 190, accY]]} p={pPtr} color={C.ox} />
        <rect x={accX - 8} y={accY - LH / 2 - 2} width={FS * 0.6 * 8 + 16} height={LH + 4} fill="none" stroke={C.ox} strokeWidth={2.5} opacity={pHi} />
      </svg>
    </BeatFrame>
  );
};
