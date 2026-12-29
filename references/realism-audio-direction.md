# v6.0.0 Visual Realism, 7 Graphics Pillars & Expressive Voiceover Bible

Distilled frame-by-frame and spectrally from all 6 benchmark viral 9:16 2D-cast-in-3D-world shorts (`Why He Painted Wi-Fi on His House.mp4`, `Why Do Trains Idle All Night in Winter_.mp4`, `How One Cart Stopped an Entire Army.mp4`, `The Strangest Tree of World War I.mp4`, `Real Style.mp4`, and `The Window That Breaks Japan's Gambling Law.mp4`).

---

## 0. The 7 Core v6.0 3D Realism Pillars (`engine/src/kit/`)

1. **Planar Reflection (`kit/planarReflection.ts` — `makePlanarReflector`):**
   - **3 Reference Modes:** `"puddle-street"` (discrete FBM puddles `roughness: 0.04` vs damp stone/asphalt margins `0.52` + concentric raindrop ripples), `"water-table"` (horizontal water plane poking through displaced terrain craters/trenches with `terrainHeightAt` shoreline alpha fade), and `"polished-floor"` (dark lineup/arcade floors capped at `maxReflect: 0.28` with roughness-driven vertical blur).
   - **Multi-Reflector Safe:** Uses non-MSAA HalfFloat mipmapped targets (`Lod 0..5.4` roughness blur), Schlick Fresnel (`F0 = 0.045`), `NOINK` 2D-character reflection, and a global recursion lock so 2–4 planar reflectors can run simultaneously in one shot.
2. **Displacement (`kit/displacement.ts` — `makeDisplacedTerrain`, `makeDisplacedTreeTrunk`):**
   - Never use flat ground planes outdoors. Use `makeDisplacedTerrain({ craters, channels, flattenBox, waterY })` and snap props/trees/instances via `terrain.heightAt(x, z)`. Use `makeDisplacedTreeTrunk()` for polar bark furrows and root-buttress flares.
3. **Procedural Textures (`kit/proceduralTextures.ts` — `makeProceduralPBR`):**
   - Never leave bare hex-colored architectural or natural surfaces. Generate synchronized `{ map, normalMap, roughnessMap, heightMap }` sets (`paverConcrete`, `wetAsphalt`, `mudStrata`, `gnarledBark`, `weatheredPlanks`, `armoredSteel`, `stuccoBrick`, `diamondPlate`).
4. **Alpha-Cut Foliage (`kit/foliage.ts` — `makeAlphaFoliageCanopy`):**
   - Build trees and shrubs with curved SDF botanical cutout cards (`alphaTest: 0.46`) using **78% outward spherical-transfer bent normals** and matching `customDepthMaterial` so canopies shade like 3D volumes and cast scalloped leaf-dappled shadows.
5. **Instancing (`kit/instancing.ts` — `scatterInstances`, `archRepeat`, `makeCatenaryStringLights`):**
   - Populate lived-in backgrounds (1,000–5,000 stones, trusses, fences, sandbags, books, marquee/string-light bulbs) in `<5` draw calls with per-instance scale/tilt/hue jitter.
6. **Soft Shadows (`kit/softShadows.ts` — `setPCSSSoftShadows`, `fitShadowFrustum`):**
   - Auto-enabled in `style: "cinematic"`: 12-tap Vogel blocker search + 16-tap variable-penumbra PCF keeps foot/root contacts razor-pinned while tall trees, towers, and roofs cast buttery-soft sky-tinted penumbras. Always call `fitShadowFrustum()` in `update()`.
7. **Subsurface Scattering (`kit/subsurface.ts` — `applySubsurfaceScattering`):**
   - Apply view-dependent back-lit translucency + wrap-diffuse to golden-hour tree canopies (`tint: "#b8ff54"`), red paper *chōchin* lanterns (`tint: "#ff8c38"`), lampshades, snowdrifts, and split wood seams.

---

## 1. Visual Realism Rules (`style: "cinematic"`)

1. **Zero 3D-World Outlines (The Pixar-Miniature Contrast):**
   - Set `style: "cinematic"` + `envMood: "day" | "golden" | "dusk" | "night"` in `worlds/index.ts`.
   - `WorldScene.tsx` disables `InkPass` on the 3D set completely while preserving bold `#1a171b` hand-drawn ink outlines exclusively on 2D characters. Never cel-shade the 3D set when aiming for cinematic realism.
2. **Time-of-Day Sky PMREM IBL + Filmic Split-Tone Grading:**
   - `style: "cinematic"` automatically replaces white-box `RoomEnvironment` with `makeSkyEnv(gl, envMood)` (`environmentIntensity: 0.62`) and mounts `GradeEffect(gradeForMood(envMood), 0.72)` for lifted cool-blue shadow toes and warm sunlit/tungsten highlight roll-off.
3. **Real PBR Roughness Contrast & World-Space Weathering (`kit/realism.ts`):**
   - Call `applyRealismShader(group, { groundY, groundAOHeight: 0.30, groundAOStrength: 0.22, snowAmount, roughBreakup: 0.12 })` on 3D buildings, walls, ground slabs, and hero props so every base has grounded dirt/AO contact darkening and non-plastic micro-roughness breakup.
   - Contrast dead-matte surfaces (`roughness: 0.85–0.94` stucco, concrete, cardboard, bark) against crisp semi-gloss/metallic heroes (`roughness: 0.20–0.34`, `metalness: 0.80–0.92` brass/steel/copper, `clearcoat: 0.6–1.0` wet paint/ice/water).
   - Never leave flat green lawns or bare sphere bushes: use dense `InstancedGrass` overlapping walkway seams + `makeFoliageHedge()` multi-cluster bushes + `makeSnowCap()` pillowy cushions with cool cyan-blue underside scatter.
4. **2D-Character-in-3D-World Grounding:**
   - `HeroCard` casts real alpha-tested directional shadows (`castShadow = true` + `customDepthMaterial`), receives real scene fog, and samples up to 2 nearby warm/cyan practical `PointLight`s via `RIM.uPL0Pos / uPL0Col / uPL0Rad` and `RIM.uPL1Pos / uPL1Col / uPL1Rad`.
   - Pair `makeVolumetricLamp()` practical warm tungsten pools (`#ff9d3b`) against cool cobalt dusk/night ambient fills (`uCharShade: 0.48` dusk / `0.36` night / `0.72` day) so characters never look pasted-on or artificially glowing.
5. **Optics & Framing:**
   - Use tighter portrait optics (`fov: 34°–42°` on close/medium shots, `46°–52°` on wide establishing) with creamy `LensBlur` bokeh (`cInf: 10–18` close/med, `4–6` wide) and out-of-focus foreground framing props.

---

## 2. Hyper-Realistic Expressive Voiceover Direction (`tools/expressive_tts.py`, `tools/dialogue.py`)

1. **Local Kokoro-82M Studio Neural Voices + Acting Markup (`--engine auto | kokoro | edge`):**
   - Default `auto` uses **Kokoro-82M** 256-D blended studio voices (`storyteller`, `dramatic`, `young_cocky`, `pompous_rival`, `old_mentor`, `deadpan_hero`, `female_lead`) with direct IPA stress (`ˈ`) + vowel-length (`ː`) injection.
   - Author expressive scripts in `dialogue.json` using inline acting markup (automatically stripped for `check_script.py` and captions!):
     - `*WORD*` (or `ALL-CAPS`): **Intrigue/Scale Spike** — `55 ms` pre-stress glottal hold + `1.16×` WSOLA vowel stretch + `+1.8 st` F0 pitch lift + `+3 dB` presence/tube-warmth swell.
     - `^WORD^`: **Dread/Authority Drop** — `55 ms` pre-stress hold + `1.16×` stretch + `-1.9 st` chest-resonance pitch drop (ideal for twist finals like `^NEVER^`, `^STEEL^`, `^SHOT^`, `^NOBODY^`).
     - `[beat:220]` / `...` / `—`: Intentional `170–240 ms` suspense silence pockets before reveals.
     - Discourse openers (`"You see,"`, `"Apparently,"`, `"So,"`, `"On paper,"`): Automatically drop `-2.6 dB` into an intimate close-mic lean-in followed by a `145 ms` comma-hang.
2. **Spatial & Vocal Separation (Booth Narrator vs In-World Actors):**
   - **Narrator (`role: "narrator"`):** 100% dry, dead-center mono, close-mic warm presence (`VOCAL_EQ_CHAIN`: `HPF 75 Hz`, `+2.4 dB @ 145 Hz`, `-2.2 dB @ 330 Hz`, `+2.4 dB @ 3 kHz`, `-2.5 dB @ 6.8 kHz`, `3.5:1` compression, `-2.0 dB` limiter).
   - **Actors (`role: "actor"`):** Contrasting archetypes (`young_cocky`, `pompous_rival`, `deadpan_hero`, `old_mentor`, `female_lead`) routed through `ACTOR_EQ_CHAIN` (`HPF 145 Hz`, `-2.2 dB` air rolloff `@ 5.5 kHz`, subtle outdoor early reflection `aecho=0.85:0.88:22|47:0.08|0.04`) so characters physically inhabit the 3D set rather than the narrator's booth.

---

## 3. Sound Design, Ambience & Music Direction (`tools/assemble.py`)

1. **Zero Dead Air — Continuous Scene-Aware Ambience Bus:**
   - Always include an environmental `ambience` bed (`gain_db: -22` to `-26`: outdoor breeze, distant birds, engine idle, or night crickets). `assemble.py` band-limits (`160 Hz – 6.8 kHz`) and gently ducks it (`2.4:1`) so it breathes up `+4 dB` naturally during pauses.
2. **85% Grounded Physical Foley + 15% Editorial Motion (0.7–1.0 cues/sec):**
   - Open with a **Frame-0 physical foley hook** (`t: 0.0–0.15 s`). Favor tactile material sounds (metal latch, footsteps, water splash, wood thud, valve snap) over cartoony boings. Use `"pan": -0.6..0.6` for off-center motion and `"carve_vocal": true` (`-2.5 dB @ 2.5 kHz`) on broadband wind/steam/water cues.
3. **Always-Ducked Mid-Scooped Music + Punchline Dropouts:**
   - Pick mood-matched CC0 music via `ag-music` MCP (`"music": {"mood": "..."}`). `assemble.py` automatically scoops **`-3.5 dB @ 2.3 kHz`** for vocal clarity, runs reference-matched asymmetric sidechain ducking (**`20 ms` attack / `280 ms` release, `6:1` ratio**), and supports `mute_windows` (`0.35–0.65 s` near-silence drops) right before twists and final punchlines.
4. **Broadcast Master Target:** `-14.5 LUFS` integrated, **`-1.8 dBTP`** true-peak ceiling, tight **`LRA ~ 2.2–3.0 LU`** with gentle master glue (`2:1` compressor).
