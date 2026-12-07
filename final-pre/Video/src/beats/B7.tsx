import React from "react";
import { useCurrentFrame } from "remotion";
import { At, BeatFrame, C, M, N, prog, Source, sync, Title, Txt , pulse } from "../lib";

// rename-vs-delete columns
const BASE = 480, SC = 150 / 0.3273; // px per F1 unit
const COLX = [M + 20, M + 340, M + 660], COLW = 300, BW = 120;
const COLS = [
  { name: ["question names", "an account"], v: 0.3273, ci: [0.304, 0.3513] as [number, number] | null, val: N.alias_vs_del_account, ciTxt: N.ci_alias_vs_del_account, n: N.n_account_q },
  { name: ["question names", "a record ID"], v: -0.001, ci: [-0.0105, 0.0086] as [number, number] | null, val: N.alias_vs_del_recordid, ciTxt: N.ci_alias_vs_del_recordid, n: N.n_recordid_q },
  { name: ["question names", "nothing"], v: 0.0013, ci: null, val: N.alias_vs_del_topical + " n.s.", ciTxt: "", n: N.n_lb_variant },
];

// big-block bars
const BBX = 1160, BBASE = 520, BBS = 200 / 0.37;

// recall plot
const RX0 = M + 60, RX1 = 860, RY0 = 900, RYT = 750; // 0..60% mapped to RY0..RYT? (no ticks printed)
const ry = (pct: number) => RY0 - ((RY0 - RYT) * pct) / 60;

const NOT_TESTED = ["real personal data", "multi-turn chats", "answer outside the account's record", "two entities sharing one ID", "alias map disclosed", "linking across prompts"];

export const B7: React.FC = () => {
  const f = useCurrentFrame();
  const { s, w } = sync("B7");
  const pCol0 = prog(f, w(0, "hidden"), 14);
  const pCol12 = prog(f, w(1, "ordinary"), 14);
  const pCol3 = prog(f, w(1, "nothing", 0), 14);
  const pBig = prog(f, w(2, "twenty"), 14);
  const pRec = prog(f, w(3, "finding"), 14);
  const pRec1 = prog(f, w(3, "one"), 12);
  const pNT = prog(f, w(4, "built"), 12);
  const pCols = [pCol0, pCol12, pCol3];

  return (
    <BeatFrame>
      <Title>Where it applies</Title>
      {/* ---------- rename vs delete ---------- */}
      <At x={M} y={182} o={pCol0} style={{ fontSize: 30, color: C.grey }}>rename vs delete (F1 difference)</At>
      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
        <line x1={M} x2={M + 980} y1={BASE} y2={BASE} stroke={C.ink} strokeWidth={2.5} opacity={pCol0} />
        {COLS.map((c, k) => {
          const cx = COLX[k] + COLW / 2;
          const h = c.v * SC * pCols[k];
          return (
            <g key={k} opacity={pCols[k] > 0 ? 1 : 0}>
              <rect x={cx - BW / 2} y={h >= 0 ? BASE - h : BASE} width={BW} height={Math.max(Math.abs(h), 2.5)} fill={k === 0 ? C.ink : C.grey} />
              {c.ci ? (
                <g stroke={C.ink} strokeWidth={2.5} opacity={pCols[k]}>
                  <line x1={cx} x2={cx} y1={BASE - c.ci[1] * SC} y2={BASE - c.ci[0] * SC} />
                  <line x1={cx - 16} x2={cx + 16} y1={BASE - c.ci[1] * SC} y2={BASE - c.ci[1] * SC} />
                  <line x1={cx - 16} x2={cx + 16} y1={BASE - c.ci[0] * SC} y2={BASE - c.ci[0] * SC} />
                </g>
              ) : null}
            </g>
          );
        })}
      </svg>
      {COLS.map((c, k) => {
        const top = BASE - Math.max(c.ci ? c.ci[1] : c.v, 0.02) * SC - 86;
        return (
          <React.Fragment key={k}>
            <At x={COLX[k]} w={COLW} y={top} o={pCols[k]} style={{ textAlign: "center", fontSize: 30, lineHeight: 1.15 }}>
              <b>{c.val}</b>
              <br />
              <span style={{ color: C.grey }}>{c.ciTxt || " "}</span>
            </At>
            <At x={COLX[k]} w={COLW} y={BASE + 14} o={pCols[k]} style={{ textAlign: "center", fontSize: 30, lineHeight: 1.12 }}>
              {c.name[0]}
              <br />
              {c.name[1]}
              <div style={{ color: C.grey }}>(n = {c.n})</div>
            </At>
          </React.Fragment>
        );
      })}

      {/* ---------- big records ---------- */}
      <At x={BBX} y={182} w={664} o={pBig} style={{ fontSize: 30, lineHeight: 1.2 }}>
        <Txt>{"block > 20 lines: F1 0.370 → 0.257 (account questions)"}</Txt>
      </At>
      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, opacity: pBig }}>
        <line x1={BBX} x2={BBX + 600} y1={BBASE} y2={BBASE} stroke={C.ink} strokeWidth={2.5} />
        <rect x={BBX + 80} y={BBASE - 0.37 * BBS * pBig} width={140} height={0.37 * BBS * pBig} fill={C.grey} />
        <rect x={BBX + 360} y={BBASE - 0.257 * BBS * pBig} width={140} height={0.257 * BBS * pBig} fill={C.ink} />
      </svg>
      <At x={BBX + 50} w={200} y={BBASE - 0.37 * BBS - 44} o={pBig} style={{ fontSize: 30, fontWeight: 700, textAlign: "center" }}>{N.bigblock_f1_from}</At>
      <At x={BBX + 330} w={200} y={BBASE - 0.257 * BBS - 44} o={pBig} style={{ fontSize: 30, fontWeight: 700, textAlign: "center" }}>{N.bigblock_f1_to}</At>
      <At x={BBX + 30} w={240} y={BBASE + 12} o={pBig} style={{ fontSize: 30, textAlign: "center" }}>compact blocks</At>
      <At x={BBX + 310} w={240} y={BBASE + 12} o={pBig} style={{ fontSize: 30, textAlign: "center" }}>
        <Txt>{"block > 20 lines"}</Txt>
      </At>

      {/* ---------- detector recall ---------- */}
      <At x={M} y={628} w={900} o={pRec} style={{ fontSize: 30, lineHeight: 1.2 }}>
        <Txt>{"detector misses 1 in 100 → 7.8% of cases leak · 1 in 10 → 58.4% (n = 500)"}</Txt>
      </At>
      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
        <g opacity={pRec}>
          <line x1={RX0} x2={RX1} y1={RY0} y2={RY0} stroke={C.ink} strokeWidth={2.5} />
          <line x1={RX0} x2={RX0} y1={RYT - 10} y2={RY0} stroke={C.ink} strokeWidth={2.5} />
        </g>
        <line x1={RX0 + 200} y1={ry(7.8)} x2={RX0 + 200 + 440 * pRec1} y2={ry(7.8) + (ry(58.4) - ry(7.8)) * pRec1} stroke={C.ink} strokeWidth={2.5} />
        <circle cx={RX0 + 200} cy={ry(7.8)} r={10 * pulse(f, w(3, "one"), 0.6)} fill={C.ink} opacity={pRec} />
        <circle cx={RX0 + 640} cy={ry(58.4)} r={10 * pulse(f, w(3, "one") + 14, 0.6)} fill={C.ink} opacity={pRec1 > 0.95 ? 1 : 0} />
      </svg>
      <At x={RX0 + 150} y={ry(7.8) - 52} o={pRec} style={{ fontSize: 30, fontWeight: 700 }}>{N.recall_miss_1pct_leak}</At>
      <At x={RX0 + 480} w={120} y={ry(58.4) - 20} o={pRec1} style={{ fontSize: 30, fontWeight: 700, textAlign: "right" }}>{N.recall_miss_10pct_leak}</At>
      <At x={RX0 + 16} y={RYT - 14} o={pRec} style={{ fontSize: 30, color: C.grey }}>leak</At>

      {/* ---------- not tested ---------- */}
      <At x={1000} y={628} w={824} o={pNT} style={{ fontSize: 30, lineHeight: 1.3 }}>
        <div style={{ fontWeight: 700, marginBottom: 6 }}>not tested:</div>
        {NOT_TESTED.map((t, k) => (
          <div key={t} style={{ display: "flex", gap: 14, opacity: prog(f, w(4, "built") + 6 + k * 5, 10), transform: `translateX(${(1 - prog(f, w(4, "built") + 6 + k * 5, 10)) * 24}px)` }}>
            <span style={{ color: C.grey }}>–</span>
            <span>{t}</span>
          </div>
        ))}
      </At>
      <Source>Source: Wen & Zeng, Keeping the Referent in the DARK, Table tab_ablation_alias; Table tab_split; Sec. analysis; Sec. discussion (results/diag/recall.json)</Source>
    </BeatFrame>
  );
};
