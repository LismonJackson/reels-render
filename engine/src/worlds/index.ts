// Every location of your video is one world file in this folder. Add it here with its asset keys.
// The examples show the level of detail to aim for (references/set-dressing.md); their assets come from
// examples/<name>.picks.json via tools/fetch_assets.py.
import type { World, WAssets } from "../kit/worldsKit";
import { JUNGLE_MODELS, JUNGLE_TEX, makeJungle } from "./jungle";
import { GENERAL_MODELS, GENERAL_TEX, makeGeneral } from "./general";
import { NEON_MODELS, NEON_TEX, makeNeon } from "./neon";
import { HARBOR_MODELS, HARBOR_TEX, makeHarbor } from "./harbor";
import { ROME_MODELS, ROME_TEX, makeRome } from "./rome";
import { makeBench } from "./bench";
import { makeObjSheet } from "./objsheet";
import { REELS } from "../reel";
import { makeReelWorld } from "../reel/kit";

export type WorldSpec = {
  models: string[]; tex: string[]; make: (a: WAssets) => World; frames: number;
  aspect?: "16:9" | "9:16"; style?: "default" | "editorial" | "hero-only" | "cinematic";
  envMood?: "day" | "golden" | "dusk" | "night"; captions?: boolean; captionsOffsetS?: number;
  reel?: string; // a narrated reel from src/reel/ (rendered by the fast path: tools/reel_render.mjs)
};

// every reel in src/reel/index.ts becomes the world "reel-<id>" (9:16, length from its voice track)
const REEL_WORLDS: Record<string, WorldSpec> = Object.fromEntries(Object.keys(REELS).map((id) => [`reel-${id}`,
  { models: [], tex: [], make: () => makeReelWorld(REELS[id]), frames: 25, aspect: "9:16" as const, reel: id }]));

const STATIC_WORLDS = {
  objsheet: { models: [], tex: [], make: makeObjSheet, frames: 150, aspect: "9:16" as const },   // new objects of a story, one per second (reel/objects.ts)
  jungle: { models: JUNGLE_MODELS, tex: JUNGLE_TEX, make: makeJungle, frames: 200 },
  general: { models: GENERAL_MODELS, tex: GENERAL_TEX, make: makeGeneral, frames: 200 },
  neon: { models: NEON_MODELS, tex: NEON_TEX, make: makeNeon, frames: 200 },
  harbor: { models: HARBOR_MODELS, tex: HARBOR_TEX, make: makeHarbor, frames: 150 },
  // one entry per shot: the shot number goes into the world, the camera and the action change, the place stays
  "rome-s1": { models: ROME_MODELS, tex: ROME_TEX, make: (a: WAssets) => makeRome(a, 1), frames: 150 },
  bench: { models: [], tex: [], make: makeBench, frames: 200, aspect: "9:16" },
  benchc: { models: [], tex: [], make: makeBench, frames: 200, aspect: "9:16", style: "cinematic", envMood: "night" },
} satisfies Record<string, WorldSpec>;

export const WORLDS: Record<string, WorldSpec> = { ...STATIC_WORLDS, ...REEL_WORLDS };
export type WorldId = string;
