import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { At, BeatFrame, C, EASE, M, N, prog, Source, sync, Title , pulse } from "../lib";
import { Record, ACCOUNT_LINE, ANSWER_LINE } from "../record";

const FS = 34, LH = FS * 1.45, CW = 800;
const CX = M + 24, CY = 250;
const lineTop = (i: number) => CY + 2 + FS * 0.55 + i * LH;

// chart
const BX = 1060, BASE = 760, SCALE = 4.4; // px per percentage point (100% → 440 px)
const BARW = 170, BGAP = 100;
const BARS = [
  { label: ["redundancy", "order"], v: 47.5, s: N.retain_redundancy },
  { label: ["+ account", "line"], v: 57.6, s: N.retain_anchor_line },
  { label: ["+ whole", "record"], v: 100, s: N.retain_block },
];

export const B3: React.FC = () => {
  const f = useCurrentFrame();
  const { s, w } = sync("B3");
  const pCard = prog(f, w(0, "record"), 12);
  const pAns = prog(f, w(0, "answer"), 12);
  const pNote1 = prog(f, w(0, "inside"), 12);
  const pLines = prog(f, w(0, "lines"), 14);
  const tBar = [w(1, "keeps"), s(2), w(3, "whole")];
  const pB = tBar.map((t) => interpolate(f, [t, t + 30], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE }));
  const pFrame2 = prog(f, s(2), 20);
  const pFrame3 = prog(f, w(3, "whole"), 24);

  // which record lines a redundancy-only order keeps (illustrative): drops account and answer lines
  // a scan line sweeps down the record while the first bar counts; lines drop out as it passes
  const scanY = interpolate(f, [tBar[0], tBar[0] + 30], [lineTop(1), lineTop(7)], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const scanO = f >= tBar[0] && f <= tBar[0] + 36 ? 1 : 0;
  const passed = (i: number, t0: number) => f >= t0 + 4 * (i - 1) + 2;
  const greyed = (i: number) => {
    if (!passed(i, tBar[0])) return false;
    if (passed(i, w(3, "whole"))) return false; // whole record restored, top to bottom
    if (i === ACCOUNT_LINE) return pFrame2 < 0.5;
    return i === ANSWER_LINE || i === 2 || i === 5;
  };

  return (
    <BeatFrame>
      <Title>Protect the record, not the line</Title>
      <At x={CX} y={CY} o={pCard}>
        <Record
          acct="ACCT-4cd0…"
          dev="cam-porch"
          fs={FS}
          width={CW}
          border={C.rule}
          style={(i) => ({
            color: greyed(i) ? C.faint : undefined,
            accent: i === ACCOUNT_LINE && !greyed(i),
            bold: i === ANSWER_LINE && pAns > 0.5,
            bar: i === ANSWER_LINE ? pAns : 0,
          })}
        />
      </At>
      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
        <rect x={CX + 4} y={scanY - 2} width={CW - 8} height={4} fill={C.ink} opacity={0.35 * scanO} />
        {/* bracket: account line → answer line */}
        <g opacity={pLines}>
          <path d={`M ${CX + CW + 14} ${lineTop(ACCOUNT_LINE) + LH / 2} h 22 V ${lineTop(ANSWER_LINE) + LH / 2} h -22`} fill="none" stroke={C.grey} strokeWidth={2.5} />
        </g>
        {/* frame 2: the account line only */}
        <rect x={CX - 8} y={lineTop(ACCOUNT_LINE) - 4} width={CW + 16} height={LH + 8} fill="none" stroke={C.ink} strokeWidth={2.5} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - pFrame2} opacity={pFrame2 > 0 ? 1 : 0} />
        {/* frame 3: the whole record */}
        <rect x={CX - 16} y={CY - 10} width={CW + 32} height={lineTop(7) - CY + FS * 0.55 + 22} fill="none" stroke={C.ink} strokeWidth={2.5} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - pFrame3} opacity={pFrame3 > 0 ? 1 : 0} />
      </svg>
      <At x={M} y={690} w={900} o={pNote1} style={{ fontSize: 30, lineHeight: 1.25 }}>
        answer in the account's record:<br />by construction (100% of annotations)
      </At>
      <At x={M} y={790} w={900} o={pLines} style={{ fontSize: 30, lineHeight: 1.25, color: C.ink }}>
        account and answer on different lines:<br />100% (n = 1,500) · 43.6% (n = 1,228)
      </At>

      {/* ---------- bars ---------- */}
      <At x={BX} y={232} o={pB[0]} style={{ fontSize: 30, color: C.grey }}>answer record kept (% of cases)</At>
      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
        <line x1={BX} x2={BX + 3 * BARW + 2 * BGAP + 40} y1={BASE} y2={BASE} stroke={C.ink} strokeWidth={2.5} opacity={pB[0]} />
        {BARS.map((b, k) => {
          const h = b.v * SCALE * pB[k];
          return <rect key={k} x={BX + 20 + k * (BARW + BGAP)} y={BASE - h} width={BARW} height={h} fill={k === 2 ? C.ink : C.grey} />;
        })}
      </svg>
      {BARS.map((b, k) => {
        const x = BX + 20 + k * (BARW + BGAP);
        const v = b.v * pB[k];
        const txt = pB[k] >= 1 ? b.s : `${v.toFixed(1)}%`;
        return (
          <React.Fragment key={k}>
            <At x={x - 30} w={BARW + 60} y={BASE - b.v * SCALE * pB[k] - 52} o={pB[k] > 0 ? 1 : 0} style={{ textAlign: "center", fontSize: 40, fontWeight: 700, transform: `scale(${pulse(f, tBar[k] + 30, 0.18)})` }}>{txt}</At>
            <At x={x - 40} w={BARW + 80} y={BASE + 10} o={prog(f, tBar[k] - 6, 10)} style={{ textAlign: "center", fontSize: 30, lineHeight: 1.12 }}>
              {b.label[0]}
              <br />
              {b.label[1]}
            </At>
            <At x={x - 40} w={BARW + 80} y={BASE + 86} o={prog(f, tBar[k] - 6, 10)} style={{ textAlign: "center", fontSize: 30, color: C.grey }}>
              n = {N.n_all}
            </At>
          </React.Fragment>
        );
      })}
      <Source>Source: Wen & Zeng, Keeping the Referent in the DARK, Table tab_external (GIC column) · Table tab_dataset · Sec. analysis · n = 2,728</Source>
    </BeatFrame>
  );
};
