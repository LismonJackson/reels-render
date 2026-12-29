# Classic pipeline: 16:9 / 9:16 worlds with downloaded CC0 assets (Remotion)

> This is the skill's original v6 workflow, written for Google Antigravity on Windows PowerShell. It is kept for
> worlds that are dressed with downloaded Poly Haven / poly.pizza models and rendered through Remotion. It needs
> network access to polyhaven.com, poly.pizza and (for music) Openverse, and it is slow without a GPU.
> In Claude's cloud workspace those hosts are usually blocked: use the reel pipeline in `SKILL.md` instead.
> Commands below are PowerShell; on Linux drop the `$env:` lines and use `python3 -X utf8`.

# ag-cartoon-world-studio (`v6.0.0`): 2D Cast in a Cinematic 3D World (16:9 & 9:16 Reels)

A dual-format (`1920x1080` horizontal 16:9 AND `1080x1920` vertical 9:16 Reel, `25 fps`) cartoon production studio built on **Three.js + Remotion + cannon-es + Kokoro-82M + bundled CC0 `ag_music_mcp.py`**. Flat hand-drawn 2D characters (thick ink outlines, bean head with hat-brim cast shadow, real directional cast shadows, practical point-light cheek glow, **20 hard-snappable facial expressions with emotion-consistent talking mouths**, and per-speaker lip-sync) perform inside a 6-layer photorealistic/stylized PBR 3D miniature world powered by **v6.0's 7 Core Graphics Pillars** and **Hyper-Realistic Expressive Dramatic Voiceovers**.

### v6.0.0 Core Studio Capabilities
1. **Hyper-Realistic Expressive Dramatic Voiceover Engine (`tools/expressive_tts.py`, `tools/dialogue.py`):**
   - **Local Kokoro-82M Blended Studio Neural Voices (`--engine auto | kokoro | edge`):** Blends 256-D neural style vectors (`storyteller`, `dramatic`, `young_cocky`, `pompous_rival`, `old_mentor`, `deadpan_hero`, `female_lead`) and injects **IPA primary stress (`ˈ`) + vowel lengthening (`ː`)** directly into stressed phonemes before neural synthesis, with clause-directed multi-prosody Edge-TTS fallback.
   - **5 Reference Prosodic Emphasis Mechanics:** Supports inline `*SPIKE*` (intrigue/scale `+1.8 st` pitch lift), `^DROP^` (dread/authority `-1.9 st` chest drop), and `[beat:220]` / `...` / `—` suspense pockets — automatically applying **55 ms pre-stress glottal holds**, **1.16× WSOLA vowel elongation**, **`+3 dB` presence/tube-warmth swells**, and **`-2.6 dB` conspiratorial lean-ins** on discourse pivots (`"You see,"`, `"Apparently,"`, `"So,"`), routed through dry booth `VOCAL_EQ_CHAIN` vs spatialized outdoor `ACTOR_EQ_CHAIN`.
2. **The 7 Photorealistic 3D Miniature & Planar Reflection Pillars (`engine/src/kit/`):**
   - **Planar Reflection (`kit/planarReflection.ts` + fixed `WetGround`/`makeWater`):** `makePlanarReflector()` supporting `"puddle-street"`, `"water-table"` (standing crater/mud puddles with shoreline depth fade), and `"polished-floor"` — non-MSAA HalfFloat mipmapped roughness blur (`Lod 0..5.4`), dielectric water-film Schlick Fresnel (`F0 = 0.045`), concentric raindrop ripples, full `NOINK` 2D-character reflection, and a global recursion lock allowing **multiple simultaneous planar reflectors** in one scene.
   - **Displacement (`kit/displacement.ts`):** `makeDisplacedTerrain()` (multi-octave FBM hills, crater basins, carved trenches/channels, height-driven wet clay sheen, and exact `heightAt(x, z)` / `normalAt(x, z)` queries) + `makeDisplacedTreeTrunk()` (polar bark furrows & root-buttress flares).
   - **Procedural Textures (`kit/proceduralTextures.ts`):** `makeProceduralPBR()` zero-download tileable `{ map, normalMap, roughnessMap, heightMap }` sets (`paverConcrete`, `wetAsphalt`, `mudStrata`, `gnarledBark`, `weatheredPlanks`, `armoredSteel`, `stuccoBrick`, `diamondPlate`) with analytic Sobel normal generation.
   - **Alpha-Cut Foliage (`kit/foliage.ts`):** `makeAlphaFoliageTex()` & `makeAlphaFoliageCanopy()` — curved botanical alpha-cut leaf-cluster/pine/grass cards (`alphaTest: 0.46`) with **outward spherical-transfer bent normals**, scalloped cutout shadow `MeshDepthMaterial`, and GPU wind sway.
   - **Instancing (`kit/instancing.ts`):** `scatterInstances()`, `archRepeat()`, and `makeCatenaryStringLights()` rendering thousands of terrain-snapped props, trusses, fences, stones, and string-light bulbs in `<5` draw calls.
   - **Soft Shadows (`kit/softShadows.ts`):** Contact-Hardening **PCSS** (`setPCSSSoftShadows(true)` auto-enabled in `"cinematic"` mode: 12-tap IGN-rotated Vogel blocker search + 16-tap variable-penumbra PCF) + texel-snapped `fitShadowFrustum()`.
   - **Subsurface Scattering (`kit/subsurface.ts`):** `applySubsurfaceScattering()` implementing Frostbite view-dependent back-lit translucency + wrap-diffuse for golden-hour glowing foliage canopies, paper *chōchin* lanterns, snow cushions, and thin wood/cloth rims.
3. **Cinematic 3D Realism, Camera, Bullet-Time Physics & Always-Ducked `ag-music` Mastering:** Zero 3D-world ink `style: "cinematic"`, time-of-day sky PMREM IBL (`makeSkyEnv`), world-space dirt-AO/snow shader (`applyRealismShader`), continuous fast-camera panning + GPU motion blur, 20 emotion-consistent expressions, 120 Hz `cannon-es` physics + `bulletTime()`, continuous stereo `ambience`, mid-scooped (`-3.5 dB @ 2.3 kHz`) always-ducked CC0 BGM via `ag-music` MCP, and **`-14.5 LUFS` / `-1.8 dBTP`** broadcast mastering.

---

## Non-Negotiable Production & Anti-Slop Laws

1. **Six Dressed Layers or It Fails:** Every shot must exhibit all 6 layers from `references/set-dressing.md` (L1 sky & far silhouettes, L2 big structures, L3 midground clusters of 3–7 varied props, L4 detailed hero zone, L5 out-of-focus foreground framing element cut by the frame edge, L6 PBR ground + scatter) plus atmosphere (particles, fog cards, beams) and practical point lights matching visible light sources. An empty floor with three boxes is an automatic fail.
2. **Strictly CC0 Assets & Honest Real-World Scale:** Only CC0 assets (`Poly Haven` first for hero/midground scans; `poly.pizza` CC0-only, never CC-BY). Always place via `placeReal(a, key, k)` or `place(a, key, height_m)` scaled against the `1.85 m` hero (never native random scale). Keep `credits.json` updated.
3. **Pure Deterministic Functions of `t`:** Every camera path, hero pose, mouth viseme, particle, and flickering lamp must be a pure function of `t = frame / 25` using `hash(i, seed)` — never `Math.random()` or wall clocks.
4. **Hero Face Protection & Clean Signage:** Keep a `1 m` circle around the hero's face clear of foreground props, foliage, rain, and sparks. Never generate text/logos on 3D signs — draw bold shapes and icons on canvas (`glyphTex`).
5. **Zero LLM Script Slop & Clean Spoken Narration:** Enforce `tools/check_script.py` before recording/TTS: pure spoken words only, numbers written as words, zero stage directions (`[pause]`), zero emojis, zero banned LLM clichés (`delve`, `tapestry`, `paradigm shift`, etc.).
6. **Real CC0 SFX, Always-Ducked CC0 BGM (`mcp/ag_music_mcp.py`) & Measured `-15 LUFS` Master:** Never synthesize cartoon sound effects from scratch in code. Place sparse, event-locked CC0 effects (via `tools/studio.py sfx-search`, or CC0 downloads / optional SFX MCPs), pick a mood-matched CC0 background track via `python -X utf8 mcp/ag_music_mcp.py --cli pick --mood <mood> --out ./music` (or `"music": {"mood": "..."}` in `edit.json`), and assemble with `tools/assemble.py` (`-15 LUFS`, `<= -1 dBTP`, **always sidechain-ducked** under voiceovers).

---

## Token, Context & Workspace Hygiene Rules

1. **Never Build Inside the Skill Directory:** Always initialize a clean project working copy with `python -X utf8 "<SKILL_DIR>/tools/studio.py" init-workspace ./cartoon-world` (where `<SKILL_DIR>` is the directory containing this `SKILL.md`) so `node_modules/`, `public/assets/`, `hunt/`, and `out/` stay in the user's project folder.
2. **Progressive Disclosure:** Read ONLY the `references/*.md` file needed for the current step:
   - Before Step 3 (World Bible & Hunting): read [references/set-dressing.md](./references/set-dressing.md).
   - Before Step 5 (Building the World & Outfits): read [references/kit-api.md](./references/kit-api.md) and [references/style.md](./references/style.md).
3. **Measure Before Looking & Independent Visual Critic:** Always run `tools/check_frames.py` BEFORE visually inspecting frames. Compare against `benchmark/` via `tools/sbs_sheet.py` (capped to token-friendly width). Never self-grade test stills casually — launch a fresh subagent/reviewer if available (or perform a strict line-by-line audit) to check the side-by-side sheet + `check_frames.py` output against the `references/set-dressing.md` §7 checklist and return ONE consolidated fix list (max 2 fix rounds per shot block).
4. **PowerShell-Safe Commands & Fast Iteration:** Always render stills through `tools/studio.py stills` (writes a temp JSON props file so PowerShell never mangles `--props`). Use `--fast` (`dpr: 1`) during rapid camera/placement iteration, then full quality (`dpr: 2`) for benchmark comparison and final renders. Delete dropped assets from `engine/public/assets/` before full renders (Remotion copies `public/` every render).
5. **Every User Note Becomes a Rule:** Log every user preference or revision into `work/<location>/RULES.md` so future shots in the video stay consistent.

---

## The Four User Stops (Pause for Approval Here)

Ask the user directly (or via your interactive question tool if available) for structured choices and show concrete artifacts at each stop:
1. **Stop 1 — Script & Voice:** Present the `check_script.py`-passing narration script. Ask whether the user will supply their own recorded WAV/MP3 (plus optional `words.json`) or wants local `edge-tts` narration generated via `tools/studio.py voice`.
2. **Stop 2 — Asset Hunt Sheets & Picks:** Show the contact sheets (`hunt/<location>/sheet_N.jpg`) with your selected candidate numbers & real heights (`picks.json`) before downloading and building.
3. **Stop 3 — Test Stills vs Benchmark:** Show the side-by-side review sheet (`sbs_sheet.py`) + `check_frames.py` metrics ONLY after all 9 items of `set-dressing.md` §7 pass. Do not start full MP4 renders until the user says "ok".
4. **Stop 4 — Final Verified MP4:** Deliver the assembled `1920x1080`, `25 fps` H.264 MP4 with its measured duration, EBU R128 loudness (`I` LUFS / `TP` dBTP), and CC0 `credits.json` summary.

---

## Studio Index (`<SKILL_DIR>`)

| Path | Purpose |
|---|---|
| [references/set-dressing.md](./references/set-dressing.md) | **Most important:** 5-line world bible, 6-layer shopping list, CC0 hunting rules, clustering, 9-point pre-render gate |
| [references/style.md](./references/style.md) | Post-processing stack, tested lighting/fog/sky presets, hero rules, camera numbers |
| [references/kit-api.md](./references/kit-api.md) | `placeReal`, `placeSub`, `buildFacade`, `shapes.ts`, `makeStormSky`, `WetGround`, `makeWater`, `Particles`, `HeroRig`, new outfits, `camtools.ts` |
| [references/expressions.md](./references/expressions.md) | **v2.0 20-Expression Sheet** (`expressions_sheet.jpg`) + hard-snap acting guide |
| [references/realism-audio-direction.md](./references/realism-audio-direction.md) | **v6.0 Cinematic Realism, 7 Graphics Pillars & Expressive Voiceover Bible** (distilled from 6 reference shorts) |
| `tools/expressive_tts.py` | **v6.0 Hyper-Realistic Expressive Voiceover Engine:** Kokoro-82M voice blends + IPA stress + WSOLA/F0 emphasis DSP |
| `engine/src/kit/planarReflection.ts` | **v6.0 Multi-Surface Planar Reflector:** Roughness-mipmapped, Schlick-Fresnel `puddle-street`, `water-table`, `polished-floor` |
| `engine/src/kit/displacement.ts` | **v6.0 Vertex Displacement Kit:** `makeDisplacedTerrain` (craters, trenches, `heightAt`) & `makeDisplacedTreeTrunk` |
| `engine/src/kit/proceduralTextures.ts` | **v6.0 Zero-Download Procedural PBR Suite:** 8 tileable `{ map, normalMap, roughnessMap, heightMap }` generators |
| `engine/src/kit/foliage.ts` | **v6.0 Alpha-Cut Botanical Foliage:** Spherical-normal leaf-cluster canopies, scalloped shadow depth & GPU wind sway |
| `engine/src/kit/instancing.ts` | **v6.0 High-Density GPU Instancing:** `scatterInstances`, `archRepeat`, `makeCatenaryStringLights` |
| `engine/src/kit/softShadows.ts` | **v6.0 Contact-Hardening PCSS Soft Shadows** (`setPCSSSoftShadows`) & texel-snapped `fitShadowFrustum` |
| `engine/src/kit/subsurface.ts` | **v6.0 Physical Subsurface Scattering (SSS):** Back-lit forward translucency + wrap-diffuse for leaves, lanterns, snow |
| `engine/src/kit/realism.ts` | **v5.0 Photorealism Kit:** `makeSkyEnv`, `applyRealismShader`, `makeVolumetricLamp`, `makeFoliageHedge`, `makeSnowCap` |
| `mcp/ag_music_mcp.py` | **v4.0 `ag-music` CC0 Background Music MCP:** Zero-key Openverse CC0 audio search, mood picker (`music_pick_by_mood`), download & attribution |
| `tools/dialogue.py` | **v4.0 Multi-Character Edge TTS:** `MultilingualNeural` archetypes (`+0Hz`) + broadcast vocal EQ → `-18 LUFS` `voice.wav`, `words.json`, per-speaker `visemes.json` |
| `engine/src/kit/vfx.ts` | **v4.0 Studio VFX & Nature Kit:** `ImpactDustBurst`, `SmokeWisp`, `InstancedGrass`, `makeDiegeticSign`, `BranchingSparkFuse`, `ZigzagTrailSystem`, `ToonExplosionCloud`, `evalMood` |
| `engine/src/kit/physics3d.ts` | **v3.0 Bullet-Time Physics (`cannon-es`):** 120 Hz pre-baked rigid bodies, hinges, impulses, `bulletTime()`, impact logs |
| `engine/src/kit/camblur.ts` | **v2.0 GPU Camera Motion Blur:** zero-overhead directional blur for whip-pans, flying swoops & dives |
| `tools/studio.py` | **Unified Studio CLI:** `doctor`, `init-workspace`, `init-world`, `stills`, `render` (`--dpr 1|2`), `voice`, `sfx-search` |
| `tools/check_script.py` | Deterministic Anti-AI-Slop & spoken-narration validator (WPM, digits, brackets, slop clichés) |
| `tools/check_frames.py` | Quantitative frame gate (1920×1080, blank detector, L50, contrast, shadow crush, edge richness) |
| `tools/find_assets.py` | Search Poly Haven & CC0-only poly.pizza; generates `candidates.json`, `sheet_N.jpg`, draft `picks.json` |
| `tools/fetch_assets.py` | Verified CC0 downloader; writes `manifest.json`, `credits.json`, flags heavy (`>150 MB`) models |
| `tools/kit_info.py` | Inspect GLTF/GLB top-level node names, sizes, and `minY`/`maxY` offsets for `placeSub`/`buildFacade` |
| `tools/visemes.py` | Frame-accurate mouth shapes (`_ A O E M S`) + amplitude from WAV + `words.json` |
| `tools/sbs_sheet.py` | Side-by-side review sheet comparing test stills against `benchmark/` |
| `tools/assemble.py` | Windows-safe FFmpeg shot concat + **always-ducked** BGM bus (auto-fetches via `ag-music`) + word-locked SFX + EBU R128 `-15 LUFS` mastering |
| `engine/src/` | Remotion + Three.js render engine (`WorldScene.tsx`, `Root.tsx`, `kit/`, 5 reference `worlds/`) |
| `examples/*.picks.json` | Asset manifests for `jungle`, `general`, `neon`, `harbor`, and `rome` reference worlds |
| `benchmark/` | Reference stills (`w1_jungle`, `w2_general`, `w3_neon_city`) — the visual quality bar |

---

## End-to-End Production Workflow

### Step 0 — Environment Check & Clean Workspace Setup (Once per Project)
```bash
python -X utf8 "<SKILL_DIR>/tools/studio.py" doctor
python -X utf8 "<SKILL_DIR>/tools/studio.py" init-workspace ./my-cartoon-world
cd ./my-cartoon-world/engine
npm install    # on Windows PowerShell, use npm.cmd
npx tsc --noEmit    # on Windows PowerShell, use npx.cmd
```
Optional smoke test (verifies WebGL + Remotion + CC0 fetch on this machine):
```powershell
cd ..
python -X utf8 tools/fetch_assets.py examples/neon.picks.json --to engine/public/assets
python -X utf8 tools/studio.py stills neon --times 3 --fast --preset night --review out/smoke_review.jpg
```

### Step 1 — Script, Voice & Lip-Sync Visemes (Stop 1)
1. Draft pure spoken narration in `voice/script.txt` (numbers as words, no brackets/markup) and pass the automated gate:
   ```powershell
   python -X utf8 tools/check_script.py voice/script.txt
   ```
2. **Stop 1:** User approves script and either provides `voice/raw.wav` (or `.mp3`) OR approves neural narration (`--tts`).
3. Generate normalized `-18 LUFS` voice + `words.json` + `engine/public/voice/visemes.json` (`WorldScene.tsx` loads `public/voice/visemes.json` automatically):
   ```powershell
   # Option A: User audio (auto-transcribes via faster-whisper if --words omitted)
   python -X utf8 tools/studio.py voice voice/raw.mp3

   # Option B: Local neural narration via edge-tts
   python -X utf8 tools/studio.py voice voice/script.txt --tts --tts-voice en-US-GuyNeural
   ```

### Step 2 — Shot List & World Scaffolding
1. Scaffold the location workspace (`work/<loc>/world_bible.md`, `shot_list.md`, `RULES.md`, `hunt/<loc>/`, `engine/src/worlds/<loc>.ts`):
   ```powershell
   python -X utf8 tools/studio.py init-world <location> --template neon
   ```
2. Complete `work/<location>/shot_list.md`: every new narrator thought triggers a visual change; no static camera longer than `2 s`; picture leads its spoken word by `0.2–0.3 s`; typical shot `4–8 s`; never repeat the same camera move more than twice in a row.

### Step 3 — World Bible & 6-Layer Shopping List
Read [references/set-dressing.md](./references/set-dressing.md) §§1–2. Fill `work/<location>/world_bible.md` (place/era, time/weather, mood/light, **what happened a minute ago**, hero props) and list 25–40 plain English nouns across all 6 layers + 2–4 PBR surface textures.

### Step 4 — Hunt, Pick by Eye & Fetch CC0 Assets (Stop 2)
```powershell
python -X utf8 tools/find_assets.py --words "<25-40 nouns>" --tex "<2-4 surfaces>" --out hunt/<location>
```
1. Inspect every `hunt/<location>/sheet_N.jpg` (delegate to a subagent if available and `>3` sheets in a long session). Pick by eye using `set-dressing.md` §3 rules (copy IDs strictly from `candidates.json`, never retype from thumbnails; supply real `height_m` for every `poly.pizza` model).
2. **Stop 2:** Show the user the sheets + your selected picks before downloading.
3. Download verified CC0 assets and inspect multi-part kits / hull offsets:
   ```powershell
   python -X utf8 tools/fetch_assets.py hunt/<location>/picks.json --to engine/public/assets
   python -X utf8 tools/kit_info.py engine/public/assets/ph/<kit>/<kit>_1k.gltf
   ```

### Step 5 — Build the World & Hero Outfit
Read [references/kit-api.md](./references/kit-api.md) and [references/style.md](./references/style.md).
1. Author `engine/src/worlds/<location>.ts` exporting `<LOC>_MODELS`, `<LOC>_TEX`, and `make<Loc>(a, shot)` (one world module serves all shots in that location).
2. Add a story-specific outfit in `engine/src/kit/heroWorlds.ts` (following the 7 outfit groups in `kit-api.md`), keeping the bean head, ink outline, goggles, and azure scarf signature. Sync mouth via `const { vis } = visemeAt(SHOT_START + t)` and blink via `blinkAt(t)`.
3. Register each shot in `engine/src/worlds/index.ts` (`"<loc>-s1"`, `"<loc>-s2"`, ...) and verify TypeScript:
   ```bash
   cd engine && npx tsc --noEmit && cd ..    # PowerShell: cd engine ; npx.cmd tsc --noEmit ; cd ..
   ```

### Step 6 — Test Stills, Quantitative Gate & Benchmark Review (Stop 3)
```powershell
# Rapid layout check (dpr=1)
python -X utf8 tools/studio.py stills <location>-s1 --times 0.5,3,6 --fast --preset day --review out/<location>_s1_review.jpg

# Final approval quality (dpr=2)
python -X utf8 tools/studio.py stills <location>-s1 --times 0.5,3,6 --preset day --review out/<location>_s1_review.jpg
```
1. Confirm `check_frames.py` exits `0` (`RESULT: PASS`).
2. Have a fresh critic subagent (or strict independent checklist pass) inspect `out/<location>_s1_review.jpg` against the 9 questions in `references/set-dressing.md` §7. Fix every "no" (max 2 rounds).
3. **Stop 3:** Show the user the benchmark comparison sheet and wait for explicit approval before full shot renders.

### Step 7 — Render Shots (One by One)
Render each approved shot silently (`1920x1080`, `25 fps`, H.264 CRF 17). Never batch an entire multi-minute video in one Remotion command:
```powershell
python -X utf8 tools/studio.py render <location>-s1 --out out/shot01.mp4
python -X utf8 tools/studio.py render <location>-s2 --out out/shot02.mp4
```

### Step 8 — Sound Design & Final Assembly (Stop 4)
1. Source sparse, event-locked CC0 SFX via `python -X utf8 tools/studio.py sfx-search "<keyword>"` (or external CC0 SFX / optional `woven-sfx` or `freesound` MCP), and select a mood-matched CC0 background track via `python -X utf8 mcp/ag_music_mcp.py --cli pick --mood playful --out ./music` (or `"music": {"mood": "playful", "gain_db": -16}` in `edit.json`, which auto-fetches via `ag_music_mcp.py`).
2. Write `work/<location>/edit.json` (ordered `shots`, `voice`, event-locked/word-locked `sfx`, optional `ambience`, always-ducked `music` with optional punchline `mute_windows`, `tail: 1.0`) and assemble:
   ```powershell
   python -X utf8 tools/assemble.py work/<location>/edit.json out/final.mp4
   ```
3. **Stop 4:** Verify `1920x1080`, `25 fps`, duration = voice + ~`1 s`, measured `-15 LUFS` / `<= -1 dBTP`, mouth synced only on words, zero floating/clipping props, continuous camera life, and clear hero face; hand over `out/final.mp4` + `engine/public/assets/credits.json`.

### Step 9 — Targeted Revisions
Ask the user for `"timestamp + object + change"` (e.g., `"at 0:12 the lantern swings and lights his face"`). Edit only that shot, log the rule in `work/<location>/RULES.md`, re-render only that shot MP4, and re-run `tools/assemble.py`.
