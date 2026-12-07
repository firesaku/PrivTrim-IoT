import React from "react";
import { useCurrentFrame } from "remotion";
import { At, BeatFrame, C, M, MONO, prog, Source, sync, Title, Txt, ArrowGlyph , useSpring } from "../lib";

const GX = 620, GY = 330, CWID = 520, CH = 200;

type Cell = { r: number; c: number; op: string; ex: React.ReactNode; at: number };

export const B4: React.FC = () => {
  const f = useCurrentFrame();
  const { s, w } = sync("B4");
  const sp = useSpring();
  const pRows = prog(f, w(0, "sensitive"), 12);
  const pCols = prog(f, w(0, "need"), 12);
  const pSum = prog(f, s(4) + 40, 12);
  const pFoot = prog(f, s(5), 12);

  const cells: Cell[] = [
    {
      r: 0, c: 0, op: "alias", at: w(1, "rename"),
      ex: (
        <span style={{ fontFamily: MONO, color: C.ox, fontWeight: 700 }}>
          ACCT-4cd0…<ArrowGlyph />[ACCT-A]
        </span>
      ),
    },
    {
      r: 0, c: 1, op: "delete", at: w(2, "delete"),
      ex: (
        <span style={{ fontFamily: MONO, color: C.grey }}>
          <span style={{ textDecoration: "line-through" }}>ACCT-91f2…</span>
          <ArrowGlyph />removed
        </span>
      ),
    },
    {
      r: 1, c: 0, op: "keep", at: w(3, "keep"),
      ex: <span style={{ fontFamily: MONO }}>bound_dev cam-porch</span>,
    },
    {
      r: 1, c: 1, op: "refill", at: w(4, "fills"),
      ex: <span style={{ color: C.grey }}>other lines, while room remains</span>,
    },
  ];

  return (
    <BeatFrame>
      <Title>The rule</Title>
      <At x={M} y={196} o={pSum} style={{ fontFamily: MONO, fontSize: 30 }}>
        <Txt>{"S×R → alias | S×¬R → delete | ¬S×R → keep | ¬S×¬R → refill"}</Txt>
      </At>
      {/* column headers: needed by the question? */}
      <At x={GX} y={GY - 56} w={CWID} o={pCols} style={{ fontSize: 34, fontWeight: 600, textAlign: "center" }}>needed (R)</At>
      <At x={GX + CWID} y={GY - 56} w={CWID} o={pCols} style={{ fontSize: 34, fontWeight: 600, textAlign: "center", color: C.grey }}>not needed (¬R)</At>
      {/* row headers: sensitive? */}
      <At x={M} y={GY + CH / 2 - 22} w={GX - M - 30} o={pRows} style={{ fontSize: 34, fontWeight: 600, textAlign: "right" }}>sensitive (S)</At>
      <At x={M} y={GY + CH + CH / 2 - 22} w={GX - M - 30} o={pRows} style={{ fontSize: 34, fontWeight: 600, textAlign: "right", color: C.grey }}>not sensitive (¬S)</At>
      {cells.map((c) => {
        const p = prog(f, c.at, 12);
        const pop = sp(c.at);
        const on = p > 0.5;
        return (
          <At
            key={c.op}
            x={GX + c.c * CWID}
            y={GY + c.r * CH}
            w={CWID}
            h={CH}
            o={Math.max(pRows, 0)}
            style={{
              border: `2.5px solid ${on ? C.ink : C.rule}`,
              marginLeft: c.c ? -2.5 : 0,
              marginTop: c.r ? -2.5 : 0,
              boxSizing: "border-box",
              padding: "26px 32px",
              background: on ? "#FFFFFF" : "transparent",
              zIndex: on ? 2 : 1,
              transform: `scale(${on ? 1 + 0.04 * Math.sin(Math.min(1, pop) * Math.PI) : 1})`,
            }}
          >
            <div style={{ fontSize: 48, fontWeight: 700, opacity: p }}>{c.op}</div>
            {(() => {
              const tIn = c.at - 18, tFly = c.at - 6;
              const appear = prog(f, tIn, 8), fly = sp(tFly, 16);
              const srcX = 960 - 200, srcY = 190; // staging spot above the grid
              const dstX = GX + c.c * CWID + 32, dstY = GY + c.r * CH + 26 + 58 + 18;
              const dx = (srcX - dstX) * (1 - Math.min(1, fly)), dy = (srcY - dstY) * (1 - Math.min(1, fly));
              return (
                <div style={{ fontSize: 30, marginTop: 18, opacity: appear, whiteSpace: "nowrap", transform: `translate(${dx}px, ${dy}px) scale(${1 + 0.15 * (1 - Math.min(1, fly))})`, transformOrigin: "left center" }}>
                  <span style={{ background: fly < 0.9 ? "#FFFFFF" : "transparent", border: `2px solid ${fly < 0.9 ? C.ink : "transparent"}`, padding: "2px 10px", marginLeft: -12 }}>{c.ex}</span>
                </div>
              );
            })()}
          </At>
        );
      })}
      <At x={M} y={GY + 2 * CH + 60} w={1728} o={pFoot} style={{ fontSize: 40, textAlign: "center" }}>
        DARK · training-free · no model call · never reads the reference answer
      </At>
      <Source>Source: Wen & Zeng, Keeping the Referent in the DARK, Sec. method · docs/method.md</Source>
    </BeatFrame>
  );
};
