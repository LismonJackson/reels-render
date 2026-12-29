# Reel kit reference (`engine/src/reel/kit.ts`)

Everything a reel world needs comes from one import. A world file is `engine/src/reel/reels/<id>.ts`; after adding one run
`python3 tools/reel_index.py` (rewrites `engine/src/reel/index.ts`) and `cd engine && npx tsc --noEmit`.

```ts
import * as THREE from "three";
import { ReelDef, makeEnv, cam, view, V, mat, glowMat, box, block, cyl, sph, at, grp, noInk, pulse, smooth, lerp, hash, glowBall } from "../kit";

export const tesla: ReelDef = {
  id: "tesla", title: "The night Tesla made his own lightning", outfit: "jungle",   // outfit = the narrator's costume
  build(R) {
    const lab = R.set("lab", makeEnv({ sky: "night", ground: "planks", stars: true }));
    const coil = lab.add(cyl(0.4, 0.5, 5, mat("#b87333", { metal: 0.8 })), 0, 2.5, -8);
    lab.reset = () => { coil.visible = true; };                    // default state, runs every frame before act()
    R.label("hook", "COLORADO SPRINGS", "1899");
    R.shot("hook", "lab", {
      cam: view.low(5, 9, -8),
      hero: (c) => ({ sx: -0.62, sd: 5.6, look: 0.6, arm: 0.8, expr: c.t > 3 ? "wow" : "smile" }),
      act: (c) => { coil.rotation.y = c.T; },
    });
  },
};
```

`c` in every callback is `{ t, u, T, dur }`: seconds since the shot began, 0..1 through the shot, absolute time, shot length.
Everything must be a pure function of time (frames render out of order and in parallel): no counters, no `Math.random()`;
use `hash(i, seed)` for stable randomness and `pulse(t, start, attack, hold, release)` for one-off events.

## Reel

| Call | What it does |
|---|---|
| `R.set(name, env)` | registers a set; returns the env |
| `R.shot(cue, set, { cam, hero?, cast?, act?, focus?, cInf?, shake? })` | one shot per `@cue` in the script. `hero: null` hides the narrator. `cast: (c) => HeroDir[]` places extra actors (each needs `who`). `focus` = depth-of-field target, `cInf` widens it. `shake: (c) => number` (a function, 0.02 to 0.1) |
| `R.label(cue, text, sub?, { style: "chip" \| "big", dt, dur })` | on-screen fact. Ends automatically at the next cut |
| `R.actor(name, { outfit, mustache, glasses, scarf })` | another full character; use in `cast` with `who: name` |
| `R.extras(max)` | cheap flat extras: call `crowd.put({...})` every frame for each one you want visible |

**Characters** (`HeroDir`): `sx, sd` (screen x -1..1, metres from camera) or `at: [x, y, z]`; `gy` ground height;
`look` -1..1; `arm` 0..1 (gesture); `tap` 0..1 (a number: beat of the pointing hand); `walk` (phase, e.g. `c.T * 1.4`);
`expr`; `facing: "front" | "back"`; `pose: "crossedArms" | "point" | "handsUp" | "sneak"`; `comicFx: "squiggles" | "spark" | "exclaim"`;
`hatPopY`; `scale`. The kit prints a warning when a head leaves the frame.

Outfits: `jungle` (explorer), `general`, `noir` (trench coat and umbrella), `pirate`, `roman`, `keeper` (yellow raincoat),
`mason` (worker), `rival` (beanie and vest).
Expressions: `smile grin smug stern wow focus laugh shock angry sad confused skeptic panic whisper proud exhausted idea evil cringe deadpan`.

**Extras** (`crowd.put`): `{ x, y?, z, outfit: number | ToonOutfit, kind?: "folk" | "soldier", mode?: "march" | "stroll" | "stand" | "sit" | "fall", phase, expr, look, wave, tilt, scale, bow, lift }`.
Expressions: `neutral stern grin laugh whistle nervous shock relief relief_open dazed pained smile smile_closed lick`.
`townsfolk(i)` from `../../kit/toon` gives a base outfit to recolour (`{ ...townsfolk(2), jacket: "#e8782a" }`).

## Sets

`makeEnv({ sky, ground, groundColor, hills, stars, clouds, fog: [color, near, far], dust, waterY, exposure })`
sky: `day golden dusk night storm space indoor indoorDark` · ground: `grass sand snow dirt cobble asphalt planks concrete moon ice water none`

- `env.add(obj, x, y, z, ry?, scale?)` adds and returns the object. `env.tick(fn)` runs `fn(T)` every frame. `env.reset = (T) => {}`.
- `room(env, { w, d, h, wall, windows, floorColor })` builds an interior around the stage.
- `spaceEnv()` is black space with a small rock for the narrator; `underwater({ deep, far, floor })` is the sea floor.
- `avenue(env, {...})` and `town(env, z, n, {...})` build streets; `house`, `tree(h, "round"|"pine"|"bare"|"palm")`, `rock`, `crate`, `barrel`, `table`, `lamp`, `fence`, `telegraphPole`, `cloud`.
- Vehicles and animals: `truck(color, "truck"|"car"|"van")`, `horse()` + `gallop`, `bird("emu"|"pigeon"|"vulture")` + `strut`, `fish(len, color, shark?)`.
- Space: `globe(r, paintEarth | paintMoon | paintBands([...]))`, `satellite`, `rocket(h)` (has `.flame`, `.light`), `dish`, `aurora(env)`.

## Shapes and materials

`box(w,h,d,m)` centred · `block(w,h,d,m)` sitting on the ground · `cyl(rTop,rBottom,h,m,seg)` · `sph` · `cone` · `torus` · `blob` ·
`plane(w,h,m)` · `bar(a, b, radius, m)` between two points · `grp(...objects)` · `at(obj, x, y, z)` · `scatterMesh(geo, m, count, place)` for hundreds of copies.

`mat(color, { rough, metal, flat, double, map })` lit material · `glowMat(color, k)` self-lit · `noInk(obj)` removes the black
outline (use on glows, decals, text planes, glass) · `canvasTex(w, h, draw)` paints a texture with Canvas 2D (signs, maps, dials, icons).

For anything printed or drawn, use `new THREE.MeshBasicMaterial({ map, transparent: true, fog: false, depthWrite: false })`
on a `noInk(plane(...))`: lit materials bleach in bright rooms, and transparent planes that write depth punch holes in halos.

## Light and effects

- `glowBall(color, radius, power, range, halo)` returns an object with `.light` (a point light) and `.halo` (a sprite to scale). Keep `halo` 1 to 3.
- `Bolt(parent, segments, color, radius, k)`: `strike(a, b, seed, jitter, power)` / `off()`. Pass `Math.floor(T * 12.5)` as the seed for a new shape each drawing.
- `Laser(parent, color, radius, k)`: `set(a, b, k)` draws the beam from `a` towards `b`, `k` 0..1 = how far it has travelled.
- `Rings(parent, n, color, k, thickness, vertical)`: `set(t, rMax, life, gap, opacity, loop)`; `set(-1)` hides. Shock waves, radio, ripples.
- `fx.smoke(env, x, y, z, { spread, height, rise, count, opacity, color })`, `fx.embers`, `fx.snow(env, count)`, `fx.rain(env)`, `fx.ash(env)`: each returns `{ mesh }`; toggle `mesh.visible`.

## Cameras

Templates (start here):

| Template | Use |
|---|---|
| `view.two(side, lookY, dist, z, fov)` | narrator on one side, subject behind. `side = 1`: narrator at `sx -0.6` |
| `view.wide(lookY, dist, h, z, fov)` | establishing shot |
| `view.low(lookY, dist, z, fov)` | low camera looking up at something tall or floating |
| `view.top(h, z, back)` | from above |
| `view.on(point, dist, h, side, fov)` | push in on one prop |
| `view.arc(point, r, a0, a1, h, fov)` | slow arc around a subject |
| `view.talk(lookY, z)` | narrator close-up for the last line |

In `two`, `wide` and `low`, `dist` is the camera's z position; the subject is at `z`, so the real distance is `dist - z`.
A subject that should fill the frame needs `dist - z` of about twice its height.

Moves: `cam.push(from, to, look, look2?, fov, fov2?)`, `cam.orbit(center, r, a0, a1, h, fov, r2?, h2?)`, `cam.crane(x, z, y0, y1, look, fov, z1?)`,
or a function `(c) => ({ pos, look, fov })` to follow something.

## Patterns that worked in the 30 examples

- **A diagram in space** (`spaceEnv()` + glowing shapes + canvas text planes): timelines (`sharks`), bar charts (`wow`), orbits (`venus`, `atlas3i`, `gps`), maps (`ligo`).
- **A cross-section** (`kola`): one tall textured plane, camera cranes down it, tags and markers switch on by depth.
- **A machine to explain** (`antikythera`, `ligo`): build it once as a group, drive every moving part from one time variable, then visit it with five cameras.
- **Reaction shots**: an `R.actor` in a `view.two` with one prop sells a historical moment (`cmb`, `roman`, `olbers`).
- **Scale comparisons** beat numbers: a car beside the camera (`rubin`), an apple for the Earth (`kola`), Everest drawn upside down next to the borehole.
