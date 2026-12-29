// Renders one world from src/worlds/ on the full v2.0 style stack: ink outlines, lens blur (depth of field),
// GPU camera-velocity motion blur (zero-overhead directional whip-pan/swoop blur), bloom, ACES tone mapping,
// vignette, MSAA 4x, plus automatic 16:9 / 9:16 framing, multi-speaker visemes, and optional word captions.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, cancelRender, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode, VignetteEffect } from "postprocessing";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { InkPass, NOINK, noInkFallback } from "./kit/ink";
import { LensBlur } from "./kit/lensblur";
import { CameraMotionBlurEffect } from "./kit/camblur";
import { GradeEffect } from "./kit/grade";
import { makeSkyEnv, gradeForMood, EnvMood } from "./kit/realism";
import { setPCSSSoftShadows } from "./kit/softShadows";
import { renderDpr } from "./kit/dpr";
import { FPS, loadWorldAssets, World, WAssets, faceHalos } from "./kit/worldsKit";
import { loadVisemes } from "./kit/voice";
import { Captions } from "./kit/Captions";
import { WORLDS, WorldId, WorldSpec } from "./worlds";

const makeBloom = (w: World) => {
  const b = new BloomEffect({
    blendFunction: BlendFunction.ADD, intensity: w.bloom.intensity, luminanceThreshold: w.bloom.threshold,
    luminanceSmoothing: 0.25, mipmapBlur: true, levels: 6, radius: w.bloom.radius ?? 0.62,
  });
  const mip = b.mipmapBlurPass, setSize = mip.setSize.bind(mip);
  mip.setSize = (w2: number, h: number) => setSize(1920, Math.round((1920 * h) / Math.max(w2, 1)));
  return b;
};

const fwd = new THREE.Vector3(), fpt = new THREE.Vector3();

const Inner: React.FC<{
  id: WorldId; assets: WAssets; t: number;
  styleMode?: "default" | "editorial" | "hero-only" | "cinematic";
  envMood?: EnvMood;
}> = ({ id, assets, t, styleMode = "default", envMood = "day" }) => {
  const { camera, scene, gl } = useThree();
  const world = useMemo(() => WORLDS[id].make(assets), [id, assets]);
  // v5.0: Time-of-Day Procedural Sky/Sun/Ground PMREM IBL (cinematic) or Studio RoomEnvironment + Soft PCF Shadows!
  useEffect(() => {
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
    setPCSSSoftShadows(styleMode === "cinematic");
    let envRT: THREE.WebGLRenderTarget;
    let pmrem: THREE.PMREMGenerator | null = null;
    if (styleMode === "cinematic") {
      envRT = makeSkyEnv(gl, envMood);
    } else {
      pmrem = new THREE.PMREMGenerator(gl);
      envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    }
    scene.environment = envRT.texture;
    (scene as THREE.Scene & { environmentIntensity?: number }).environmentIntensity =
      styleMode === "cinematic" ? 0.62 : styleMode === "editorial" ? 0.44 : 0.34;
    return () => {
      scene.environment = null;
      envRT.dispose();
      if (pmrem) pmrem.dispose();
    };
  }, [gl, scene, styleMode, envMood]);
  const fx = useMemo(() => {
    const isEd = styleMode === "editorial";
    const isCine = styleMode === "cinematic";
    const isHeroOnly = styleMode === "hero-only";
    const useInk = !isCine && !isHeroOnly;
    return {
      useInk,
      isCine,
      ink: useInk
        ? new InkPass(scene, camera as THREE.PerspectiveCamera, isEd
          ? { color: "#241a16", widthNear: 3.0, widthFar: 1.7, creaseScale: 0.48, strength: 0.82 }
          : { widthNear: 3.4, widthFar: 2.0, creaseScale: 0.55, strength: 0.85 })
        : null,
      lens: new LensBlur({ maxCoC: isCine ? 24 : 20, nearScale: 1.25 }),
      mb: new CameraMotionBlurEffect(42),
      bloom: makeBloom(world),
      tone: new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }),
      grade: isCine ? new GradeEffect(gradeForMood(envMood), 0.56) : null,
      vig: new VignetteEffect({ eskil: false, offset: isCine || isEd || isHeroOnly ? 0.44 : 0.28, darkness: isCine ? 0.08 : isEd || isHeroOnly ? 0.10 : 0.34 }),
    };
  }, [camera, scene, world, styleMode, envMood]);
  useEffect(() => () => { fx.ink?.dispose(); }, [fx]);

  const post = useMemo(() => (
    <EffectComposer multisampling={4}>
      {fx.ink ? <primitive object={fx.ink} dispose={null} /> : <></>}
      <primitive object={fx.lens.pre} dispose={null} />
      <primitive object={fx.lens.main} dispose={null} />
      <primitive object={fx.mb} dispose={null} />
      <primitive object={fx.bloom} dispose={null} />
      <primitive object={fx.tone} dispose={null} />
      {fx.grade ? <primitive object={fx.grade} dispose={null} /> : <></>}
      <primitive object={fx.vig} dispose={null} />
    </EffectComposer>
  ), [fx]);

  const cam = camera as THREE.PerspectiveCamera;
  cam.layers.enable(NOINK);
  scene.fog = world.fog;
  gl.toneMappingExposure = world.exposure;
  const res = world.update(t, cam, gl);
  cam.updateMatrixWorld();
  faceHalos(world.root, cam);
  if (fx.useInk) noInkFallback(world.root);
  cam.getWorldDirection(fwd);
  fpt.copy(res.focus);
  fx.lens.focus = Math.max(0.5, fpt.sub(cam.position).dot(fwd));
  fx.lens.cInf = res.cInf;
  fx.mb.setMotion(res.blur?.vx ?? 0, res.blur?.vy ?? 0, res.blur?.zoom ?? 0);

  return (
    <>
      <primitive object={world.root} dispose={null} />
      {post}
    </>
  );
};

export const WorldScene: React.FC<{ id: WorldId; sampleTimes?: number[] }> = ({ id, sampleTimes }) => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const spec: WorldSpec = WORLDS[id];
  const [assets, setAssets] = useState<WAssets | null>(null);
  const [handle] = useState(() => delayRender("world assets " + id, { timeoutInMilliseconds: 170000 }));
  useEffect(() => {
    Promise.all([loadWorldAssets(spec.models, spec.tex), loadVisemes()])
      .then(([a]) => {
        setAssets(a);
        continueRender(handle);
      })
      .catch((err) => {
        cancelRender(err instanceof Error ? err : new Error(String(err)));
      });
  }, [handle, id, spec]);

  if (!assets) return null;
  const t = sampleTimes ? sampleTimes[Math.min(sampleTimes.length - 1, f)] : f / FPS;
  const showCaptions = !sampleTimes && Boolean(spec.captions);

  return (
    <AbsoluteFill style={{ background: "#0b0d14" }}>
      <ThreeCanvas
        width={width}
        height={height}
        dpr={renderDpr()}
        shadows
        gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.05 }}
        camera={{ fov: 40, near: 0.15, far: 800 }}
      >
        <Inner id={id} assets={assets} t={t} styleMode={spec.style ?? "default"} envMood={spec.envMood ?? "day"} />
      </ThreeCanvas>
      {showCaptions ? <Captions offsetS={spec.captionsOffsetS ?? 0} enabled /> : null}
    </AbsoluteFill>
  );
};
