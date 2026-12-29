import React from "react";
import { Composition, getInputProps } from "remotion";
import { WorldScene } from "./WorldScene";
import { ExpressionsSheet } from "./ExpressionsSheet";
import { WORLDS, WorldId, WorldSpec } from "./worlds";

// <id>               the full shot (1920x1080 for 16:9, 1080x1920 for 9:16 Reels), 25 fps
// <id>-stills        one frame per time in inputProps.times (default 0.5, half, end)
// expressions-sheet  5x4 visual catalogue of all 20 hero facial expressions (2000x1600)
// reels (spec.reel) are rendered by the fast path (tools/reel_render.mjs): they need their voice cues loaded first
const ids = (Object.keys(WORLDS) as WorldId[]).filter((id) => !WORLDS[id].reel);
const times = (getInputProps() as { times?: number[] }).times;

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="expressions-sheet" component={ExpressionsSheet} durationInFrames={1} fps={25} width={2000} height={1600} />
    {ids.map((id) => {
      const spec: WorldSpec = WORLDS[id];
      const isVertical = spec.aspect === "9:16";
      const width = isVertical ? 1080 : 1920;
      const height = isVertical ? 1920 : 1080;
      return (
        <React.Fragment key={id}>
          <Composition id={id} component={() => <WorldScene id={id} />} durationInFrames={spec.frames} fps={25} width={width} height={height} />
          <Composition
            id={`${id}-stills`}
            component={() => <WorldScene id={id} sampleTimes={times ?? [0.5, spec.frames / 50, spec.frames / 25 - 0.2]} />}
            durationInFrames={(times ?? [0, 0, 0]).length} fps={25} width={width} height={height}
          />
        </React.Fragment>
      );
    })}
  </>
);
