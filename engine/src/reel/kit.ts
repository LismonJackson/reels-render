// Reel kit: everything a 9:16 narrated reel needs on top of the world kit, with NO downloaded assets.
//   - makeEnv():   a lit, fogged set (sky, ground, hills, stars) in one call; room() adds an interior shell
//   - primitives:  box / cyl / sph / cone / lathe-free props with shadows, at(), mat(), glowMat()
//   - Puppet:      the narrator hero (and extra hero-style characters) on a card, lip-synced to the reel's voice
//   - Crowd:       cheap 2D extras (townsfolk, soldiers) from kit/toon.ts
//   - fx:          Bolt (lightning), Rings (shock / sound / gravity waves), Laser, glow lamps, particle presets
//   - cam:         push / orbit / crane / handheld camera moves as pure functions of the shot clock
//   - Reel:        sets + shots keyed to the cue names in the script; makeReelWorld() turns it into a World
// Every value is a pure function of time. Random numbers only through hash().
import * as THREE from "three";
import { World, HeroCard, contactBlob, makeSky, Particles, makeFogCard, makeHalo, makeWater, RIM, blinkAt, smooth, smoother, lerp, hash, clamp01 } from "../kit/worldsKit";
import { Pool, Actor, SU } from "../kit/cast";
import { drawWorldHero, WorldOutfit, HeroExpr, HeroDesign } from "../kit/heroWorlds";
import { bodyFront, Outfit as ToonOutfit, Expr as ToonExpr, townsfolk, soldier } from "../kit/toon";
import { CHAR } from "../kit/shade";
import { NOINK } from "../kit/ink";
import { visemeAt } from "../kit/voice";
import { makeProceduralPBR } from "../kit/proceduralTextures";
import { grass as grassTex, cobble as cobbleTex, planks as planksTex, brick as brickTex, stone as stoneTex } from "../kit/paint";
import { getInputProps } from "remotion";

export { smooth, smoother, lerp, hash, clamp01, NOINK };
export type V3 = [number, number, number];
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const v3 = (a: V3) => new THREE.Vector3(a[0], a[1], a[2]);
export const mix3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
export const pulse = (t: number, t0: number, rise = 0.25, hold = 0.6, fall = 0.5) => smooth((t - t0) / rise) * (1 - smooth((t - t0 - rise - hold) / fall));
export const between = (t: number, a: number, b: number, edge = 0.25) => smooth((t - a) / edge) * (1 - smooth((t - b) / edge));
const post = () => (getInputProps() as { post?: { heroK?: number; shadow?: number } }).post ?? {};

// ---------------------------------------------------------------- materials + primitives
export type MatOpts = { rough?: number; metal?: number; emissive?: string; emissiveK?: number; flat?: boolean; double?: boolean; map?: THREE.Texture; opacity?: number };
export const mat = (color: THREE.ColorRepresentation, o: MatOpts = {}) => new THREE.MeshStandardMaterial({
  color, roughness: o.rough ?? 0.85, metalness: o.metal ?? 0, flatShading: o.flat ?? false, side: o.double ? THREE.DoubleSide : THREE.FrontSide,
  emissive: new THREE.Color(o.emissive ?? "#000000"), emissiveIntensity: o.emissiveK ?? (o.emissive ? 1 : 0), map: o.map ?? null,
  transparent: o.opacity !== undefined && o.opacity < 1, opacity: o.opacity ?? 1,
});
/** self-lit HDR colour (k > 1 blooms). Use for sparks, lasers, lit windows, screens. */
export const glowMat = (color: THREE.ColorRepresentation, k = 2.2, opacity = 1) => new THREE.MeshBasicMaterial({
  color: new THREE.Color(color).multiplyScalar(k), transparent: opacity < 1, opacity, fog: false, depthWrite: opacity >= 1,
});
export const sh = <T extends THREE.Object3D>(o: T, cast = true): T => {
  o.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh && !(m.material as THREE.Material).transparent && !(m.material as THREE.MeshBasicMaterial).isMeshBasicMaterial) { m.castShadow = cast; m.receiveShadow = true; } });
  return o;
};
export const box = (w: number, h: number, d: number, m: THREE.Material) => sh(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m));
export const cyl = (rTop: number, rBot: number, h: number, m: THREE.Material, seg = 20) => sh(new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg), m));
export const sph = (r: number, m: THREE.Material, seg = 24) => sh(new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(8, Math.round(seg * 0.66))), m));
export const cone = (r: number, h: number, m: THREE.Material, seg = 16) => sh(new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), m));
export const torus = (r: number, tube: number, m: THREE.Material, seg = 40) => sh(new THREE.Mesh(new THREE.TorusGeometry(r, tube, 14, seg), m));
export const blob = (r: number, m: THREE.Material, detail = 1) => sh(new THREE.Mesh(new THREE.IcosahedronGeometry(r, detail), m));
export const plane = (w: number, h: number, m: THREE.Material) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
export const grp = (...kids: THREE.Object3D[]) => { const g = new THREE.Group(); kids.forEach((k) => g.add(k)); return g; };
export const at = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number, ry = 0, s = 1): T => { o.position.set(x, y, z); o.rotation.y = ry; if (s !== 1) o.scale.multiplyScalar(s); return o; };
export const noInk = <T extends THREE.Object3D>(o: T): T => { o.traverse((c) => c.layers.set(NOINK)); return o; };
/** a box whose base sits on y = 0 */
export const block = (w: number, h: number, d: number, m: THREE.Material) => { const b = box(w, h, d, m); b.geometry.translate(0, h / 2, 0); return b; };
export const post3 = (r: number, h: number, m: THREE.Material, seg = 12) => { const c = cyl(r, r, h, m, seg); c.geometry.translate(0, h / 2, 0); return c; };
/** thin bar between two points (wires, struts, rails) */
export const bar = (a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material, seg = 8) => {
  const c = cyl(r, r, 1, m, seg); stretch(c, a, b, r); return c;
};
const UP = new THREE.Vector3(0, 1, 0), tmpD = new THREE.Vector3();
export function stretch(c: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, r?: number) {
  tmpD.subVectors(b, a); const L = Math.max(1e-4, tmpD.length());
  c.position.copy(a).addScaledVector(tmpD, 0.5); c.quaternion.setFromUnitVectors(UP, tmpD.normalize());
  c.scale.set(1, L, 1); void r;
}
/** flat sign / screen / picture with a canvas drawing (no generated text on signs: shapes and icons) */
export function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d")!; draw(g);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// ---------------------------------------------------------------- environment presets
export type SkyKind = "day" | "golden" | "dusk" | "night" | "storm" | "space" | "indoor" | "indoorDark";
export type GroundKind = "grass" | "sand" | "snow" | "dirt" | "cobble" | "asphalt" | "planks" | "concrete" | "moon" | "ice" | "water" | "none";
type CharGrade = { tint: V3; shade: number; rimL: V3; rimR: V3; top: V3; bot: V3 };
type SkyDef = { sky?: [string, string, string]; sun: string; sunK: number; dir: V3; hemi: [string, string, number]; key: [string, number]; fog: [string, number, number]; exp: number; char: CharGrade; hill: [string, string]; light: number };
const SKY: Record<SkyKind, SkyDef> = {
  day: { sky: ["#f4ead6", "#bfdcf0", "#4a8fd6"], sun: "#fff4dc", sunK: 1.0, dir: [0.45, 0.8, 0.4], hemi: ["#cfe4ff", "#9a8a6a", 1.0], key: ["#fff1d8", 4.4], fog: ["#dce8f0", 45, 230], exp: 1.0,
    char: { tint: [1, 0.98, 0.94], shade: 0.86, rimL: [0.1, 0.14, 0.22], rimR: [0.34, 0.28, 0.18], top: [1.03, 1, 0.96], bot: [0.96, 0.9, 0.84] }, hill: ["#b6c8d4", "#9db3a2"], light: -Math.PI * 0.65 },
  golden: { sky: ["#ffe0a8", "#f6b184", "#5d74b8"], sun: "#ffd9a0", sunK: 1.4, dir: [0.7, 0.34, 0.35], hemi: ["#ffd0a8", "#7a5a4a", 0.82], key: ["#ffc98a", 4.0], fog: ["#f0c49c", 32, 210], exp: 1.0,
    char: { tint: [1.04, 0.95, 0.84], shade: 0.8, rimL: [0.12, 0.12, 0.24], rimR: [0.5, 0.32, 0.14], top: [1.06, 0.98, 0.88], bot: [0.94, 0.84, 0.76] }, hill: ["#c99a86", "#a67a70"], light: -Math.PI * 0.3 },
  dusk: { sky: ["#f29a6a", "#70508c", "#161b3c"], sun: "#ffb080", sunK: 1.0, dir: [0.8, 0.2, -0.3], hemi: ["#9088cc", "#3a3046", 0.7], key: ["#ff9c6c", 2.6], fog: ["#6a5278", 28, 190], exp: 1.1,
    char: { tint: [0.96, 0.9, 1.0], shade: 0.78, rimL: [0.16, 0.14, 0.34], rimR: [0.5, 0.26, 0.14], top: [1, 0.95, 1], bot: [0.9, 0.82, 0.86] }, hill: ["#4c3d66", "#3a2f52"], light: -Math.PI * 0.25 },
  night: { sky: ["#22345c", "#0f1934", "#050812"], sun: "#cfe0ff", sunK: 0.45, dir: [-0.4, 0.75, 0.45], hemi: ["#7f9ae0", "#1c2230", 0.62], key: ["#a9c2ff", 1.7], fog: ["#0e1628", 26, 180], exp: 1.15,
    char: { tint: [0.88, 0.93, 1.08], shade: 0.74, rimL: [0.14, 0.22, 0.5], rimR: [0.1, 0.14, 0.3], top: [0.96, 1, 1.1], bot: [0.8, 0.84, 0.95] }, hill: ["#111b33", "#0b1326"], light: -Math.PI * 0.7 },
  storm: { sky: ["#a7b0b8", "#66727f", "#2f3944"], sun: "#e8eef6", sunK: 0.3, dir: [0.3, 0.85, 0.4], hemi: ["#aab8c8", "#4a4a4a", 0.85], key: ["#dfe6f0", 2.2], fog: ["#7f8b96", 22, 160], exp: 1.05,
    char: { tint: [0.92, 0.95, 1.0], shade: 0.8, rimL: [0.14, 0.18, 0.26], rimR: [0.16, 0.18, 0.22], top: [1, 1, 1.02], bot: [0.88, 0.88, 0.9] }, hill: ["#59646f", "#454f59"], light: -Math.PI * 0.6 },
  space: { sky: ["#05060c", "#03040a", "#010206"], sun: "#fff6e8", sunK: 0, dir: [0.6, 0.45, 0.65], hemi: ["#4a5c96", "#0a0a14", 0.5], key: ["#fff6e8", 3.6], fog: ["#020308", 300, 900], exp: 1.1,
    char: { tint: [0.95, 0.97, 1.05], shade: 0.7, rimL: [0.1, 0.16, 0.4], rimR: [0.4, 0.34, 0.2], top: [1, 1, 1.05], bot: [0.8, 0.82, 0.9] }, hill: ["#000000", "#000000"], light: -Math.PI * 0.3 },
  indoor: { sun: "#ffe6c0", sunK: 0, dir: [0.35, 0.8, 0.5], hemi: ["#ffe6c4", "#6a5240", 0.95], key: ["#ffe2b8", 2.6], fog: ["#3a2c22", 22, 90], exp: 1.05,
    char: { tint: [1.03, 0.97, 0.9], shade: 0.82, rimL: [0.12, 0.14, 0.2], rimR: [0.4, 0.28, 0.14], top: [1.04, 1, 0.94], bot: [0.92, 0.86, 0.8] }, hill: ["#000000", "#000000"], light: -Math.PI * 0.6 },
  indoorDark: { sun: "#9fb4ff", sunK: 0, dir: [-0.3, 0.85, 0.45], hemi: ["#5a6ca8", "#1a1616", 0.55], key: ["#a8baff", 1.3], fog: ["#0c0e16", 16, 70], exp: 1.15,
    char: { tint: [0.9, 0.94, 1.08], shade: 0.74, rimL: [0.14, 0.22, 0.5], rimR: [0.3, 0.2, 0.12], top: [0.98, 1, 1.08], bot: [0.82, 0.84, 0.92] }, hill: ["#000000", "#000000"], light: -Math.PI * 0.7 },
};
const GROUND: Record<Exclude<GroundKind, "water" | "none">, { color: string; rough: number; tex: "grass" | "cobble" | "planks" | "mud" | "asphalt" | "paver" | "plain"; rep: number }> = {
  grass: { color: "#a8c47a", rough: 0.95, tex: "grass", rep: 46 }, sand: { color: "#e6cf9a", rough: 0.95, tex: "mud", rep: 22 }, snow: { color: "#f4f8ff", rough: 0.7, tex: "mud", rep: 16 },
  dirt: { color: "#a88660", rough: 0.95, tex: "mud", rep: 26 }, cobble: { color: "#d9d0c0", rough: 0.9, tex: "cobble", rep: 110 }, asphalt: { color: "#8a8f98", rough: 0.8, tex: "asphalt", rep: 30 },
  planks: { color: "#e6c9a0", rough: 0.8, tex: "planks", rep: 22 }, concrete: { color: "#d8d6d0", rough: 0.9, tex: "paver", rep: 30 }, moon: { color: "#b9b6b0", rough: 1, tex: "mud", rep: 18 },
  ice: { color: "#d8eefc", rough: 0.35, tex: "plain", rep: 1 },
};

export type Env = {
  name: string; group: THREE.Group; fog: [string, number, number]; exposure: number; char: CharGrade; light: number;
  sun: THREE.DirectionalLight; hemi: THREE.HemisphereLight; sunDir: THREE.Vector3; ticks: ((T: number, fog: THREE.Fog) => void)[];
  add: <T extends THREE.Object3D>(o: T, x?: number, y?: number, z?: number, ry?: number, s?: number) => T;
  tick: (fn: (T: number, fog: THREE.Fog) => void) => void;
  /** runs every frame before the shot's act(): put the set's default state here so shots only say what differs */
  reset?: (T: number) => void;
};
export type EnvOpts = { sky: SkyKind; waterY?: number; waterColor?: [string, string]; ground?: GroundKind; groundColor?: string; hills?: boolean; stars?: boolean; clouds?: number; fog?: [string, number, number]; dust?: boolean | string; size?: number; shadowBox?: number; sunDir?: V3; exposure?: number; fogCards?: boolean };

export function makeEnv(o: EnvOpts): Env {
  const S = SKY[o.sky];
  const group = new THREE.Group(); group.visible = false;
  const ticks: Env["ticks"] = [];
  const sunDir = v3(o.sunDir ?? S.dir).normalize();
  if (S.sky) group.add(makeSky({ bot: S.sky[0], mid: S.sky[1], top: S.sky[2], sun: S.sun, sunDir, sunSize: 2, sunK: S.sunK }));
  const hemi = new THREE.HemisphereLight(S.hemi[0], S.hemi[1], S.hemi[2]);
  const sun = new THREE.DirectionalLight(S.key[0], S.key[1]);
  const sb = o.shadowBox ?? 18, sm = post().shadow ?? 1536;
  sun.castShadow = true; sun.shadow.mapSize.set(sm, sm);
  Object.assign(sun.shadow.camera, { left: -sb, right: sb, top: sb, bottom: -sb, near: 1, far: 160 });
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04;
  sun.position.copy(sunDir).multiplyScalar(60);
  const fill = new THREE.DirectionalLight(S.hemi[0], S.key[1] * 0.16); fill.position.set(-sunDir.x * 20, 6, 14);
  group.add(hemi, sun, sun.target, fill);
  const size = o.size ?? 320;
  const gk = o.ground ?? "none";
  if (gk === "water") {
    const dark = o.sky === "night" || o.sky === "dusk" || o.sky === "storm";
    const sea = makeWater({ size: [size * 2, size * 2], shallow: o.waterColor?.[0] ?? (dark ? "#1f4660" : "#3a9ab4"), deep: o.waterColor?.[1] ?? (dark ? "#0a1a2a" : "#145070"), sunDir, sun: S.sun, res: 0, reflect: 0, glint: dark ? 0.6 : 1.2 });
    sea.mesh.position.y = o.waterY ?? 0; group.add(sea.mesh); ticks.push((T) => sea.update(T));
  } else if (gk !== "none") {
    const G = GROUND[gk]; let m: THREE.MeshStandardMaterial;
    const col = o.groundColor ?? G.color;
    if (G.tex === "grass" || G.tex === "cobble" || G.tex === "planks") {
      const t = (G.tex === "grass" ? grassTex() : G.tex === "cobble" ? cobbleTex() : planksTex()).clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(G.rep * size / 320, G.rep * size / 320); t.needsUpdate = true;
      m = new THREE.MeshStandardMaterial({ map: t, color: col, roughness: G.rough });
    } else if (G.tex === "plain") m = new THREE.MeshStandardMaterial({ color: col, roughness: G.rough });
    else {
      const p = makeProceduralPBR(G.tex === "mud" ? "mudStrata" : G.tex === "asphalt" ? "wetAsphalt" : "paverConcrete", { repeat: G.rep * size / 320 });
      m = new THREE.MeshStandardMaterial({ color: col, roughness: G.rough, normalMap: p.normalMap, normalScale: new THREE.Vector2(0.6, 0.6), map: G.tex === "mud" ? null : p.map });
      if (G.tex === "mud") m.color.set(col);
    }
    const g = new THREE.Mesh(new THREE.PlaneGeometry(size, size), m); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; g.layers.set(NOINK); group.add(g);
  }
  if (o.hills) {
    [[-190, S.hill[0], 34, 1], [-140, S.hill[1], 20, 2]].forEach(([z, c, h, seed]) => {
      const s = new THREE.Shape(); s.moveTo(-260, -6);
      for (let i = 0; i <= 104; i++) { const x = -260 + i * 5; s.lineTo(x, (h as number) * (0.45 + 0.35 * Math.sin(x * 0.022 + (seed as number)) + 0.2 * Math.sin(x * 0.085 + (seed as number) * 3))); }
      s.lineTo(260, -6); s.closePath();
      const m = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: c as string, fog: false })); m.position.set(0, 0, z as number); m.layers.set(NOINK); group.add(m);
    });
  }
  if (o.stars ?? (o.sky === "night" || o.sky === "space")) {
    const n = o.sky === "space" ? 2600 : 1300, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const u = hash(i, 1) * 2 - 1, a = hash(i, 2) * Math.PI * 2, r = Math.sqrt(1 - u * u), y = o.sky === "space" ? u : Math.abs(u) * 0.96 + 0.04;
      pos[i * 3] = 420 * r * Math.cos(a); pos[i * 3 + 1] = 420 * y; pos[i * 3 + 2] = 420 * r * Math.sin(a);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    for (const [sz, k] of [[1.6, 1.4], [2.6, 2.2]] as const) {
      const p = new THREE.Points(g, new THREE.PointsMaterial({ size: sz, sizeAttenuation: false, color: new THREE.Color("#dfe8ff").multiplyScalar(k), fog: false, depthWrite: false }));
      p.layers.set(NOINK); p.renderOrder = -0.5; if (sz > 2) { const g2 = g.clone(); g2.setDrawRange(0, Math.round(n * 0.12)); p.geometry = g2; } group.add(p);
    }
  }
  for (let i = 0; i < (o.clouds ?? 0); i++) {
    const c = cloud(8 + 6 * hash(i, 7), o.sky === "golden" ? "#ffd9b8" : o.sky === "dusk" ? "#b08ab0" : o.sky === "storm" ? "#8c98a4" : "#ffffff");
    const x0 = -120 + 240 * hash(i, 8), y0 = 38 + 26 * hash(i, 9), z0 = -90 - 70 * hash(i, 10), sp = 0.4 + 0.5 * hash(i, 11);
    c.position.set(x0, y0, z0); group.add(c); ticks.push((T) => { c.position.x = x0 + T * sp; });
  }
  const fogDef = o.fog ?? S.fog;
  if (o.fogCards ?? (gk !== "none" && o.sky !== "space")) {
    const cards = [makeFogCard(70, 12, fogDef[0], 0.22, 1.3), makeFogCard(120, 22, fogDef[0], 0.3, 4.1)];
    cards[0].position.set(0, 4, -26); cards[1].position.set(0, 8, -60);
    cards.forEach((c) => { group.add(c); ticks.push((T) => { (c.material as THREE.ShaderMaterial).uniforms.uTime.value = T; }); });
  }
  if (o.dust ?? (o.sky !== "space")) {
    const night = o.sky === "night" || o.sky === "indoorDark" || o.sky === "dusk";
    const d = new Particles({ count: 520, box: [V(-9, 0.1, -14), V(9, 6, 6)], vel: [0.1, 0.03, 0.05], jit: [0.06, 0.04, 0.04], size: night ? 0.02 : 0.012, sizeJit: 0.5, near: 1.4,
      color: typeof o.dust === "string" ? o.dust : night ? "#cfe0ff" : "#fff2d0", opacity: night ? 0.55 : 0.42, mode: "dot", wobble: 0.18, additive: true, seed: 17 });
    group.add(d.mesh); ticks.push((T, f) => d.set(T, f));
  }
  const env: Env = {
    name: "", group, fog: fogDef, exposure: o.exposure ?? S.exp, char: S.char, light: S.light, sun, hemi, sunDir, ticks,
    add: (ob, x, y = 0, z = 0, ry = 0, s = 1) => { if (x !== undefined) at(ob, x, y, z, ry, s); sh(ob); group.add(ob); return ob; },
    tick: (fn) => { ticks.push(fn); },
  };
  return env;
}

/** soft cartoon cloud made of a few unlit puffs */
export function cloud(w: number, color = "#ffffff") {
  const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color, fog: false });
  for (let i = 0; i < 6; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(w * (0.16 + 0.1 * hash(i, w)), 14, 10), m); p.position.set((i - 2.5) * w * 0.15, w * 0.05 * Math.sin(i * 1.7), w * 0.04 * Math.cos(i)); p.scale.y = 0.62; g.add(p); }
  return noInk(g);
}

export type RoomOpts = { w?: number; d?: number; h?: number; wall?: string; floor?: "planks" | "cobble" | "concrete" | "tile"; windows?: number; winGlow?: string; winK?: number; beams?: boolean; trim?: string; floorColor?: string; brickWall?: boolean };
/** interior shell around the origin: floor, back wall (z = -d/2) with glowing windows, side walls, beams. Camera looks toward -z. */
export function room(env: Env, o: RoomOpts = {}) {
  const w = o.w ?? 16, d = o.d ?? 14, h = o.h ?? 6, wallC = o.wall ?? "#d8c4a4", trim = o.trim ?? "#6a4a30";
  const g = new THREE.Group();
  const ft = (o.floor === "cobble" ? cobbleTex() : o.floor === "concrete" || o.floor === "tile" ? stoneTex() : planksTex()).clone(); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(w / 3, (d + 10) / 3); ft.needsUpdate = true;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d + 10), new THREE.MeshStandardMaterial({ map: ft, color: o.floorColor ?? "#e2c9a4", roughness: 0.78 }));
  floor.rotation.x = -Math.PI / 2; floor.position.z = 5; floor.receiveShadow = true; floor.layers.set(NOINK); g.add(floor);
  let wm: THREE.MeshStandardMaterial;
  if (o.brickWall) { const bt = brickTex().clone(); bt.wrapS = bt.wrapT = THREE.RepeatWrapping; bt.repeat.set(w / 3, h / 3); bt.needsUpdate = true; wm = new THREE.MeshStandardMaterial({ map: bt, color: wallC, roughness: 0.92 }); }
  else wm = mat(wallC, { rough: 0.94 });
  g.add(at(block(w, h, 0.4, wm), 0, 0, -d / 2 - 0.2));
  for (const s of [-1, 1]) g.add(at(block(0.4, h, d + 10, wm), s * (w / 2 + 0.2), 0, 5));
  g.add(at(block(w, 0.35, 0.12, mat(trim)), 0, 0, -d / 2 + 0.06));
  const n = o.windows ?? 3, ww = 1.5, wh = 2.6, gm = glowMat(o.winGlow ?? "#ffe2ae", o.winK ?? 1.5), tm = mat(trim, { rough: 0.7 });
  const winLights: THREE.PointLight[] = [];
  for (let i = 0; i < n; i++) {
    const x = n === 1 ? 0 : -w / 2 + (i + 0.5) * (w / n), y = h * 0.56;
    const pane = plane(ww, wh, gm); pane.position.set(x, y, -d / 2 + 0.03); pane.layers.set(NOINK); g.add(pane);
    g.add(at(box(ww + 0.3, 0.14, 0.16, tm), x, y + wh / 2, -d / 2 + 0.08), at(box(ww + 0.4, 0.16, 0.26, tm), x, y - wh / 2, -d / 2 + 0.12));
    g.add(at(box(0.12, wh, 0.14, tm), x - ww / 2, y, -d / 2 + 0.08), at(box(0.12, wh, 0.14, tm), x + ww / 2, y, -d / 2 + 0.08), at(box(0.07, wh, 0.1, tm), x, y, -d / 2 + 0.08), at(box(ww, 0.07, 0.1, tm), x, y, -d / 2 + 0.08));
    const L = new THREE.PointLight(o.winGlow ?? "#ffe2ae", 14, 12, 1.6); L.position.set(x, y, -d / 2 + 1.2); g.add(L); winLights.push(L);
  }
  if (o.beams ?? true) for (let i = 0; i < 5; i++) g.add(at(box(w, 0.3, 0.34, mat(trim)), 0, h - 0.15, -d / 2 + 1 + i * 3.2));
  const ceil = plane(w, d + 10, mat(wallC, { rough: 1, double: true })); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, h, 5); g.add(ceil);
  sh(g); env.group.add(g);
  return { g, w, d, h, winLights };
}

// ---------------------------------------------------------------- generic dressing
export function tree(h = 5, kind: "round" | "pine" | "bare" | "palm" = "round", color?: string, seed = 1) {
  const g = new THREE.Group(), bark = mat("#6a4a34", { rough: 0.95 });
  if (kind === "pine") {
    g.add(post3(h * 0.035, h * 0.3, bark, 7));
    for (let i = 0; i < 3; i++) g.add(at(cone(h * (0.26 - i * 0.055), h * 0.42, mat(color ?? "#3f7d52", { flat: true }), 9), 0, h * (0.42 + i * 0.22), 0));
  } else if (kind === "palm") {
    const trunk = post3(h * 0.03, h * 0.85, mat("#a0825a"), 7); trunk.rotation.z = 0.08; g.add(trunk);
    for (let i = 0; i < 7; i++) { const f = box(h * 0.42, 0.04, h * 0.1, mat(color ?? "#4f9a4a", { double: true })); f.geometry.translate(h * 0.21, 0, 0); f.position.set(-h * 0.068, h * 0.85, 0); f.rotation.set(0, (i / 7) * Math.PI * 2, -0.45); g.add(f); }
  } else {
    g.add(post3(h * 0.045, h * 0.5, bark, 7));
    if (kind === "round") { const lm = mat(color ?? "#5fa64e", { flat: true }); for (let i = 0; i < 4; i++) g.add(at(blob(h * (0.24 - 0.03 * i), lm), h * 0.16 * (hash(i, seed) - 0.5), h * (0.58 + 0.12 * i), h * 0.16 * (hash(i, seed + 3) - 0.5))); }
    else for (let i = 0; i < 5; i++) { const b = post3(h * 0.014, h * 0.3, bark, 5); b.position.y = h * (0.36 + 0.03 * i); b.rotation.set(0.5 + 0.3 * hash(i, seed), i * 1.4, 0.7 - 1.4 * hash(i, seed + 1)); g.add(b); }
  }
  return sh(g);
}
export const rock = (s = 1, color = "#8f8a84", seed = 1) => { const r = blob(s * 0.5, mat(color, { flat: true, rough: 1 }), 0); r.scale.set(1 + 0.4 * hash(seed, 1), 0.6 + 0.3 * hash(seed, 2), 1 + 0.3 * hash(seed, 3)); r.rotation.y = seed; r.position.y = s * 0.18; return grp(r); };
export const crate = (s = 0.8, color = "#b98a54") => grp(block(s, s, s, mat(color)), at(box(s * 1.04, s * 0.1, s * 1.04, mat("#7a5630")), 0, s * 0.94, 0), at(box(s * 1.04, s * 0.1, s * 1.04, mat("#7a5630")), 0, s * 0.06, 0));
export const barrel = (h = 1, color = "#a06a3a") => { const g = grp(); const b = cyl(h * 0.32, h * 0.32, h, mat(color), 14); b.position.y = h / 2; b.scale.set(1, 1, 1); g.add(b); for (const y of [0.2, 0.8]) g.add(at(torus(h * 0.33, h * 0.02, mat("#3a3a40", { metal: 0.6, rough: 0.5 }), 20), 0, h * y, 0)); g.children.slice(1).forEach((r) => (r.rotation.x = Math.PI / 2)); return g; };
export function table(w = 2, d = 0.9, h = 0.9, color = "#8a6240") {
  const m = mat(color, { rough: 0.7 }), g = grp(at(box(w, 0.08, d, m), 0, h, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(at(block(0.08, h, 0.08, m), sx * (w / 2 - 0.1), 0, sz * (d / 2 - 0.1)));
  return g;
}
/** street lamp with a real light and halo; returns the group plus its light so a world can flicker it */
export function lamp(h = 3.6, color = "#ffd28a", power = 16) {
  const g = grp(post3(0.06, h, mat("#2c3038", { metal: 0.5, rough: 0.5 }), 8), at(box(0.34, 0.08, 0.34, mat("#2c3038")), 0, h + 0.36, 0));
  const bulb = noInk(sph(0.16, glowMat(color, 3), 12)); bulb.position.y = h + 0.16; g.add(bulb);
  const L = new THREE.PointLight(color, power, 14, 1.7); L.position.y = h + 0.16; g.add(L);
  const halo = makeHalo(color, 1.5, 0.8); halo.position.y = h + 0.16; g.add(halo);
  return Object.assign(g, { light: L });
}
/** simple house / building block with lit or dark windows and an optional pitched roof */
export function house(w = 5, h = 4, d = 5, o: { wall?: string; roof?: string | null; lit?: boolean | number; floors?: number; door?: boolean; seed?: number; flat?: boolean } = {}) {
  const g = grp(block(w, h, d, mat(o.wall ?? "#d9b99a", { rough: 0.92 })));
  const floors = o.floors ?? Math.max(1, Math.round(h / 3)), cols = Math.max(1, Math.round(w / 1.8)), seed = o.seed ?? 1;
  const litM = glowMat("#ffd68a", 1.9); litM.userData.lit = litM.color.clone();
  const darkM = mat("#27303c", { rough: 0.3 }), fr = mat("#5a4030");
  for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) {
    if (o.door !== false && f === 0 && c === Math.floor(cols / 2)) { g.add(at(box(0.9, 1.9, 0.08, fr), -w / 2 + (c + 0.5) * (w / cols), 0.95, d / 2 + 0.03)); continue; }
    const lit = typeof o.lit === "number" ? hash(f * 7 + c, seed) < o.lit : o.lit ?? false;
    const p = plane(0.75, 1.0, lit ? litM : darkM); p.position.set(-w / 2 + (c + 0.5) * (w / cols), (f + 0.58) * (h / floors), d / 2 + 0.02); if (lit) p.layers.set(NOINK); g.add(p);
    g.add(at(box(0.9, 0.08, 0.1, fr), p.position.x, p.position.y - 0.55, d / 2 + 0.04));
  }
  if (o.roof !== null && !o.flat) {
    const s = new THREE.Shape(); s.moveTo(-w / 2 - 0.3, 0); s.lineTo(w / 2 + 0.3, 0); s.lineTo(0, w * 0.36); s.closePath();
    const r = sh(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: d + 0.5, bevelEnabled: false }), mat(o.roof ?? "#9a4a36", { rough: 0.8 }))); r.position.set(0, h, -d / 2 - 0.25); g.add(r);
  } else if (o.flat) g.add(at(box(w + 0.3, 0.25, d + 0.3, mat("#6a6058")), 0, h + 0.12, 0));
  return sh(g);
}
/** dim or relight every lit window under `root` (k = 0 dark .. 1 full): blackouts, dawn, flicker */
export function setLit(root: THREE.Object3D, k: number) {
  root.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined; if (m && m.userData && m.userData.lit) m.color.copy(m.userData.lit as THREE.Color).multiplyScalar(0.06 + 0.94 * k); });
}
/** toy horse / pony from primitives; gallop(h, T) swings the legs */
export function horse(color = "#8a5a36", s = 1) {
  const m = mat(color, { rough: 0.8 }), dark = mat("#3a2618"), g = new THREE.Group();
  const body = sph(0.5, m, 16); body.scale.set(1.9, 0.95, 0.85); body.position.y = 1.25; g.add(body);
  const neck = cyl(0.2, 0.28, 0.9, m, 10); neck.position.set(0.95, 1.75, 0); neck.rotation.z = -0.7; g.add(neck);
  const head = box(0.62, 0.3, 0.28, m); head.position.set(1.42, 2.08, 0); head.rotation.z = -0.35; g.add(head);
  g.add(at(cone(0.07, 0.18, dark, 6), 1.18, 2.3, 0.1), at(cone(0.07, 0.18, dark, 6), 1.18, 2.3, -0.1));
  const mane = box(0.12, 0.75, 0.1, dark); mane.position.set(0.82, 1.9, 0); mane.rotation.z = -0.7; g.add(mane);
  const tail = cone(0.12, 0.8, dark, 8); tail.position.set(-1.05, 1.15, 0); tail.rotation.z = -2.2; g.add(tail);
  const legs: THREE.Group[] = [];
  for (const [x, z] of [[0.62, 0.2], [0.62, -0.2], [-0.62, 0.2], [-0.62, -0.2]]) { const piv = new THREE.Group(); piv.position.set(x, 1.0, z); const l = cyl(0.09, 0.07, 1.0, m, 8); l.position.y = -0.5; piv.add(l, at(box(0.16, 0.1, 0.16, dark), 0, -1.0, 0)); g.add(piv); legs.push(piv); }
  g.scale.setScalar(s);
  return Object.assign(sh(g), { legs });
}
export const gallop = (h: { legs: THREE.Group[] }, T: number, speed = 9) => h.legs.forEach((l, i) => { l.rotation.z = 0.75 * Math.sin(T * speed + (i < 2 ? 0 : Math.PI) + (i % 2 ? 0.5 : 0)); });
/** a row of houses along x at depth z, for instant street / town backdrops */
export function town(env: Env, z: number, n = 7, o: { lit?: number; spread?: number; seed?: number; palette?: string[]; minH?: number; maxH?: number; flat?: boolean; x0?: number } = {}) {
  const pal = o.palette ?? ["#e2c7a4", "#cfa88a", "#d8d2c0", "#c9b08e", "#b7c0c4"], roofs = ["#9a4a36", "#6f4a3a", "#5a6470", "#8a5a40"];
  const out: THREE.Group[] = []; let x = o.x0 ?? -(n * (o.spread ?? 6)) / 2;
  for (let i = 0; i < n; i++) {
    const s = (o.seed ?? 1) * 31 + i, w = 4 + 3 * hash(s, 1), h = lerp(o.minH ?? 3.2, o.maxH ?? 7, hash(s, 2));
    out.push(env.add(house(w, h, 5, { wall: pal[i % pal.length], roof: roofs[i % roofs.length], lit: o.lit ?? 0, seed: s, flat: o.flat }), x + w / 2, 0, z - hash(s, 3) * 1.5)); x += w + 0.4 + (o.spread ?? 6) - 5;
  }
  return out;
}
export const telegraphPole = (h = 6) => grp(post3(0.09, h, mat("#6a4c34"), 7), at(box(1.6, 0.1, 0.1, mat("#6a4c34")), 0, h - 0.5, 0), ...[-0.7, -0.25, 0.25, 0.7].map((x) => at(cyl(0.04, 0.05, 0.14, mat("#d8f0e8", { rough: 0.3 }), 8), x, h - 0.38, 0)));
/** planet / moon / ball with a painted canvas surface */
export function globe(r: number, paint: (g: CanvasRenderingContext2D, w: number, h: number) => void, o: { emissive?: boolean; rough?: number } = {}) {
  const t = canvasTex(1024, 512, (g) => paint(g, 1024, 512));
  const m = o.emissive ? new THREE.MeshBasicMaterial({ map: t, fog: false }) : new THREE.MeshStandardMaterial({ map: t, roughness: o.rough ?? 0.9 });
  const s = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), m); if (!o.emissive) { s.castShadow = true; s.receiveShadow = true; }
  return s;
}
export const paintEarth = (g: CanvasRenderingContext2D, w: number, h: number) => {
  g.fillStyle = "#2a6fb8"; g.fillRect(0, 0, w, h);
  const land = (cx: number, cy: number, rx: number, ry: number, c = "#5fa052") => { g.fillStyle = c; g.beginPath(); for (let i = 0; i <= 28; i++) { const a = (i / 28) * Math.PI * 2, k = 0.72 + 0.4 * hash(i, cx + cy); g.lineTo(cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k); } g.fill(); };
  land(250, 170, 95, 85); land(300, 330, 55, 95); land(540, 150, 70, 60); land(575, 290, 70, 95, "#c9b06a"); land(740, 170, 150, 90); land(860, 350, 55, 38, "#c8a05a"); land(120, 90, 70, 30, "#e8f0f4");
  g.fillStyle = "#f2f6fa"; g.fillRect(0, 0, w, 26); g.fillRect(0, h - 34, w, 34);
  g.globalAlpha = 0.55; g.fillStyle = "#ffffff"; for (let i = 0; i < 46; i++) { g.beginPath(); g.ellipse(hash(i, 5) * w, 40 + hash(i, 6) * (h - 80), 30 + 60 * hash(i, 7), 6 + 9 * hash(i, 8), 0, 0, Math.PI * 2); g.fill(); } g.globalAlpha = 1;
};
export const paintMoon = (g: CanvasRenderingContext2D, w: number, h: number) => {
  g.fillStyle = "#c9c6c0"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) { const r = 6 + 34 * hash(i, 3) ** 2, x = hash(i, 1) * w, y = hash(i, 2) * h; g.fillStyle = hash(i, 4) < 0.3 ? "#9c9993" : "#b2afa9"; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = "#dedbd5"; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r, 3.4, 5.4); g.stroke(); }
};
export const paintBands = (cols: string[], wob = 10) => (g: CanvasRenderingContext2D, w: number, h: number) => {
  cols.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, (i * h) / cols.length, w, h / cols.length + 1); });
  g.globalAlpha = 0.35; for (let i = 0; i < 60; i++) { g.fillStyle = cols[(i * 3) % cols.length]; g.beginPath(); g.ellipse(hash(i, 1) * w, hash(i, 2) * h, 40 + 90 * hash(i, 3), 3 + wob * hash(i, 4), 0, 0, 7); g.fill(); } g.globalAlpha = 1;
};

// ---------------------------------------------------------------- fx
/** jagged lightning bolt made of bright segments; call strike() every frame it should be visible */
export class Bolt {
  g = new THREE.Group(); private segs: THREE.Mesh[] = []; light: THREE.PointLight;
  constructor(parent: THREE.Object3D, n = 9, color: THREE.ColorRepresentation = "#bcd4ff", public r = 0.035, k = 5) {
    const m = glowMat(color, k), geo = new THREE.CylinderGeometry(1, 1, 1, 5);
    for (let i = 0; i < n; i++) { const s = new THREE.Mesh(geo, m); s.layers.set(NOINK); this.g.add(s); this.segs.push(s); }
    this.light = new THREE.PointLight(color, 0, 26, 1.5); this.g.add(this.light);
    this.g.visible = false; parent.add(this.g);
  }
  /** a -> b with sideways jitter (m); `seed` picks the shape: pass Math.floor(T * 12.5) for a new shape every drawing */
  strike(a: THREE.Vector3, b: THREE.Vector3, seed: number, jitter = 0.5, power = 60) {
    this.g.visible = true; const n = this.segs.length; let p0 = a.clone();
    for (let i = 0; i < n; i++) {
      const u = (i + 1) / n, p1 = a.clone().lerp(b, u);
      if (i < n - 1) { const j = jitter * Math.sin(u * Math.PI); p1.x += (hash(i, seed) - 0.5) * 2 * j; p1.y += (hash(i, seed + 7) - 0.5) * 2 * j; p1.z += (hash(i, seed + 13) - 0.5) * 2 * j; }
      const s = this.segs[i]; stretch(s, p0, p1); const w = this.r * (0.7 + 0.6 * hash(i, seed + 3)); s.scale.x = w; s.scale.z = w; p0 = p1;
    }
    this.light.position.copy(a).lerp(b, 0.5); this.light.intensity = power * (0.6 + 0.4 * hash(seed, 5));
  }
  off() { this.g.visible = false; this.light.intensity = 0; }
}
/** expanding rings (shock waves, sound, ripples in space). Flat on the ground by default; set `up` for a vertical wave front. */
export class Rings {
  g = new THREE.Group(); private rs: THREE.Mesh[] = [];
  constructor(parent: THREE.Object3D, n = 4, color: THREE.ColorRepresentation = "#ffffff", k = 1.6, thick = 0.06, vertical = false) {
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(new THREE.RingGeometry(1 - thick, 1, 64), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, fog: false }));
      if (!vertical) m.rotation.x = -Math.PI / 2; m.layers.set(NOINK); m.renderOrder = 6; this.g.add(m); this.rs.push(m);
    }
    parent.add(this.g);
  }
  /** t = seconds since the wave started (negative hides); rings leave every `gap` s and grow to rMax over `life` s */
  set(t: number, rMax = 12, life = 2.2, gap = 0.5, opacity = 0.8, loop = false) {
    this.rs.forEach((m, i) => {
      let u = (t - i * gap) / life; if (loop) u = ((u % 1) + 1) % 1;
      const on = u > 0 && u < 1; m.visible = on; if (!on) return;
      const r = rMax * (1 - (1 - u) ** 2); m.scale.setScalar(Math.max(0.01, r)); (m.material as THREE.MeshBasicMaterial).opacity = opacity * (1 - u) ** 1.5;
    });
  }
}
/** straight glowing beam between two points (laser, ray, wire glow) */
export class Laser {
  m: THREE.Mesh;
  constructor(parent: THREE.Object3D, color: THREE.ColorRepresentation = "#ff4040", public r = 0.03, k = 4) { this.m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 8), glowMat(color, k)); this.m.layers.set(NOINK); parent.add(this.m); }
  set(a: THREE.Vector3, b: THREE.Vector3, k = 1) { const e = a.clone().lerp(b, clamp01(k)); this.m.visible = k > 0.001; stretch(this.m, a, e); this.m.scale.x = this.r; this.m.scale.z = this.r; }
}
export function glowBall(color: THREE.ColorRepresentation, r = 0.2, power = 20, range = 12, halo = 2) {
  const g = new THREE.Group(); const s = noInk(new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), glowMat(color, 3.2))); g.add(s);
  const L = new THREE.PointLight(color, power, range, 1.6); g.add(L); const h = makeHalo(color, r * 2 + halo, 0.9); g.add(h);
  return Object.assign(g, { light: L, core: s, halo: h });
}
export const fx = {
  smoke: (env: Env, x: number, y: number, z: number, o: { spread?: number; rise?: number; color?: string; count?: number; opacity?: number; height?: number } = {}) => {
    const s = o.spread ?? 0.5, p = new Particles({ count: o.count ?? 220, box: [V(x - s, y, z - s), V(x + s, y + (o.height ?? 6), z + s)], vel: [0.15, o.rise ?? 0.7, 0.05], jit: [0.12, 0.2, 0.1], size: 0.1, sizeJit: 0.6, color: o.color ?? "#9a948c", opacity: o.opacity ?? 0.14, mode: "dot", wobble: 0.3, additive: false, seed: Math.round(x * 7 + z * 3 + 5), grow: 3.2, yFade: 1 });
    env.group.add(p.mesh); env.tick((T, f) => p.set(T, f)); return p;
  },
  embers: (env: Env, x: number, y: number, z: number, s = 0.5, color = "#ffb050", count = 90, height = 3) => {
    const p = new Particles({ count, box: [V(x - s, y, z - s), V(x + s, y + height, z + s)], vel: [0.05, 0.9, 0], jit: [0.25, 0.3, 0.25], size: 0.022, sizeJit: 0.6, color, opacity: 1, mode: "dot", wobble: 0.12, additive: true, seed: Math.round(x * 5 + z + 9), flicker: 0.6 });
    env.group.add(p.mesh); env.tick((T, f) => p.set(T, f)); return p;
  },
  snow: (env: Env, count = 1400) => { const p = new Particles({ count, box: [V(-12, 0, -18), V(12, 10, 6)], vel: [0.25, -0.9, 0.05], jit: [0.2, 0.25, 0.2], size: 0.03, sizeJit: 0.6, near: 1.2, color: "#ffffff", opacity: 0.85, mode: "dot", wobble: 0.3, additive: false, seed: 23 }); env.group.add(p.mesh); env.tick((T, f) => p.set(T, f)); return p; },
  rain: (env: Env, count = 2600) => { const p = new Particles({ count, box: [V(-12, 0, -18), V(12, 11, 6)], vel: [0.6, -13, 0.2], jit: [0.2, 2, 0.2], size: 0.012, color: "#cfe0f0", opacity: 0.5, mode: "streak", streak: 0.5, near: 1.2, additive: false, seed: 29 }); env.group.add(p.mesh); env.tick((T, f) => p.set(T, f)); return p; },
  ash: (env: Env, count = 900, color = "#5a5550") => { const p = new Particles({ count, box: [V(-12, 0, -18), V(12, 10, 6)], vel: [0.5, -0.35, 0.1], jit: [0.3, 0.2, 0.2], size: 0.03, sizeJit: 0.7, near: 1.2, color, opacity: 0.7, mode: "speck", wobble: 0.4, additive: false, seed: 31 }); env.group.add(p.mesh); env.tick((T, f) => p.set(T, f)); return p; },
};

// ---------------------------------------------------------------- characters
/** Where a character stands: either `at` (world position of the feet) or `sx` + `sd` = screen position, which is
 *  easier in a narrow 9:16 frame: sx -1 (left edge) .. 1 (right edge), sd = metres in front of the camera. The spot is
 *  worked out from the shot's mid-point camera and then stays put in the world while the camera moves. */
export type HeroDir = {
  at?: V3; sx?: number; sd?: number; gy?: number; outfit?: WorldOutfit; look?: number; arm?: number; /** the arm stays exactly at `arm`, no sway: for a hand resting on a lever or a rail */ hold?: boolean; tap?: number; expr?: HeroExpr; walk?: number; facing?: "front" | "back";
  pose?: "default" | "crossedArms" | "point" | "handsUp" | "sneak"; comicFx?: "none" | "squiggles" | "spark" | "exclaim"; hatPopY?: number;
  talk?: boolean; scale?: number; mustache?: string; glasses?: boolean; scarf?: [string, string, string]; who?: string; bob?: number;
  design?: HeroDesign;   // a character of its own (reel/characters.ts) instead of one of the stock outfits
};
// The character is designed on a 600 x 1000 canvas, but held props reach well outside it (a raised machete ends near x = 700,
// the general's pointer near x = 770, an umbrella above y = 0), so the sprite gets margins: PADX each side, PADT on top.
const PADX = 200, PADT = 100, HERO_W = 600 + 2 * PADX, HERO_H = 1000 + PADT;
const WIDE_BODY = (() => { const g = new THREE.PlaneGeometry(HERO_W * SU, HERO_H * SU); g.translate(0, (475 + PADT / 2) * SU, 0); return g; })();
/** how many character drawings per second: 12.5 ("on twos") for 25 fps and drafts, every frame for 50/60 fps */
let POSE_HZ = 12.5;
export const setPoseRate = (hz: number) => { POSE_HZ = hz > 0 ? hz : 12.5; };
export class Puppet {
  pool = new Pool(); card: HeroCard; blob: THREE.Mesh;
  constructor(parent: THREE.Object3D, public seed = 1, public base: Partial<HeroDir> = {}) {
    this.card = new HeroCard(parent); this.card.mesh.geometry = WIDE_BODY; this.blob = contactBlob(1.5, 0.5); parent.add(this.blob); this.hide();
  }
  hide() { this.card.mesh.visible = false; this.blob.visible = false; }
  show(d0: HeroDir, cam: THREE.Camera, T: number, light: number, speaking = true) {
    const d = { ...this.base, ...d0 }, k = post().heroK ?? 1.5;
    const tq = Math.round(T * POSE_HZ) / POSE_HZ, blink = blinkAt(T, this.seed * 3 + 1, 0.7 + 0.3 * this.seed);
    const talk = d.talk !== false && speaking; const { vis, amp } = talk ? visemeAt(T) : { vis: "_" as const, amp: 0 };
    const arm = (d.arm ?? 0) * (d.hold ? 1 : 0.86 + 0.14 * Math.sin(tq * 2.3 + this.seed));
    const tap = d.tap ?? ((d.arm ?? 0) > 0.4 && talk ? Math.min(1, amp * 0.9) : 0);
    const look = d.look ?? 0, walk = d.walk ?? 0, pos = v3(d.at ?? [0, 0, 0]); if (d.bob) pos.y += d.bob;
    const key = [d.design ? "c:" + d.design.id : d.outfit, tq, look.toFixed(2), arm.toFixed(2), tap.toFixed(1), walk.toFixed(2), d.expr, blink, vis, d.facing, d.pose, d.comicFx, d.hatPopY ?? 0, d.mustache, d.glasses].join("_");
    this.card.r = this.pool.req(key, Math.round(HERO_W * k), Math.round(HERO_H * k), k, (p) => { p.g.translate(PADX, PADT); drawWorldHero(p, {
      outfit: d.design ? "custom" : d.outfit ?? "jungle", design: d.design, t: tq, walk, look, blink, expr: d.expr ?? "smile", vis, arm, tap, light, scarfDir: look >= 0 ? -1 : 1,
      facing: d.facing, pose: d.pose, comicFx: d.comicFx, hatPopY: d.hatPopY, mustache: d.mustache, glasses: d.glasses, scarf: d.scarf,
    }); });
    const m = this.card.mesh; m.visible = true; this.blob.visible = true;
    m.position.copy(pos); m.rotation.set(0, Math.atan2(cam.position.x - pos.x, cam.position.z - pos.z), 0); m.scale.setScalar(1.06 * (d.scale ?? 1));
    this.blob.position.set(pos.x, pos.y + 0.02, pos.z); this.blob.rotation.set(-Math.PI / 2, 0, m.rotation.y); this.blob.scale.setScalar(d.scale ?? 1);
    this.pool.flush(); this.card.bind();
  }
}
export type Extra = { x: number; y?: number; z: number; outfit?: ToonOutfit | number; kind?: "folk" | "soldier"; mode?: "march" | "stroll" | "stand" | "sit" | "fall"; phase?: number; expr?: ToonExpr; look?: number; wave?: number; tilt?: number; scale?: number; bow?: number; lift?: number };
/** 2D extras: townsfolk / soldiers from kit/toon.ts. put() every frame for each visible extra, then flush(cam). */
export class Crowd {
  pool = new Pool(); actors: Actor[] = []; n = 0; private todo: Extra[] = [];
  constructor(private parent: THREE.Object3D, max = 24) { for (let i = 0; i < max; i++) { const a = new Actor(parent); a.mesh.castShadow = true; this.actors.push(a); } }
  put(e: Extra) { if (this.todo.length < this.actors.length) this.todo.push(e); }
  /** the extras asked for since the last flush, removed without drawing them (used to plan where captions can go) */
  take(): Extra[] { const t = this.todo; this.todo = []; return t; }
  flush(cam: THREE.Camera, T: number, light: number) {
    const k = (post().heroK ?? 1.5) * 0.6;
    this.actors.forEach((a, i) => {
      const e = this.todo[i]; if (!e) { a.mesh.visible = false; return; }
      const o: ToonOutfit = typeof e.outfit === "object" ? e.outfit : e.kind === "soldier" ? soldier(e.outfit ?? i) : townsfolk(e.outfit ?? i);
      const ph = Math.round((e.phase ?? 0) * 12) / 12, okey = typeof e.outfit === "object" ? JSON.stringify(e.outfit).length + (e.outfit.jacket ?? "") : `${e.kind ?? "folk"}${e.outfit ?? i}`;
      const key = [okey, e.mode ?? "stand", ph, e.expr, (e.look ?? 0).toFixed(1), (e.wave ?? -1).toFixed(1), Math.round((e.tilt ?? 0) / 4), (e.bow ?? 0).toFixed(1), blinkAt(T, i + 2) > 0.5 ? 1 : 0].join("_");
      a.r = this.pool.req(key, Math.round(600 * k), Math.round(1000 * k), k, (p) => bodyFront(p, o, { mode: e.mode ?? "stand", phase: ph, expr: e.expr ?? "neutral", look: e.look ?? 0, wave: e.wave, tilt: e.tilt ?? 0, blink: blinkAt(T, i + 2) > 0.5, light, seed: (i % 7) + 1, bow: e.bow ?? 0, lift: e.lift }));
      a.mesh.visible = true; a.mesh.position.set(e.x, e.y ?? 0, e.z); a.mesh.rotation.set(0, Math.atan2(cam.position.x - e.x, cam.position.z - e.z), 0); a.mesh.scale.setScalar(e.scale ?? 1);
    });
    this.pool.flush(); this.actors.forEach((a, i) => { if (this.todo[i]) a.bind(); }); this.todo = [];
  }
}

// ---------------------------------------------------------------- camera moves
export type Ctx = { t: number; u: number; T: number; dur: number };
export type CamShot = { pos: V3; look: V3; fov?: number; roll?: number };
export type CamFn = (c: Ctx) => CamShot;
export const cam = {
  /** dolly from one position to another while looking at a point (or sliding the look point) */
  push: (from: V3, to: V3, look: V3, look2?: V3, fov = 40, fov2?: number): CamFn => (c) => { const k = smoother(c.u); return { pos: mix3(from, to, k), look: mix3(look, look2 ?? look, k), fov: lerp(fov, fov2 ?? fov, k) }; },
  /** circle around a centre: radius, start/end angle in degrees (0 = camera at +z looking to -z), camera height */
  orbit: (center: V3, r: number, a0: number, a1: number, h: number, fov = 40, r2?: number, h2?: number): CamFn => (c) => { const k = smoother(c.u), a = (lerp(a0, a1, k) * Math.PI) / 180, rr = lerp(r, r2 ?? r, k); return { pos: [center[0] + Math.sin(a) * rr, lerp(h, h2 ?? h, k), center[2] + Math.cos(a) * rr], look: center, fov }; },
  /** rise (or sink) while keeping the subject framed */
  crane: (x: number, z: number, y0: number, y1: number, look: V3, fov = 40, z1?: number): CamFn => (c) => { const k = smoother(c.u); return { pos: [x, lerp(y0, y1, k), lerp(z, z1 ?? z, k)], look, fov }; },
  /** several camera keys in a row inside one shot: [[u0, fn], [u1, fn], ...] */
  seq: (...parts: [number, CamFn][]): CamFn => (c) => { let i = 0; while (i + 1 < parts.length && c.u >= parts[i + 1][0]) i++; const u0 = parts[i][0], u1 = i + 1 < parts.length ? parts[i + 1][0] : 1; return parts[i][1]({ ...c, u: clamp01((c.u - u0) / Math.max(1e-4, u1 - u0)) }); },
};

/** Camera set-ups that work in 9:16 when the set follows the stage convention:
 *    hero zone   |x| < 1.5, z 0..6     keep it empty: the narrator stands here (hero: { sx, sd })
 *    subject     around [0, y, -6..-14] the thing the shot is about, up to ~9 m tall
 *    backdrop    z < -16               houses, hills, trees
 *  Every one of them keeps moving for the whole shot. */
export const view = {
  /** hero on one side, subject behind: side = 1 puts the camera right of centre (hero then goes sx -0.5) */
  two: (side = 1, lookY = 2.4, dist = 9.5, z = -6, fov = 42): CamFn => cam.push([side * 1.1, 1.65, dist], [side * 0.5, 1.7, dist - 1.3], [0, lookY, z], undefined, fov),
  /** everything in view */
  wide: (lookY = 3, dist = 15, h = 2.4, z = -8, fov = 46): CamFn => cam.push([0.8, h, dist], [-0.4, h + 0.4, dist - 1.8], [0, lookY, z], undefined, fov),
  /** low camera looking up at something tall */
  low: (lookY = 6, dist = 9, z = -9, fov = 48): CamFn => cam.push([1.0, 1.25, dist], [0.2, 1.35, dist - 1.2], [0, lookY, z], undefined, fov),
  /** high camera looking down (maps, crowds, flood, patterns) */
  top: (h = 15, z = -8, back = 6): CamFn => cam.push([0, h, back], [0, h + 2.5, back + 1], [0, 0, z], undefined, 44),
  /** move in on one prop at p from `dist` metres */
  on: (p: V3, dist = 5, h = 1.6, side = 0.5, fov = 40): CamFn => cam.push([p[0] + side * dist * 0.55, h, p[2] + dist], [p[0] + side * dist * 0.3, h + 0.05, p[2] + dist * 0.76], p, undefined, fov),
  /** slow arc around a subject */
  arc: (p: V3, r = 9, a0 = -22, a1 = 18, h = 2, fov = 42): CamFn => cam.orbit(p, r, a0, a1, h, fov),
  /** the narrator talking to camera (hero: { sx: 0, sd: 3.6 }) */
  talk: (lookY = 1.6, z = 0): CamFn => cam.push([0.2, 1.7, z + 7.2], [0, 1.7, z + 6.2], [0, lookY, z]),
};
/** two rows of houses facing each other along z: a street to look down. Returns the houses (left row, then right). */
export function avenue(env: Env, o: { half?: number; z0?: number; z1?: number; palette?: string[]; lit?: number; seed?: number; minH?: number; maxH?: number; flat?: boolean } = {}) {
  const pal = o.palette ?? ["#e2c7a4", "#cfa88a", "#d8d2c0", "#c9b08e", "#b7c0c4"], roofs = ["#9a4a36", "#6f4a3a", "#5a6470", "#8a5a40"], out: THREE.Group[] = [];
  for (const side of [-1, 1]) { let z = o.z0 ?? 6; for (let i = 0; z > (o.z1 ?? -30); i++) {
    const s = (o.seed ?? 1) * 17 + i + (side > 0 ? 50 : 0), w = 4 + 2.5 * hash(s, 1), h = lerp(o.minH ?? 4, o.maxH ?? 8, hash(s, 2));
    out.push(env.add(house(w, h, 5, { wall: pal[s % pal.length], roof: roofs[s % roofs.length], lit: o.lit ?? 0, seed: s, flat: o.flat }), side * ((o.half ?? 7) + 2.5), 0, z - w / 2, -side * Math.PI / 2)); z -= w + 0.3; } }
  return out;
}

// ---------------------------------------------------------------- the reel
export type ShotDef = {
  cue: string; set: string; cam: CamFn;
  hero?: HeroDir | ((c: Ctx) => HeroDir | null) | null;
  cast?: (c: Ctx) => HeroDir[];
  act?: (c: Ctx, cam: THREE.PerspectiveCamera) => void;
  focus?: V3 | ((c: Ctx) => V3); cInf?: number; shake?: (c: Ctx) => number;
};
export type Label = { cue: string; text: string; sub?: string; dt?: number; dur?: number; style?: "chip" | "big"; t0?: number; t1?: number };
export type ReelData = { duration: number; cues: { name: string; t: number }[] };
export type ReelDef = { id: string; title: string; outfit: WorldOutfit; hero?: Partial<HeroDir>; build: (R: Reel) => void };
const DATA: Record<string, ReelData> = {};
export const setReelData = (id: string, d: ReelData) => { DATA[id] = d; };
export const getReelData = (id: string): ReelData | undefined => DATA[id];

export class Reel {
  root = new THREE.Group(); sets: Record<string, Env> = {}; shots: ShotDef[] = []; labels: Label[] = []; cast: Record<string, Puppet> = {};
  hero: Puppet; crowd: Crowd | null = null; private always: ((T: number) => void)[] = [];
  constructor(public def: ReelDef) { this.hero = new Puppet(this.root, 1, { outfit: def.outfit, ...def.hero }); }
  set<T extends Env>(name: string, env: T): T { env.name = name; this.sets[name] = env; this.root.add(env.group); return env; }
  shot(cue: string, set: string, s: Omit<ShotDef, "cue" | "set">) { this.shots.push({ cue, set, ...s }); }
  label(cue: string, text: string, sub?: string, o: Partial<Label> = {}) { this.labels.push({ cue, text, sub, ...o }); }
  /** an extra hero-style character (a historical figure, a rival): give it its own look, then return it from shot.cast with who: name */
  actor(name: string, look: Partial<HeroDir>) { this.cast[name] = new Puppet(this.root, Object.keys(this.cast).length + 2, look); return name; }
  extras(max = 24) { this.crowd = this.crowd ?? new Crowd(this.root, max); return this.crowd; }
  every(fn: (T: number) => void) { this.always.push(fn); }
  runAlways(T: number) { this.always.forEach((f) => f(T)); }
}

const tmpL = new THREE.Vector3(), ndc = new THREE.Vector3();
const ASPECT = 9 / 16;
/** resolve sx / sd into a world position using the shot's mid-point camera */
function stand(d: HeroDir, s: ShotDef, c: Ctx): HeroDir {
  if (d.at) return d;
  const k = s.cam({ ...c, u: 0.5, t: c.dur * 0.5, T: c.T - c.t + c.dur * 0.5 });
  const fx = k.look[0] - k.pos[0], fz = k.look[2] - k.pos[2], L = Math.hypot(fx, fz) || 1, sd = d.sd ?? 6;
  const hw = sd * Math.tan((((k.fov ?? 40) * Math.PI) / 180) / 2) * ASPECT * (d.sx ?? 0);
  return { ...d, at: [k.pos[0] + (fx / L) * sd - (fz / L) * hw, d.gy ?? 0, k.pos[2] + (fz / L) * sd + (fx / L) * hw] };
}
const warned = new Set<string>();
function frameCheck(id: string, who: string, d: HeroDir, camera: THREE.PerspectiveCamera, cue: string) {
  const a = d.at!, sc = d.scale ?? 1;
  ndc.set(a[0], a[1] + 1.75 * sc, a[2]).project(camera); const hx = ndc.x, hy = ndc.y, hz = ndc.z;
  ndc.set(a[0], a[1], a[2]).project(camera);
  const bad = hz > 1 ? "behind the camera" : Math.abs(hx) > 0.86 ? `head off the ${hx < 0 ? "left" : "right"} edge (x ${hx.toFixed(2)})` : hy > 0.92 ? "head above the frame" : hy < -0.4 ? "head under the captions (move back or lower the camera aim)" : "";
  const key = `${cue}|${who}`;
  if (bad && !warned.has(key)) { warned.add(key); console.warn(`reel "${id}" shot "${cue}": ${who} ${bad}`); }
}
/** where the captions go in one shot: centre (fractions of the frame), largest width, and whether two lines are allowed */
export type Hit = { cue: string; t: number; who: string; overlap: number; what: string };
export type CapSlot = { cx: number; cy: number; w: number; two: boolean };
// tried in this order: the usual low centre line first, then beside a head at the same height, then one step higher, and so on
const CAP_SLOTS: CapSlot[] = [0.745, 0.655, 0.565, 0.475, 0.4].flatMap((cy) => [{ cx: 0.5, cy, w: 0.86, two: false }, { cx: 0.67, cy, w: 0.58, two: true }, { cx: 0.33, cy, w: 0.58, two: true }, { cx: 0.72, cy, w: 0.5, two: true }, { cx: 0.28, cy, w: 0.5, two: true }]);
type Box = [number, number, number, number]; // x0, y0, x1, y1 as fractions of the frame, y down
const probe = new THREE.PerspectiveCamera(40, ASPECT, 0.12, 900), pv = new THREE.Vector3();
/** screen rectangle of a head: centre x/z, top and bottom height, half width (m); null when it is out of frame */
function headRect(x: number, yTop: number, yBot: number, z: number, half: number): Box | null {
  pv.set(x, (yTop + yBot) / 2, z).applyMatrix4(probe.matrixWorldInverse);
  const depth = -pv.z; if (depth < 0.3) return null;
  const hh = Math.tan((probe.fov * Math.PI) / 360) * depth, hw = hh * ASPECT;
  const cx = 0.5 + pv.x / hw / 2, cy = 0.5 - pv.y / hh / 2, rx = half / hw / 2, ry = (yTop - yBot) / 2 / hh / 2;
  if (cx + rx < 0 || cx - rx > 1 || cy + ry < 0 || cy - ry > 1) return null;
  return [cx - rx, cy - ry, cx + rx, cy + ry];
}
export function makeReelWorld(def: ReelDef): World & { labels: Label[]; duration: number; shotTimes: number[]; capSlot: (T: number) => CapSlot; collide: () => Hit[] } {
  const data = DATA[def.id];
  if (!data) throw new Error(`reel "${def.id}": no cues loaded (run tools/reel_voice.py, then setReelData)`);
  const R = new Reel(def); def.build(R);
  const cueT = new Map(data.cues.map((c) => [c.name, c.t]));
  const missing = R.shots.filter((s) => !cueT.has(s.cue)).map((s) => s.cue);
  if (missing.length) throw new Error(`reel "${def.id}": shots use cues the script does not have: ${missing.join(", ")}`);
  const shots = R.shots.map((s) => ({ s, t0: cueT.get(s.cue)! })).sort((a, b) => a.t0 - b.t0);
  const used = new Set(R.shots.map((s) => s.cue));
  const unused = data.cues.filter((c) => !used.has(c.name)).map((c) => c.name);
  if (unused.length) console.warn(`reel "${def.id}": script cues without a shot: ${unused.join(", ")}`);
  for (const s of shots) if (!R.sets[s.s.set]) throw new Error(`reel "${def.id}": shot "${s.s.cue}" uses unknown set "${s.s.set}"`);
  // a label never outlives its shot: it ends when the next shot starts
  const labels = R.labels.filter((l) => cueT.has(l.cue)).map((l) => { const c0 = cueT.get(l.cue)!, t0 = c0 + (l.dt ?? 0.15), nx = shots.find((s) => s.t0 > c0 + 0.01)?.t0 ?? data.duration; return { ...l, t0, t1: Math.min(t0 + (l.dur ?? 2.6), nx - 0.05) }; });
  const fog = new THREE.Fog("#000000", 10, 100);
  const focus = new THREE.Vector3();
  const shotAt = (T: number) => { let i = 0; while (i + 1 < shots.length && T >= shots[i + 1].t0) i++; return i; };
  const shotEnd = (i: number) => (i + 1 < shots.length ? shots[i + 1].t0 : data.duration);
  /** every head (narrator, cast, extras) of shot i at time T, as screen rectangles; nothing is drawn */
  const headsAt = (i: number, T: number): Box[] => {
    const { s, t0 } = shots[i], dur = Math.max(0.1, shotEnd(i) - t0), c: Ctx = { t: T - t0, dur, u: clamp01((T - t0) / dur), T }, out: Box[] = [];
    const k = s.cam(c); probe.fov = k.fov ?? 40; probe.aspect = ASPECT; probe.updateProjectionMatrix();
    probe.position.set(k.pos[0], k.pos[1], k.pos[2]); probe.up.set(0, 1, 0); probe.lookAt(k.look[0], k.look[1], k.look[2]); probe.updateMatrixWorld();
    const add = (d0: HeroDir | null | undefined) => { if (!d0) return; const d = stand(d0, s, c), a = d.at!, sc = 1.06 * (d.scale ?? 1), b = headRect(a[0], a[1] + 1.78 * sc, a[1] + 1.14 * sc, a[2], 0.28 * sc); if (b) out.push(b); };
    add(typeof s.hero === "function" ? s.hero(c) : s.hero);
    if (s.cast) s.cast(c).forEach(add);
    if (R.crowd && s.act) {
      const env = R.sets[s.set];
      try { if (env.reset) env.reset(T); s.act(c, probe); } catch (e) { const key = `cap|${s.cue}`; if (!warned.has(key)) { warned.add(key); console.warn(`reel "${def.id}" shot "${s.cue}": extras not counted when placing captions (${(e as Error).message})`); } }
      for (const e of R.crowd.take()) { if (e.mode === "fall") continue; const sc = e.scale ?? 1, y = e.y ?? 0, hc = e.mode === "sit" ? 0.98 : 1.5, b = headRect(e.x, y + (hc + 0.3) * sc, y + (hc - 0.24) * sc, e.z, 0.21 * sc); if (b) out.push(b); }
    }
    return out;
  };
  /** Characters standing in the same space as an object (a table, a crate, a wall). Nothing is drawn: each character is a flat card facing the
   *  camera, so the test is "does the card's footprint, a line across the camera's view, cross the object's box on the ground plan". */
  const cbox = new THREE.Box3(), csize = new THREE.Vector3(), cright = new THREE.Vector3();
  const collideAt = (i: number, T: number): Hit[] => {
    const { s, t0 } = shots[i], dur = Math.max(0.1, shotEnd(i) - t0), c: Ctx = { t: T - t0, dur, u: clamp01((T - t0) / dur), T }, out: Hit[] = [];
    const k = s.cam(c); probe.fov = k.fov ?? 40; probe.aspect = ASPECT; probe.updateProjectionMatrix();
    probe.position.set(k.pos[0], k.pos[1], k.pos[2]); probe.up.set(0, 1, 0); probe.lookAt(k.look[0], k.look[1], k.look[2]); probe.updateMatrixWorld();
    cright.setFromMatrixColumn(probe.matrixWorld, 0); cright.y = 0; if (cright.lengthSq() < 1e-6) cright.set(1, 0, 0); cright.normalize();
    const people: { who: string; x: number; y: number; z: number; half: number; h: number }[] = [];
    const add = (who: string, d0: HeroDir | null | undefined) => { if (!d0) return; const d = stand(d0, s, c), a = d.at!, sc = 1.06 * (d.scale ?? 1); people.push({ who, x: a[0], y: a[1], z: a[2], half: 0.3 * sc, h: 1.8 * sc }); };
    add("narrator", typeof s.hero === "function" ? s.hero(c) : s.hero);
    if (s.cast) s.cast(c).forEach((d) => add(d.who ?? "cast", d));
    const env = R.sets[s.set];
    try { if (env.reset) env.reset(T); if (s.act) s.act(c, probe); } catch { /* reported by the caption planner */ }
    if (R.crowd) for (const e of R.crowd.take()) { if (e.mode === "fall") continue; const sc = e.scale ?? 1; people.push({ who: e.mode === "sit" ? "extra (sitting)" : "extra", x: e.x, y: e.y ?? 0, z: e.z, half: 0.2 * sc, h: 1.6 * sc }); }
    if (!people.length) return out;
    env.group.updateMatrixWorld(true); let seen = 0;
    env.group.traverse((o) => {
      const m = o as THREE.Mesh & { isInstancedMesh?: boolean };
      if (!m.isMesh || m.isInstancedMesh || !m.geometry) return;
      for (let q: THREE.Object3D | null = m; q && q !== env.group; q = q.parent) if (!q.visible) return;   // the set itself is hidden while another set is on screen
      const mm = m.material as THREE.Material & { opacity?: number; transparent?: boolean };
      if (mm && mm.transparent && (mm.opacity ?? 1) < 0.5) return;                       // glows, beams, haze
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      cbox.copy(m.geometry.boundingBox!).applyMatrix4(m.matrixWorld); cbox.getSize(csize);
      if (csize.x > 16 || csize.z > 16 || csize.y > 30) return;                          // ground, room shells, backdrops, sky
      seen++;
      for (const p of people) {
        if (cbox.max.y < p.y + 0.3 || cbox.min.y > p.y + p.h * 0.85) continue;           // under the feet (floor, rug, platform) or above the head
        // clip the footprint segment P - half*right .. P + half*right against the box on the ground plan
        let u0 = -p.half, u1 = p.half; let ok = true;
        for (const [o0, d0, lo, hi] of [[p.x, cright.x, cbox.min.x, cbox.max.x], [p.z, cright.z, cbox.min.z, cbox.max.z]] as [number, number, number, number][]) {
          if (Math.abs(d0) < 1e-6) { if (o0 < lo || o0 > hi) { ok = false; break; } continue; }
          let a = (lo - o0) / d0, b = (hi - o0) / d0; if (a > b) [a, b] = [b, a];
          u0 = Math.max(u0, a); u1 = Math.min(u1, b); if (u0 >= u1) { ok = false; break; }
        }
        if (!ok || u1 - u0 < 0.06) continue;
        let name = ""; for (let q: THREE.Object3D | null = m; q && !name; q = q.parent) name = q.name;
        out.push({ cue: s.cue, t: Number(T.toFixed(2)), who: p.who, overlap: Number((u1 - u0).toFixed(2)), what: `${name || "object"} ${csize.x.toFixed(1)}x${csize.y.toFixed(1)}x${csize.z.toFixed(1)} m at (${((cbox.min.x + cbox.max.x) / 2).toFixed(1)}, ${((cbox.min.z + cbox.max.z) / 2).toFixed(1)}), top ${cbox.max.y.toFixed(2)} m` });
      }
    });
    if ((globalThis as { __colDebug?: boolean }).__colDebug) console.warn(`col ${s.cue} t=${T.toFixed(1)}: ${people.length} people, ${seen} objects tested, ${out.length} hits; first person at (${people[0].x.toFixed(1)}, ${people[0].z.toFixed(1)})`);
    return out;
  };
  const collide = (): Hit[] => {
    const best = new Map<string, Hit>();
    shots.forEach((sh, i) => { for (const u of [0.12, 0.5, 0.88]) { let hits: Hit[] = []; try { hits = collideAt(i, sh.t0 + u * (shotEnd(i) - sh.t0)); } catch (e) { const key = `col|${i}`; if (!warned.has(key)) { warned.add(key); console.warn(`reel "${def.id}" shot "${sh.s.cue}": overlap check failed (${(e as Error).message})`); } } for (const h of hits) { const key = `${h.cue}|${h.who}|${h.what}`, old = best.get(key); if (!old || h.overlap > old.overlap) best.set(key, h); } } });
    return [...best.values()].sort((a, b) => a.t - b.t);
  };
  const slots = new Map<number, CapSlot>();
  /** one caption position for the whole shot, chosen so that it covers no head at any of 7 moments spread over the shot */
  const slotFor = (i: number): CapSlot => {
    const got = slots.get(i); if (got) return got;
    const t0 = shots[i].t0, t1 = shotEnd(i), heads: Box[] = [], M = 0.014;
    for (let n = 0; n < 7; n++) { try { heads.push(...headsAt(i, t0 + ((n + 0.5) / 7) * (t1 - t0))); } catch (e) { const key = `cap2|${i}`; if (!warned.has(key)) { warned.add(key); console.warn(`reel "${def.id}" shot ${i}: caption planning failed (${(e as Error).message})`); } } }
    let best = CAP_SLOTS[0], cost0 = Infinity;
    for (const sl of CAP_SLOTS) {
      const hb = sl.two ? 0.064 : 0.036, x0 = sl.cx - sl.w / 2, x1 = sl.cx + sl.w / 2, y0 = sl.cy - hb, y1 = sl.cy + hb; let cost = 0;
      for (const b of heads) { const ox = Math.min(x1, b[2] + M) - Math.max(x0, b[0] - M), oy = Math.min(y1, b[3] + M) - Math.max(y0, b[1] - M); if (ox > 0 && oy > 0) cost += ox * oy; }
      if (cost < cost0 - 1e-9) { best = sl; cost0 = cost; }
      if (cost === 0) break;
    }
    slots.set(i, best); return best;
  };
  const w: World & { labels: Label[]; duration: number; shotTimes: number[]; capSlot: (T: number) => CapSlot; collide: () => Hit[] } = {
    root: R.root, fog, bloom: { intensity: 0.75, threshold: 0.8, radius: 0.62 }, exposure: 1, labels, duration: data.duration, shotTimes: shots.map((s) => s.t0),
    capSlot: (T: number) => slotFor(shotAt(T)),
    collide,
    update(T, camera) {
      const i = shotAt(T);
      slotFor(i); // plan the captions before the real frame is set up: planning runs the shot at other moments
      const { s, t0 } = shots[i], t1 = shotEnd(i);
      const c: Ctx = { t: T - t0, dur: Math.max(0.1, t1 - t0), u: clamp01((T - t0) / Math.max(0.1, t1 - t0)), T };
      const env = R.sets[s.set];
      for (const k in R.sets) R.sets[k].group.visible = R.sets[k] === env;
      fog.color.set(env.fog[0]); fog.near = env.fog[1]; fog.far = env.fog[2]; w.exposure = env.exposure;
      const g = env.char;
      CHAR.uCharTint.value.set(g.tint[0], g.tint[1], g.tint[2]); CHAR.uCharShade.value = g.shade; CHAR.uGrad.value = 0.06; CHAR.uBodyGrad.value = 0.14;
      RIM.uRimL.value.set(g.rimL[0], g.rimL[1], g.rimL[2]); RIM.uRimR.value.set(g.rimR[0], g.rimR[1], g.rimR[2]); RIM.uRimW.value = 1;
      RIM.uTopTint.value.set(g.top[0], g.top[1], g.top[2]); RIM.uBotTint.value.set(g.bot[0], g.bot[1], g.bot[2]);
      const k = s.cam(c), shake = s.shake ? s.shake(c) : 0;
      camera.fov = k.fov ?? 40; camera.near = 0.12; camera.far = 900; camera.updateProjectionMatrix();
      camera.position.set(k.pos[0] + 0.03 * Math.sin(T * 0.7) + shake * (hash(Math.floor(T * 25), 1) - 0.5), k.pos[1] + 0.02 * Math.sin(T * 1.1 + 1) + shake * (hash(Math.floor(T * 25), 2) - 0.5), k.pos[2] + 0.02 * Math.sin(T * 0.5 + 2));
      camera.up.set(0, 1, 0); camera.lookAt(k.look[0], k.look[1], k.look[2]); if (k.roll) camera.rotateZ(k.roll);
      camera.updateMatrixWorld();
      for (const fn of env.ticks) fn(T, fog);
      R.runAlways(T);
      if (env.reset) env.reset(T);
      if (s.act) s.act(c, camera);
      const h0 = typeof s.hero === "function" ? s.hero(c) : s.hero;
      if (h0) { const h = stand(h0, s, c); R.hero.show(h, camera, T, env.light, true); focus.set(h.at![0], h.at![1] + 1.5, h.at![2]); frameCheck(def.id, "hero", h, camera, s.cue); }
      else { R.hero.hide(); focus.set(k.look[0], k.look[1], k.look[2]); }
      const others = s.cast ? s.cast(c) : [];
      for (const name in R.cast) {
        const d0 = others.find((o) => o.who === name);
        if (d0) { const d = stand(d0, s, c); R.cast[name].show(d, camera, T, env.light, false); frameCheck(def.id, name, d, camera, s.cue); } else R.cast[name].hide();
      }
      if (R.crowd) R.crowd.flush(camera, T, env.light);
      if (s.focus) { const f = typeof s.focus === "function" ? s.focus(c) : s.focus; focus.set(f[0], f[1], f[2]); }
      tmpL.copy(focus);
      return { focus: tmpL, cInf: s.cInf ?? 7 };
    },
  };
  return w;
}

// ---------------------------------------------------------------- more props (shared by several reels)
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
/** many copies of one small shape merged into a single mesh without ink lines: wheat, grass tufts, pebbles, rubble.
 *  place(i) -> [x, y, z, yaw, scale, scaleY?] */
export function scatterMesh(geo: THREE.BufferGeometry, m: THREE.Material, count: number, place: (i: number) => [number, number, number, number, number, number?]) {
  const parts: THREE.BufferGeometry[] = [], o = new THREE.Object3D();
  for (let i = 0; i < count; i++) { const [x, y, z, yaw, s, sy] = place(i); o.position.set(x, y, z); o.rotation.set(0, yaw, 0); o.scale.set(s, sy ?? s, s); o.updateMatrix(); const g = geo.clone(); g.applyMatrix4(o.matrix); parts.push(g); }
  const mesh = new THREE.Mesh(mergeGeometries(parts), m); mesh.receiveShadow = true; mesh.castShadow = false; mesh.layers.set(NOINK); return mesh;
}
/** toy lorry / car. kind "truck" (flatbed), "car" (1960s saloon), "van" */
export function truck(body = "#5a6a4a", kind: "truck" | "car" | "van" = "truck") {
  const tyre = () => noInk(torus(0.3, 0.13, mat("#1c1c1c"), 14));
  const g = new THREE.Group(), bm = mat(body, { rough: 0.5, metal: 0.2 });
  if (kind === "truck") { g.add(at(block(2.6, 0.5, 1.6, mat("#7a5a34")), -0.6, 0.45, 0), at(block(1.2, 1.3, 1.6, bm), 1.4, 0.45, 0), at(box(0.06, 0.6, 1.3, mat("#9fc8e0", { rough: 0.1 })), 2.02, 1.4, 0)); for (const x of [-1.2, 1.4]) for (const z of [-0.8, 0.8]) g.add(at(tyre(), x, 0.42, z)); }
  else { const L = kind === "van" ? 3.6 : 3.4; g.add(at(block(L, 0.7, 1.5, bm), 0, 0.35, 0), at(block(kind === "van" ? 2.6 : 1.7, 0.6, 1.36, bm), kind === "van" ? -0.3 : -0.1, 1.05, 0), at(box(kind === "van" ? 2.5 : 1.6, 0.4, 1.4, mat("#9fc8e0", { rough: 0.1 })), kind === "van" ? -0.3 : -0.1, 1.38, 0));
    for (const x of [-1.05, 1.05]) for (const z of [-0.75, 0.75]) g.add(at(tyre(), x, 0.36, z)); g.add(at(noInk(sph(0.1, glowMat("#fff2c0", 2.4), 8)), L / 2, 0.75, 0.5), at(noInk(sph(0.1, glowMat("#fff2c0", 2.4), 8)), L / 2, 0.75, -0.5)); }
  return sh(g);
}
/** post-and-rail fence from a to b */
export function fence(a: THREE.Vector3, b: THREE.Vector3, h = 1.1, color = "#8a6a48", gapAt = -1) {
  const g = new THREE.Group(), m = mat(color), n = Math.max(2, Math.round(a.distanceTo(b) / 2));
  for (let i = 0; i <= n; i++) { const p = a.clone().lerp(b, i / n); g.add(at(post3(0.07, h, m, 6), p.x, p.y, p.z)); if (i < n && i !== gapAt) for (const y of [h * 0.45, h * 0.85]) { const q = a.clone().lerp(b, (i + 1) / n); g.add(bar(V(p.x, p.y + y, p.z), V(q.x, q.y + y, q.z), 0.035, m, 5)); } }
  return sh(g);
}
/** toy bird: "emu" (tall runner), "pigeon", "vulture" (wings spread). legs / neck / wings are returned for animation. */
export function bird(kind: "emu" | "pigeon" | "vulture" = "emu", color?: string) {
  const g = new THREE.Group(), legs: THREE.Group[] = [], wings: THREE.Mesh[] = [];
  const c = color ?? (kind === "emu" ? "#6e5a48" : kind === "pigeon" ? "#8a8e9a" : "#2c2826"), m = mat(c, { rough: 0.95 });
  const S = kind === "emu" ? 1 : kind === "pigeon" ? 0.22 : 0.6, legL = kind === "emu" ? 0.95 : 0.35;
  const body = sph(0.5, m, 16); body.scale.set(1.25, 0.9, 0.85); body.position.y = legL + 0.38; g.add(body);
  const neck = new THREE.Group(); neck.position.set(0.5, legL + 0.6, 0);
  const nL = kind === "emu" ? 0.95 : 0.3; const nk = cyl(0.07, 0.11, nL, mat(kind === "emu" ? "#5a6a78" : c), 8); nk.position.y = nL / 2; neck.add(nk);
  const head = sph(kind === "emu" ? 0.15 : 0.2, mat(kind === "vulture" ? "#c86a5a" : kind === "emu" ? "#4a5560" : c), 12); head.position.y = nL + 0.08; neck.add(head);
  const beak = cone(0.06, 0.26, mat(kind === "pigeon" ? "#d8a070" : "#3a3028"), 8); beak.rotation.z = -Math.PI / 2; beak.position.set(0.2, nL + 0.06, 0); neck.add(beak);
  for (const z of [-0.09, 0.09]) neck.add(at(noInk(sph(0.03, mat("#101010"), 6)), 0.08, nL + 0.13, z));
  neck.rotation.z = -0.25; g.add(neck);
  g.add(at(cone(0.3, 0.6, m, 8), -0.75, legL + 0.3, 0)); (g.children[g.children.length - 1] as THREE.Mesh).rotation.z = 2.0;
  for (const z of [-0.2, 0.2]) { const piv = new THREE.Group(); piv.position.set(0, legL, z); const l = cyl(0.045, 0.035, legL, mat("#5a4a3a"), 6); l.position.y = -legL / 2; piv.add(l, at(box(0.22, 0.04, 0.12, mat("#5a4a3a")), 0.07, -legL, 0)); g.add(piv); legs.push(piv); }
  if (kind !== "emu") for (const s of [-1, 1]) { const w = box(0.55, 0.05, kind === "vulture" ? 1.7 : 0.9, m); w.geometry.translate(0, 0, (kind === "vulture" ? 0.85 : 0.45)); w.position.set(0, legL + 0.5, 0); w.scale.z = s; g.add(w); wings.push(w); }
  g.scale.setScalar(S);
  return Object.assign(sh(g), { legs, neck, wings });
}
export const strut = (b: { legs: THREE.Group[]; neck: THREE.Group }, T: number, speed = 10, peck = 0) => { b.legs.forEach((l, i) => { l.rotation.z = 0.7 * Math.sin(T * speed + i * Math.PI); }); b.neck.rotation.z = -0.25 - peck * (0.9 + 0.3 * Math.sin(T * 6)) + 0.08 * Math.sin(T * speed); };
/** under the sea: blue-green haze all round, sandy floor, drifting bubbles and motes. Fog is short, so keep subjects within ~25 m. */
export function underwater(o: { color?: string; floor?: string; far?: number; deep?: boolean } = {}): Env {
  const col = o.color ?? (o.deep ? "#062a44" : "#0e5a78");
  const e = makeEnv({ sky: "indoorDark", ground: "sand", groundColor: o.floor ?? "#6f9aa0", fog: [col, 3, o.far ?? 34], dust: false, fogCards: false, exposure: 1.25 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), new THREE.MeshBasicMaterial({ color: col, side: THREE.BackSide, fog: false })); dome.layers.set(NOINK); e.group.add(dome);
  e.hemi.color.set("#9fe0f0"); e.hemi.groundColor.set("#1a4a5a"); e.hemi.intensity = 1.1; e.sun.color.set("#bff0ff"); e.sun.intensity = 2.2;
  const bub = new Particles({ count: 260, box: [V(-10, 0, -22), V(10, 12, 6)], vel: [0.05, 0.7, 0], jit: [0.1, 0.3, 0.1], size: 0.035, sizeJit: 0.7, near: 1.2, color: "#dff6ff", opacity: 0.55, mode: "ring", wobble: 0.25, additive: true, seed: 71 });
  const motes = new Particles({ count: 500, box: [V(-10, 0, -22), V(10, 10, 6)], vel: [0.12, 0.02, 0.04], jit: [0.05, 0.04, 0.04], size: 0.014, sizeJit: 0.5, near: 1.2, color: "#cfefff", opacity: 0.5, mode: "dot", wobble: 0.2, additive: true, seed: 73 });
  e.group.add(bub.mesh, motes.mesh); e.tick((T, f) => { bub.set(T, f); motes.set(T, f); });
  e.char = { tint: [0.82, 0.98, 1.08], shade: 0.76, rimL: [0.1, 0.3, 0.4], rimR: [0.1, 0.26, 0.34], top: [0.95, 1.05, 1.1], bot: [0.78, 0.9, 0.96] };
  return e;
}
/** small fish (or a shark with shark = true); tail is returned for swimming */
export function fish(len = 0.5, color = "#f0a040", shark = false) {
  const m = mat(color, { rough: 0.5 }), g = new THREE.Group();
  const body = sph(0.5, m, 16); body.scale.set(len, len * (shark ? 0.24 : 0.36), len * (shark ? 0.22 : 0.16)); g.add(body);
  const tail = new THREE.Group(); tail.position.x = -len * 0.46; const tf = cone(len * 0.16, len * 0.3, m, 4); tf.rotation.z = -Math.PI / 2; tf.scale.z = 0.25; tf.position.x = -len * 0.12; tail.add(tf); g.add(tail);
  if (shark) { const df = cone(len * 0.09, len * 0.22, m, 4); df.scale.z = 0.3; df.position.set(0, len * 0.2, 0); df.rotation.z = -0.3; g.add(df); for (const s of [-1, 1]) { const pf = cone(len * 0.07, len * 0.24, m, 4); pf.scale.y = 0.3; pf.rotation.x = s * 1.2; pf.position.set(len * 0.12, -len * 0.05, s * len * 0.16); g.add(pf); } const belly = sph(0.5, mat("#e8ecf0"), 12); belly.scale.set(len * 0.92, len * 0.16, len * 0.2); belly.position.y = -len * 0.045; g.add(belly); }
  for (const s of [-1, 1]) g.add(at(noInk(sph(len * 0.025, mat("#101010"), 6)), len * 0.36, len * 0.04, s * len * (shark ? 0.09 : 0.065)));
  return Object.assign(sh(g), { tail });
}
/** outer space with a small floating rock for the narrator to stand on (hero zone: around [0, 0, 3]); subjects go at z < -4 */
export function spaceEnv(o: { platform?: boolean; exposure?: number; sunDir?: V3 } = {}): Env {
  const e = makeEnv({ sky: "space", exposure: o.exposure ?? 1.15, sunDir: o.sunDir, dust: false });
  if (o.platform ?? true) { const r = blob(3.2, mat("#6a6470", { flat: true, rough: 1 }), 1); r.scale.set(1, 0.36, 1); e.add(r, 0, -1.2, 3.2); }
  return e;
}
/** northern lights: wavy glowing curtains high in the sky. Returns the group (already added) */
export function aurora(env: Env, o: { y?: number; z?: number; colors?: [string, string]; k?: number } = {}) {
  const [c0, c1] = o.colors ?? ["#4dff9a", "#c060ff"];
  const tex = canvasTex(256, 256, (g) => { const gr = g.createLinearGradient(0, 256, 0, 0); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(0.18, c0); gr.addColorStop(0.6, c1); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    g.globalCompositeOperation = "destination-out"; for (let x = 0; x < 256; x += 2) { g.fillStyle = `rgba(0,0,0,${0.75 - 0.75 * Math.abs(Math.sin(x * 0.11) * Math.sin(x * 0.037 + 1))})`; g.fillRect(x, 0, 2, 256); } });
  tex.wrapS = THREE.RepeatWrapping; const G = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const geo = new THREE.PlaneGeometry(150, 34, 60, 1), p = geo.attributes.position as THREE.BufferAttribute;
    for (let j = 0; j < p.count; j++) p.setZ(j, 7 * Math.sin(p.getX(j) * 0.07 + i * 2) + 3 * Math.sin(p.getX(j) * 0.19 + i));
    const t = tex.clone(); t.needsUpdate = true; t.repeat.set(2, 1);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(1, 1, 1).multiplyScalar(o.k ?? 1.5), transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    m.position.set(-10 + i * 12, (o.y ?? 40) + i * 5, (o.z ?? -80) - i * 22); m.layers.set(NOINK); G.add(m);
    env.tick((T) => { t.offset.x = T * (0.012 + 0.006 * i); m.position.x = -10 + i * 12 + 4 * Math.sin(T * 0.2 + i); });
  }
  env.group.add(G); return G;
}
/** satellite: gold box, two solar wings, a dish */
export function satellite(s = 1) {
  const g = grp(box(0.9, 0.9, 1.2, mat("#d8b050", { metal: 0.7, rough: 0.35 })), at(cyl(0.45, 0.1, 0.25, mat("#e8e8e8", { metal: 0.3 }), 16), 0, -0.6, 0));
  for (const sx of [-1, 1]) g.add(at(box(2.2, 0.04, 0.9, mat("#2a4a9a", { metal: 0.5, rough: 0.3 })), sx * 1.7, 0, 0), at(box(0.3, 0.05, 0.05, mat("#888888")), sx * 0.55, 0, 0));
  g.scale.setScalar(s); return sh(g);
}
/** rocket with a flame; returns the flame for flicker */
export function rocket(h = 8, body = "#f2f2f0", accent = "#e86a2a") {
  const r = h * 0.07, g = grp(at(cyl(r, r, h * 0.72, mat(body, { rough: 0.4 }), 20), 0, h * 0.36 + h * 0.06, 0), at(cone(r, h * 0.2, mat(accent), 20), 0, h * 0.88, 0), at(cyl(r * 1.02, r * 1.02, h * 0.06, mat(accent), 20), 0, h * 0.5, 0), at(cyl(r * 0.7, r * 0.95, h * 0.06, mat("#3a3a3a", { metal: 0.6 }), 16), 0, h * 0.03, 0));
  for (const a of [0, 1.57, 3.14, 4.71]) { const f = box(r * 1.3, h * 0.14, 0.05, mat(accent)); f.position.set(Math.cos(a) * r * 1.4, h * 0.13, Math.sin(a) * r * 1.4); f.rotation.y = -a; g.add(f); }
  const flame = noInk(cone(r * 0.9, h * 0.5, glowMat("#ffb040", 3.2), 12)); flame.rotation.x = Math.PI; flame.position.y = -h * 0.24; g.add(flame);
  const L = new THREE.PointLight("#ffb060", 0, 40, 1.6); L.position.y = -h * 0.1; g.add(L);
  return Object.assign(sh(g), { flame, light: L });
}
/** dish antenna on a mount, pointing up-forward */
export function dish(r = 2, color = "#e8e8e8") {
  const d = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 12, 0, Math.PI * 2, 0, 0.9), mat(color, { rough: 0.5, double: true })); d.rotation.x = Math.PI; d.position.y = r; d.castShadow = true;
  const head = grp(d, at(post3(0.04, r * 0.9, mat("#888888")), 0, 0.15, 0)); head.rotation.x = -0.7; head.position.y = r * 0.9;
  return Object.assign(grp(post3(r * 0.12, r * 0.9, mat("#9a9a9a", { metal: 0.4 })), head), { head });
}
