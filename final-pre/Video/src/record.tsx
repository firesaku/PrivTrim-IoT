import React from "react";
import { C, MONO } from "./lib";

// Illustrative log record (constructed example, not real data).
export const recordLines = (acct: string, dev: string): [string, string][] => [
  ["record", ""],
  ["account", acct],
  ["plan", "home-basic"],
  ["region", "north"],
  ["status", "active"],
  ["last_seen", "today"],
  ["bound_dev", dev],
];
export const ACCOUNT_LINE = 1;
export const ANSWER_LINE = 6;

export type LineStyle = { color?: string; masked?: boolean; maskP?: number; bold?: boolean; bar?: number; accent?: boolean };

/** One record block. fs = font size; line height = fs * 1.45. */
export const Record: React.FC<{
  acct: string;
  dev: string;
  fs?: number;
  width: number;
  style?: (i: number) => LineStyle;
  border?: string;
}> = ({ acct, dev, fs = 28, width, style = (): LineStyle => ({}), border = C.rule }) => {
  const lh = fs * 1.45;
  const lines = recordLines(acct, dev);
  return (
    <div style={{ width, border: `2px solid ${border}`, background: "#FFFFFF", padding: `${fs * 0.55}px ${fs * 0.8}px`, boxSizing: "border-box", fontFamily: MONO, fontSize: fs, lineHeight: `${lh}px` }}>
      {lines.map(([k, v], i) => {
        const s = style(i);
        if (i === 0)
          return (
            <div key={i} style={{ color: s.color ?? C.grey, whiteSpace: "pre" }}>
              {"[record]"}
            </div>
          );
        return (
          <div key={i} style={{ position: "relative", whiteSpace: "pre", color: s.color ?? C.ink, fontWeight: s.bold ? 700 : 400 }}>
            {s.bar ? (
              <div style={{ position: "absolute", left: -fs * 0.55, top: lh * 0.12, width: 3, height: lh * 0.76, background: C.ink, opacity: s.bar }} />
            ) : null}
            {"  " + k.padEnd(10, " ") + " "}
            <span style={{ position: "relative", color: s.accent ? C.ox : undefined, fontWeight: s.accent ? 700 : undefined }}>
              {v}
              {s.masked ? (
                <span style={{ position: "absolute", left: -2, right: -2, top: lh * 0.18, height: lh * 0.64, background: C.ink, transformOrigin: "left", transform: `scaleX(${s.maskP ?? 1})` }} />
              ) : null}
            </span>
          </div>
        );
      })}
    </div>
  );
};

export const recordHeight = (fs = 28) => fs * 1.45 * 7 + fs * 0.55 * 2 + 4;
