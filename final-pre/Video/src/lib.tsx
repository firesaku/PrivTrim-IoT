import React from "react";
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import timing from "./data/timing.json";
import N from "./data/numbers.json";
import { SANS_CSS as SANS, MONO_CSS as MONO } from "./fonts";

export { N, SANS, MONO };
export const C = {
  bg: "#FAFAF7",
  ink: "#141414",
  grey: "#6B6B6B",
  faint: "#BDBDBD",
  rule: "#E6E6E3",
  ox: "#7B1E1E",
};
export const W = 1920, H = 1080, M = 96;
export const EASE = Easing.inOut(Easing.cubic);
export const STROKE = 2.5;

// ---- timing ----
type Word = { text: string; start: number; end: number };
type Sent = { i: number; text: string; start: number; speechStart: number; end: number; words: Word[] };
export type BeatT = { id: string; from: number; frames: number; sentences: Sent[] };
export const BEATS = timing.beats as BeatT[];
export const beat = (id: string) => BEATS.find((b) => b.id === id)!;

/** Sync helpers for one beat: s(i) = frame sentence i starts speaking; w(i, word, k) = frame the k-th match of `word` starts. */
export const sync = (id: string) => {
  const b = beat(id);
  const s = (i: number) => b.sentences[i].speechStart;
  const e = (i: number) => b.sentences[i].end;
  const w = (i: number, word: string, k = 0) => {
    const hits = b.sentences[i].words.filter((x) => x.text.toLowerCase().replace(/[^a-z0-9-]/g, "") === word.toLowerCase());
    if (!hits[k]) throw new Error(`word "${word}" #${k} not found in ${id} sentence ${i}`);
    return hits[k].start;
  };
  return { s, e, w, frames: b.frames };
};

/** 0→1 over d frames from `at`, eased in-out. */
export const prog = (f: number, at: number, d = 12) =>
  interpolate(f, [at, at + d], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE });
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

// ---- text with SVG arrows (the loaded font subsets have no U+2192) ----
export const ArrowGlyph: React.FC<{ color?: string }> = ({ color = "currentColor" }) => (
  <svg viewBox="0 0 24 12" style={{ width: "0.95em", height: "0.5em", margin: "0 0.22em", verticalAlign: "0.12em" }}>
    <path d="M1 6 H21 M16 1.5 L21.5 6 L16 10.5" fill="none" stroke={color} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
export const Txt: React.FC<{ children: string }> = ({ children }) => {
  const parts = children.split("→");
  return (
    <>
      {parts.map((p, i) => (
        <React.Fragment key={i}>
          {p}
          {i < parts.length - 1 && <ArrowGlyph />}
        </React.Fragment>
      ))}
    </>
  );
};

/** spring 0→1 starting at `at` (gentle, slight overshoot) */
export const useSpring = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (at: number, damping = 14, mass = 0.6) => spring({ frame: f - at, fps, config: { damping, mass, stiffness: 120 } });
};

// ---- page furniture ----
export const ChapterContext = React.createContext<string>("B1");

/** chapter progress: one segment per beat, the current one fills over the beat */
const Chapters: React.FC = () => {
  const id = React.useContext(ChapterContext);
  const f = useCurrentFrame();
  const idx = BEATS.findIndex((b) => b.id === id);
  const SEG = 34, GAP = 8;
  const x0 = W - M - BEATS.length * (SEG + GAP) + GAP;
  const fill = interpolate(f, [0, BEATS[idx].frames - 60], [0, 1], { extrapolateRight: "clamp" });
  return (
    <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }}>
      {BEATS.map((b, k) => (
        <g key={b.id}>
          <rect x={x0 + k * (SEG + GAP)} y={M + 14} width={SEG} height={4} fill={k < idx ? C.grey : C.rule} />
          {k === idx ? <rect x={x0 + k * (SEG + GAP)} y={M + 14} width={SEG * fill} height={4} fill={C.ink} /> : null}
        </g>
      ))}
    </svg>
  );
};

/** ambient clock: frames since beat start, frozen 62 frames before the beat ends so every final state holds still */
export const useAmbient = () => {
  const id = React.useContext(ChapterContext);
  const f = useCurrentFrame();
  const b = BEATS.find((x) => x.id === id)!;
  // B8 ends on a 165-frame end card that must sit still for ≥ 4 s once its lines have settled (~40 frames)
  const freeze = id === "B8" ? b.frames - 165 + 40 : b.frames - 62;
  return Math.min(f, freeze);
};

/** faint dot grid inside the safe area, drifting slowly (stops before the hold) */
const BgGrid: React.FC = () => {
  const t = useAmbient();
  const GAP = 48;
  const ox = (t * 0.22) % GAP, oy = (t * 0.14) % GAP;
  const dots: React.ReactNode[] = [];
  for (let y = M + oy; y <= H - M; y += GAP)
    for (let x = M + ox; x <= W - M; x += GAP) {
      // fade toward the edges of the safe area so the drift never shows a hard edge
      const e = Math.min(x - M, W - M - x, y - M, H - M - y);
      const o = Math.max(0, Math.min(1, e / 60));
      if (o > 0) dots.push(<circle key={`${x}-${y}`} cx={x} cy={y} r={1.7} fill={C.rule} opacity={o} />);
    }
  return <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }}>{dots}</svg>;
};

/** scale bump when something is named (1 → 1.12 → 1 over 16 frames) */
export const pulse = (f: number, at: number, amt = 0.12) => {
  const x = (f - at) / 16;
  return x <= 0 || x >= 1 ? 1 : 1 + amt * Math.sin(Math.PI * x);
};

/** cubic Bézier through 4 points; returns point at t */
export type Pt = [number, number];
export const bez = (p: Pt[], t: number): Pt => {
  const u = 1 - t;
  const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
  return [a * p[0][0] + b * p[1][0] + c * p[2][0] + d * p[3][0], a * p[0][1] + b * p[1][1] + c * p[2][1] + d * p[3][1]];
};
/** a connector that draws itself, then carries a small dot from start to end on a loop (data flowing along it) */
export const FlowCurve: React.FC<{ pts: Pt[]; p: number; color?: string; period?: number; fadeEnd?: boolean }> = ({ pts, p, color = C.ink, period = 54, fadeEnd = false }) => {
  const t = useAmbient();
  const d = `M ${pts[0][0]} ${pts[0][1]} C ${pts[1][0]} ${pts[1][1]}, ${pts[2][0]} ${pts[2][1]}, ${pts[3][0]} ${pts[3][1]}`;
  const k = ((t % period) + period) % period / period;
  const [x, y] = bez(pts, EASE(k));
  const show = p >= 1;
  const o = fadeEnd ? Math.min(1, (1 - k) * 4) : Math.min(1, k * 6, (1 - k) * 6);
  return (
    <g>
      <path d={d} pathLength={1} fill="none" stroke={color} strokeWidth={STROKE} strokeLinecap="round" strokeDasharray="1 1" strokeDashoffset={1 - p} opacity={p > 0 ? 1 : 0} />
      {show ? <circle cx={x} cy={y} r={7} fill={color} opacity={o} /> : null}
    </g>
  );
};

export const BeatFrame: React.FC<{ children: React.ReactNode; chapters?: boolean }> = ({ children, chapters = true }) => {
  const f = useCurrentFrame();
  // wipe-in: content is revealed left → right behind a thin ink edge, and settles upward
  const p = interpolate(f, [0, 14], [0, 1], { extrapolateRight: "clamp", easing: EASE });
  const edge = p * (W + 40);
  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily: SANS, color: C.ink, fontVariantNumeric: "tabular-nums" }}>
      <AbsoluteFill style={{ clipPath: p < 1 ? `inset(0 ${W - edge}px 0 0)` : undefined, transform: `translateY(${(1 - p) * 24}px)` }}>
        <BgGrid />
        {children}
        {chapters ? <Chapters /> : null}
      </AbsoluteFill>
      {p < 1 ? <div style={{ position: "absolute", top: 0, bottom: 0, left: edge - 3, width: 3, background: C.ink }} /> : null}
    </AbsoluteFill>
  );
};

export const Title: React.FC<{ children: string }> = ({ children }) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [6, 22], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE });
  const u = interpolate(f, [16, 34], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE });
  return (
    <>
      <div style={{ position: "absolute", left: M, top: M - 8, fontSize: 60, fontWeight: 600, lineHeight: 1.1, letterSpacing: -0.5, opacity: p, transform: `translateX(${(1 - p) * -28}px)` }}>{children}</div>
      <div style={{ position: "absolute", left: M, top: M + 64, height: 4, width: 72 * u, background: C.ink }} />
    </>
  );
};

export const Source: React.FC<{ children: string; opacity?: number }> = ({ children, opacity = 1 }) => (
  <div style={{ position: "absolute", left: M, right: M, bottom: M, fontSize: 24, color: C.grey, lineHeight: 1.25, opacity }}>{children}</div>
);

/** Absolutely positioned box. */
export const At: React.FC<{ x: number; y: number; w?: number; h?: number; o?: number; style?: React.CSSProperties; children?: React.ReactNode }> = ({ x, y, w, h, o = 1, style, children }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: h, opacity: o, transform: o < 1 ? `translateY(${(1 - o) * 18}px)` : undefined, ...style }}>{children}</div>
);

export const Acct: React.FC<{ children: string; bold?: boolean }> = ({ children, bold = true }) => (
  <span style={{ color: C.ox, fontWeight: bold ? 700 : 400, fontFamily: MONO }}>{children}</span>
);

// ---- icons: flat outline, 2.5 px stroke ----
export const LockIcon: React.FC<{ size: number; color?: string; p?: number }> = ({ size, color = C.ox, p = 1 }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" style={{ opacity: p, overflow: "visible" }}>
    <rect x={8} y={18} width={24} height={17} rx={2.5} fill="none" stroke={color} strokeWidth={STROKE} />
    <path d={`M13 18 V12 a7 7 0 0 1 14 0 V18`} fill="none" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
  </svg>
);
export const KeyIcon: React.FC<{ size: number; color?: string }> = ({ size, color = C.ink }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" style={{ overflow: "visible" }}>
    <circle cx={14} cy={24} r={8} fill="none" stroke={color} strokeWidth={STROKE} />
    <path d="M22 24 H42 M36 24 V31 M41 24 V29" fill="none" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
  </svg>
);

/** Path that draws itself (p 0→1). */
export const DrawPath: React.FC<{ d: string; p: number; color?: string; width?: number; dash?: string; len?: number; head?: boolean }> = ({ d, p, color = C.ink, width = STROKE, len = 2000 }) => (
  <path d={d} pathLength={1} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 1" strokeDashoffset={1 - p} opacity={p > 0 ? 1 : 0} />
);
