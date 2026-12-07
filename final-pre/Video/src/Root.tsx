import React from "react";
import { AbsoluteFill, Audio, Composition, Sequence, staticFile } from "remotion";
import "./fonts";
import timing from "./data/timing.json";
import { BEATS, C, ChapterContext } from "./lib";
import { B1 } from "./beats/B1";
import { B2 } from "./beats/B2";
import { B3 } from "./beats/B3";
import { B4 } from "./beats/B4";
import { B5 } from "./beats/B5";
import { B6 } from "./beats/B6";
import { B7 } from "./beats/B7";
import { B8 } from "./beats/B8";

const COMP: Record<string, React.FC> = { B1, B2, B3, B4, B5, B6, B7, B8 };

export const Explainer: React.FC = () => (
  <AbsoluteFill style={{ background: C.bg }}>
    <Audio src={staticFile("audio/mix.wav")} />
    {BEATS.map((b) => {
      const Comp = COMP[b.id];
      return (
        <Sequence key={b.id} from={b.from} durationInFrames={b.frames} name={b.id}>
          <ChapterContext.Provider value={b.id}>
            <Comp />
          </ChapterContext.Provider>
        </Sequence>
      );
    })}
  </AbsoluteFill>
);

export const Root: React.FC = () => (
  <>
    <Composition id="Master" component={Explainer} durationInFrames={timing.total} fps={timing.fps} width={1920} height={1080} />
  </>
);
