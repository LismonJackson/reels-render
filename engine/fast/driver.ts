// Fast renderer: the same worlds and kit as the Remotion path, drawn in a plain page with no React and no
// screenshot round-trip. The 3D runs at an internal size (q.w x q.h) and is scaled up onto a 2D canvas at the
// delivery size, where captions and overlays are drawn sharp. Built for software WebGL (no GPU).
import { CAST } from "../src/reel/characters";
import { drawWorldHero, HeroDesign } from "../src/kit/heroWorlds";
import { Pen } from "../src/kit/toon";
import * as THREE from "three";
import { EffectComposer, RenderPass, EffectPass, BloomEffect, ToneMappingEffect, ToneMappingMode, VignetteEffect, BlendFunction, Effect, Pass } from "postprocessing";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { InkPass, NOINK, noInkFallback } from "../src/kit/ink";
import { LensBlur } from "../src/kit/lensblur";
import { GradeEffect } from "../src/kit/grade";
import { makeSkyEnv, gradeForMood, EnvMood } from "../src/kit/realism";
import { setPCSSSoftShadows } from "../src/kit/softShadows";
import { loadWorldAssets, faceHalos, World } from "../src/kit/worldsKit";
import { loadVisemes } from "../src/kit/voice";
import { WORLDS, WorldSpec } from "../src/worlds";
import { drawOverlay, loadOverlay, OverlayLabel, CapSlot } from "./overlay";
import { setReelData, ReelData, setPoseRate } from "../src/reel/kit";

export type Quality = {
  w: number; h: number;          // internal 3D size
  outW: number; outH: number;    // delivery size
  ink?: boolean; lens?: boolean; bloom?: boolean; msaa?: number; shadows?: boolean; shadowMax?: number;
  halfFloat?: boolean; jpeg?: number; captions?: boolean; pcss?: boolean;
  fps?: number;                  // unique frames per second of the render (sets how often characters are redrawn)
};

type State = {
  q: Quality; gl: THREE.WebGLRenderer; scene: THREE.Scene; cam: THREE.PerspectiveCamera; world: World;
  composer: EffectComposer; lens: LensBlur | null; out: HTMLCanvasElement; ctx: CanvasRenderingContext2D; spec: WorldSpec; id: string;
};
let S: State | null = null;
const fwd = new THREE.Vector3(), fpt = new THREE.Vector3();

async function fastInit(id: string, q: Quality) {
  const spec = (WORLDS as Record<string, WorldSpec>)[id];
  if (!spec) throw new Error("unknown world id " + id);
  const reel = (spec as WorldSpec & { reel?: string }).reel;
  // characters: a new drawing every frame at 50/60 fps, on twos at 24-30 fps, 12.5 a second for drafts and stills
  setPoseRate(!q.fps ? 12.5 : q.fps >= 50 ? q.fps : q.fps >= 24 ? q.fps / 2 : 12.5);
  let duration = spec.frames / 25;
  if (reel) {
    const r = await fetch(`/public/reels/${reel}/cues.json`);
    if (!r.ok) throw new Error(`no cues for reel ${reel}: run tools/reel_voice.py first`);
    const d = (await r.json()) as ReelData; setReelData(reel, d); duration = d.duration;
  }
  const [assets] = await Promise.all([loadWorldAssets(spec.models, spec.tex), loadVisemes(reel ? `reels/${reel}/visemes.json` : undefined), loadOverlay(reel ? `/public/reels/${reel}/words.json` : undefined)]);
  const canvas = document.createElement("canvas"); canvas.width = q.w; canvas.height = q.h;
  const gl = new THREE.WebGLRenderer({ canvas, antialias: false, stencil: false, powerPreference: "high-performance", preserveDrawingBuffer: true });
  gl.setPixelRatio(1); gl.setSize(q.w, q.h, false);
  gl.outputColorSpace = THREE.SRGBColorSpace; gl.toneMapping = THREE.NoToneMapping;
  gl.shadowMap.enabled = q.shadows !== false; gl.shadowMap.type = THREE.PCFSoftShadowMap;
  const style = spec.style ?? "default", mood: EnvMood = spec.envMood ?? "day";
  const isCine = style === "cinematic", isEd = style === "editorial", isHeroOnly = style === "hero-only";
  setPCSSSoftShadows(isCine && q.pcss !== false);
  const scene = new THREE.Scene(); scene.background = new THREE.Color("#0b0d14");
  const cam = new THREE.PerspectiveCamera(40, q.w / q.h, 0.15, 800);
  const world = spec.make(assets);
  scene.add(world.root);
  if (q.shadowMax) world.root.traverse((o) => { const l = o as THREE.DirectionalLight; if (l.isLight && l.shadow) l.shadow.mapSize.set(Math.min(l.shadow.mapSize.x, q.shadowMax!), Math.min(l.shadow.mapSize.y, q.shadowMax!)); });
  let envRT: THREE.WebGLRenderTarget;
  if (isCine) envRT = makeSkyEnv(gl, mood); else { const pm = new THREE.PMREMGenerator(gl); envRT = pm.fromScene(new RoomEnvironment(), 0.04); }
  scene.environment = envRT.texture;
  (scene as THREE.Scene & { environmentIntensity?: number }).environmentIntensity = isCine ? 0.62 : isEd ? 0.44 : 0.34;

  const composer = new EffectComposer(gl, { multisampling: q.msaa ?? 0, frameBufferType: q.halfFloat === false ? THREE.UnsignedByteType : THREE.HalfFloatType, stencilBuffer: false });
  composer.setSize(q.w, q.h, false);
  composer.addPass(new RenderPass(scene, cam));
  const useInk = q.ink !== false && !isCine && !isHeroOnly;
  if (useInk) composer.addPass(new InkPass(scene, cam, isEd
    ? { color: "#241a16", widthNear: 3.0, widthFar: 1.7, creaseScale: 0.48, strength: 0.82 }
    : { widthNear: 3.4, widthFar: 2.0, creaseScale: 0.55, strength: 0.85 }) as unknown as Pass);
  let lens: LensBlur | null = null;
  if (q.lens !== false) { lens = new LensBlur({ maxCoC: isCine ? 24 : 20, nearScale: 1.25 }); composer.addPass(new EffectPass(cam, lens.pre)); composer.addPass(new EffectPass(cam, lens.main)); }
  const fx: Effect[] = [];
  if (q.bloom !== false) {
    const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: world.bloom.intensity, luminanceThreshold: world.bloom.threshold, luminanceSmoothing: 0.25, mipmapBlur: true, levels: 5, radius: world.bloom.radius ?? 0.62 });
    fx.push(b);
  }
  fx.push(new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }));
  if (isCine) fx.push(new GradeEffect(gradeForMood(mood), 0.56));
  fx.push(new VignetteEffect({ eskil: false, offset: isCine || isEd || isHeroOnly ? 0.44 : 0.28, darkness: isCine ? 0.08 : isEd || isHeroOnly ? 0.10 : 0.34 }));
  composer.addPass(new EffectPass(cam, ...fx));

  const out = document.createElement("canvas"); out.width = q.outW; out.height = q.outH;
  const ctx = out.getContext("2d", { alpha: false })!;
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
  document.body.appendChild(out);
  S = { q, gl, scene, cam, world, composer, lens, out, ctx, spec, id };
  // which graphics device draws the frames ("SwiftShader" = the processor is imitating one)
  const ctxGL = gl.getContext(), dbg = ctxGL.getExtension("WEBGL_debug_renderer_info");
  const device = String(dbg ? ctxGL.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : ctxGL.getParameter(ctxGL.RENDERER));
  return { frames: spec.frames, style, duration, shots: (world as World & { shotTimes?: number[] }).shotTimes ?? [], device };
}

function fastDraw(t: number, tGlobal: number) {
  if (!S) throw new Error("fastInit first");
  const { cam, world, gl, scene, lens, composer, ctx, q, out } = S;
  cam.layers.enable(NOINK);
  scene.fog = world.fog; gl.toneMappingExposure = world.exposure;
  const res = world.update(t, cam, gl);
  cam.aspect = q.w / q.h; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  faceHalos(world.root, cam);
  noInkFallback(world.root);
  if (lens) { cam.getWorldDirection(fwd); fpt.copy(res.focus); lens.focus = Math.max(0.5, fpt.sub(cam.position).dot(fwd)); lens.cInf = res.cInf; }
  composer.render(1 / 25);
  ctx.drawImage(gl.domElement, 0, 0, out.width, out.height);
  const rw = world as World & { labels?: OverlayLabel[]; capSlot?: (T: number) => CapSlot };
  drawOverlay(ctx, out.width, out.height, tGlobal, rw.labels ?? [], q.captions !== false, rw.capSlot ? rw.capSlot(tGlobal) : undefined);
}

/** render one frame and return it as a base64 JPEG (no data: prefix) */
function fastFrame(t: number, tGlobal: number) {
  fastDraw(t, tGlobal);
  const url = S!.out.toDataURL("image/jpeg", S!.q.jpeg ?? 0.93);
  return url.slice(url.indexOf(",") + 1);
}
/** timing only: render and force the GPU queue to finish */
function fastTime(t: number) {
  const a = performance.now(); fastDraw(t, t); const g = S!.gl.getContext(); g.finish();
  const px = new Uint8Array(4); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px);
  return performance.now() - a;
}
/** caption position chosen for every shot of the loaded reel, without drawing anything (tools/reel_capcheck.mjs) */
function fastSlots() {
  if (!S) throw new Error("fastInit first");
  const rw = S.world as World & { shotTimes?: number[]; capSlot?: (T: number) => CapSlot };
  return (rw.shotTimes ?? []).map((t) => ({ t, ...(rw.capSlot ? rw.capSlot(t + 0.01) : { cx: 0.5, cy: 0.745, w: 0.86, two: false }) }));
}
/** A sheet of characters from reel/characters.ts, each in six poses, on plain paper: for checking a new character before it is used.
 *  names: "tesla", or "tesla:lantern" to put a prop in the hand. Needs no world. */
function fastCast(names: string[]) {
  const POSES: Partial<Parameters<typeof drawWorldHero>[1]>[] = [
    { expr: "smile", arm: 0, look: 0.2 }, { expr: "wow", arm: 0.95, vis: "A", look: 0.6 }, { pose: "point", expr: "focus", look: -0.7 },
    { pose: "handsUp", expr: "shock", look: 0 }, { pose: "crossedArms", expr: "skeptic", look: 0.4 }, { facing: "back", look: 0 },
  ];
  const k = 0.42, cw = Math.round(1000 * k), ch = Math.round(1100 * k), lab = 46;
  const cv = document.createElement("canvas"); cv.width = cw * POSES.length; cv.height = (ch + lab) * names.length;
  const g = cv.getContext("2d")!; g.fillStyle = "#e9e4da"; g.fillRect(0, 0, cv.width, cv.height);
  names.forEach((spec, r) => {
    const [name, prop] = spec.split(":"), make = (CAST as Record<string, (p?: never) => HeroDesign>)[name];
    if (!make) throw new Error(`no character "${name}" (have: ${Object.keys(CAST).join(", ")})`);
    const design = prop ? make(prop as never) : make(), y0 = r * (ch + lab);
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#d8d1c2"; g.fillRect(0, y0 + Math.round((100 + 972) * k), cv.width, 3);   // the ground line
    POSES.forEach((po, c) => { g.save(); g.setTransform(k, 0, 0, k, c * cw + 200 * k, y0 + 100 * k); drawWorldHero(new Pen(g), { outfit: "custom", design, t: 0.4 + c * 0.7, ...po }); g.restore(); });
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#241726"; g.font = "700 26px Montserrat, Arial, sans-serif"; g.textBaseline = "middle";
    g.fillText(spec + "   (standing · talking · pointing · shock · arms crossed · from behind)", 16, y0 + ch + lab / 2);
  });
  return cv.toDataURL("image/jpeg", 0.92).split(",")[1];
}
function fastCollide() {
  if (!S) throw new Error("fastInit first");
  const rw = S.world as World & { collide?: () => unknown[] };
  if (!rw.collide) throw new Error("this world has no overlap check (not a reel)");
  return rw.collide();
}
Object.assign(globalThis, { fastInit, fastFrame, fastTime, fastSlots, fastCollide, fastCast, fastWorlds: () => Object.keys(WORLDS) });
