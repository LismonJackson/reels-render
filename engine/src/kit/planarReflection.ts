// v6.0.0 Physical Roughness-Blurred & Schlick-Fresnel Planar Reflection Engine
// Distilled from forensic study of all 6 benchmark shorts:
//   - "Japan Window" (wet neon asphalt puddles: F0=0.04 Schlick Fresnel, 15-25% look-down -> 55-70% grazing,
//     roughness-blurred mipchain sigma ~8-16px, discrete puddle masks + raindrop ripple distortion)
//   - "Real Style" (polished dark lineup floor: contact-sharp reflection diffusing by roughness, maxReflect=0.28)
//   - "WWI Tree" (standing rainwater table poking through displaced terrain craters with muddy shoreline fade!)
//   - "Cart Army" (rain-slick courtyard slate pavers reflecting warm paper lanterns with concentric rain ripples)
//
// Fixes all WebGL2 planar reflection traps:
//   1. Non-MSAA HalfFloat render target (samples=0, generateMipmaps=true) so WebGL2 regenerates mip levels 0..8
//      every frame for true textureLod() roughness blur (never pitch-black!).
//   2. Global recursion lock (_planarReflectionLock) so 2, 3, or 4 planar reflectors can coexist in one scene
//      without infinite mirror ping-pong loops.
//   3. Oblique clip-plane applied BEFORE computing uTexMat + world-space vWorldPos projection + full camera layer
//      inheritance (NOINK 2D characters, sky, lamps, signs, and foliage ALL reflect crisply upside-down!).
import * as THREE from "three";
import { NOINK } from "./ink";

let _planarReflectionLock = false;
export const isInPlanarReflection = () => _planarReflectionLock;

const _normal = new THREE.Vector3();
const _wp = new THREE.Vector3();
const _cp = new THREE.Vector3();
const _rot = new THREE.Matrix4();
const _look = new THREE.Vector3();
const _view = new THREE.Vector3();
const _target = new THREE.Vector3();
const _plane = new THREE.Plane();
const _clip = new THREE.Vector4();
const _q = new THREE.Vector4();

/** Rock-solid multi-surface planar reflection camera pass (supports arbitrary plane height/tilt & multiple reflectors!) */
export function bindPlanarReflectionPass(
  mesh: THREE.Mesh,
  rt: THREE.WebGLRenderTarget,
  texMat: THREE.Matrix4,
  virtualCam: THREE.PerspectiveCamera,
  clipBias = 0.0035
) {
  mesh.onBeforeRender = (renderer, scene, camera) => {
    if (_planarReflectionLock) return;
    if (scene.overrideMaterial) return;
    if (renderer.getRenderTarget() === rt) return;

    _wp.setFromMatrixPosition(mesh.matrixWorld);
    _cp.setFromMatrixPosition(camera.matrixWorld);
    _rot.extractRotation(mesh.matrixWorld);
    // Local +Z of PlaneGeometry rotated -PI/2 about X points along world +Y!
    _normal.set(0, 0, 1).applyMatrix4(_rot).normalize();
    _view.subVectors(_wp, _cp);
    if (_view.dot(_normal) > 0) return; // camera is behind/under the reflecting plane

    _view.reflect(_normal).negate().add(_wp);
    _rot.extractRotation(camera.matrixWorld);
    _look.set(0, 0, -1).applyMatrix4(_rot).add(_cp);
    _target.subVectors(_wp, _look).reflect(_normal).negate().add(_wp);

    const srcCam = camera as THREE.PerspectiveCamera;
    virtualCam.position.copy(_view);
    virtualCam.up.set(0, 1, 0).applyMatrix4(_rot).reflect(_normal);
    virtualCam.lookAt(_target);
    virtualCam.near = srcCam.near;
    virtualCam.far = srcCam.far;
    virtualCam.fov = srcCam.fov;
    virtualCam.aspect = srcCam.aspect;
    virtualCam.layers.mask = srcCam.layers.mask;
    virtualCam.layers.enable(NOINK);
    virtualCam.updateMatrixWorld();
    virtualCam.projectionMatrix.copy(srcCam.projectionMatrix);

    // Apply Lengyel oblique near-plane clipping BEFORE computing projective texture matrix!
    _plane.setFromNormalAndCoplanarPoint(_normal, _wp).applyMatrix4(virtualCam.matrixWorldInverse);
    _clip.set(_plane.normal.x, _plane.normal.y, _plane.normal.z, _plane.constant);
    const pm = virtualCam.projectionMatrix.elements;
    _q.x = (Math.sign(_clip.x) + pm[8]) / pm[0];
    _q.y = (Math.sign(_clip.y) + pm[9]) / pm[5];
    _q.z = -1.0;
    _q.w = (1.0 + pm[10]) / pm[14];
    _clip.multiplyScalar(2.0 / _clip.dot(_q));
    pm[2] = _clip.x;
    pm[6] = _clip.y;
    pm[10] = _clip.z + 1.0 - clipBias;
    pm[14] = _clip.w;

    // World-space -> reflected clip-space [0..1] lookup matrix (works regardless of mesh parent transforms!)
    texMat.set(
      0.5, 0.0, 0.0, 0.5,
      0.0, 0.5, 0.0, 0.5,
      0.0, 0.0, 0.5, 0.5,
      0.0, 0.0, 0.0, 1.0
    );
    texMat.multiply(virtualCam.projectionMatrix);
    texMat.multiply(virtualCam.matrixWorldInverse);

    _planarReflectionLock = true;
    const prevVis = mesh.visible;
    const prevTarget = renderer.getRenderTarget();
    const prevXr = renderer.xr.enabled;
    const prevShadowAuto = renderer.shadowMap.autoUpdate;
    mesh.visible = false;
    renderer.xr.enabled = false;
    renderer.shadowMap.autoUpdate = false;

    try {
      renderer.setRenderTarget(rt);
      renderer.state.buffers.depth.setMask(true);
      renderer.clear(true, true, false);
      renderer.render(scene, virtualCam);
    } finally {
      mesh.visible = prevVis;
      renderer.xr.enabled = prevXr;
      renderer.shadowMap.autoUpdate = prevShadowAuto;
      renderer.setRenderTarget(prevTarget);
      const vp = (srcCam as THREE.PerspectiveCamera & { viewport?: THREE.Vector4 }).viewport;
      if (vp) renderer.state.viewport(vp);
      _planarReflectionLock = false;
    }
  };
}

export type PlanarReflectorMode = "puddle-street" | "polished-floor" | "water-table";

export type PlanarReflectorOpts = {
  size?: [number, number];
  y?: number;
  mode?: PlanarReflectorMode;
  resolution?: number;            // reflection RT height in px (default 768 -> 1536x768 mipmapped HalfFloat!)
  color?: THREE.ColorRepresentation;
  deepColor?: THREE.ColorRepresentation;
  map?: THREE.Texture;
  normalMap?: THREE.Texture;
  roughnessMap?: THREE.Texture;
  normalScale?: number;
  baseRoughness?: number;         // dry/floor roughness (default: 0.52 street, 0.22 floor, 0.06 water)
  puddleRoughness?: number;       // puddle roughness (default 0.05)
  puddleCoverage?: number;        // 0..1 fraction of surface covered in standing puddles (default 0.48)
  puddleScale?: number;           // world-space FBM puddle frequency (default 0.28)
  fresnelF0?: number;             // Schlick F0 (default 0.04 dielectric water/varnish)
  fresnelPower?: number;          // Schlick exponent (default 4.5)
  maxReflect?: number;            // cap reflection blend (default: 0.78 puddle, 0.30 floor, 0.86 water)
  minReflect?: number;            // steep look-down reflection floor (default: 0.14 puddle/water, 0.06 floor)
  distortion?: number;            // normal/ripple UV perturbation strength (default 0.035)
  rainRipples?: number;           // 0..1 expanding concentric raindrop rings (default 0.0)
  windRippleSpeed?: number;       // water/puddle wind shimmer speed (default 1.0)
  reflectionTint?: THREE.ColorRepresentation;
  // Optional terrain height function for "water-table" mode so shorelines fade cleanly against displaced mud/craters!
  terrainHeightAt?: (x: number, z: number) => number;
  segments?: [number, number];
};

const REFLECTOR_GLSL = /* glsl */ `
float prHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float prNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(prHash(i), prHash(i + vec2(1.0, 0.0)), f.x),
             mix(prHash(i + vec2(0.0, 1.0)), prHash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float prFbm(vec2 p) {
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 5; i++) { s += a * prNoise(p); p *= 2.03; a *= 0.5; }
  return s;
}
vec2 prRainRipples(vec2 p, float t) {
  vec2 acc = vec2(0.0);
  for (int k = 0; k < 2; k++) {
    vec2 q = p * (k == 0 ? 2.1 : 3.2) + float(k) * 7.31;
    vec2 c = floor(q);
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 cc = c + vec2(i, j);
      float h = prHash(cc);
      vec2 o = vec2(prHash(cc + 3.1), prHash(cc + 7.7));
      float ph = fract(t * 1.35 + h);
      vec2 d = q - (cc + o);
      float r = length(d);
      float ring = ph * 0.88;
      float w = sin((r - ring) * 38.0) * smoothstep(0.09, 0.0, abs(r - ring)) * (1.0 - ph) * (1.0 - ph);
      acc += normalize(d + 1e-5) * w;
    }
  }
  return acc;
}
vec2 prWindChop(vec2 p, float t) {
  float e = 0.09;
  vec2 q = p * 2.4 + vec2(t * 0.45, -t * 0.32);
  float h0 = prFbm(q);
  float hx = prFbm(q + vec2(e, 0.0));
  float hz = prFbm(q + vec2(0.0, e));
  return vec2(hx - h0, hz - h0) / e;
}
`;

/**
 * Creates a physical Roughness-Mipmapped & Schlick-Fresnel Planar Reflector mesh + material.
 * Call `reflector.update(t)` in your world's `update(t)` loop!
 */
export function makePlanarReflector(opts: PlanarReflectorOpts = {}) {
  const mode = opts.mode ?? "puddle-street";
  const size = opts.size ?? [60, 60];
  const y = opts.y ?? 0.0;
  const res = opts.resolution ?? 768;

  // Non-MSAA HalfFloat render target WITH auto-mipmaps -> crisp Lod 0 + silky roughness blur Lod 1..7 in WebGL2!
  const rt = new THREE.WebGLRenderTarget(Math.max(4, res * 2), Math.max(4, res), {
    type: THREE.HalfFloatType,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
    generateMipmaps: true,
    depthBuffer: true,
  });

  const isWater = mode === "water-table";
  const isFloor = mode === "polished-floor";

  const baseRough = opts.baseRoughness ?? (isWater ? 0.06 : isFloor ? 0.22 : 0.54);
  const puddleRough = opts.puddleRoughness ?? 0.045;
  const cov = opts.puddleCoverage ?? (isWater ? 1.0 : isFloor ? 0.0 : 0.48);

  const uni = {
    tPlanarRefl: { value: rt.texture },
    uPlanarMat: { value: new THREE.Matrix4() },
    uTime: { value: 0 },
    uMode: { value: isWater ? 2 : isFloor ? 1 : 0 },
    uBaseRough: { value: baseRough },
    uPuddleRough: { value: puddleRough },
    uPuddleThresh: { value: 1.0 - cov },
    uPuddleScale: { value: opts.puddleScale ?? 0.28 },
    uF0: { value: opts.fresnelF0 ?? 0.045 },
    uFresPow: { value: opts.fresnelPower ?? 4.5 },
    uMaxRefl: { value: opts.maxReflect ?? (isWater ? 0.88 : isFloor ? 0.28 : 0.76) },
    uMinRefl: { value: opts.minReflect ?? (isWater ? 0.18 : isFloor ? 0.06 : 0.15) },
    uDistort: { value: opts.distortion ?? (isWater ? 0.032 : isFloor ? 0.012 : 0.028) },
    uRain: { value: opts.rainRipples ?? 0.0 },
    uWindSpd: { value: opts.windRippleSpeed ?? 1.0 },
    uReflTint: { value: new THREE.Color(opts.reflectionTint ?? "#ffffff") },
    uDeepCol: { value: new THREE.Color(opts.deepColor ?? (isWater ? "#263645" : "#1a1f28")) },
  };

  const segs = opts.segments ?? (isWater && opts.terrainHeightAt ? [128, 128] : [2, 2]);
  const geo = new THREE.PlaneGeometry(size[0], size[1], segs[0], segs[1]);

  // If water-table mode provides terrainHeightAt, store water depth in vertex attribute aWaterDepth for muddy shoreline fade!
  if (isWater && opts.terrainHeightAt) {
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const depths = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      // PlaneGeometry lies in X, Y before -PI/2 X-rotation -> local (x, y) maps to world (x, -y)
      const wx = pos.getX(i);
      const wz = -pos.getY(i);
      depths[i] = y - opts.terrainHeightAt(wx, wz);
    }
    geo.setAttribute("aWaterDepth", new THREE.BufferAttribute(depths, 1));
  }

  const mat = new THREE.MeshStandardMaterial({
    color: opts.color ?? (isWater ? "#3a4d5c" : isFloor ? "#241c18" : "#3a404d"),
    map: opts.map ?? null,
    normalMap: opts.normalMap ?? null,
    roughnessMap: opts.roughnessMap ?? null,
    roughness: baseRough,
    metalness: 0.04,
    transparent: Boolean(isWater && opts.terrainHeightAt),
    depthWrite: true,
  });
  if (opts.normalScale !== undefined) mat.normalScale.set(opts.normalScale, opts.normalScale);

  const hasShoreDepth = Boolean(isWater && opts.terrainHeightAt);
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = sh.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform mat4 uPlanarMat;
        varying vec4 vPlanarCoord;
        varying vec3 vPlanarWPos;
        ${hasShoreDepth ? "attribute float aWaterDepth;\nvarying float vWaterDepth;" : ""}`
      )
      .replace(
        "#include <worldpos_vertex>",
        `#include <worldpos_vertex>
        {
          vec4 wp4 = modelMatrix * vec4(transformed, 1.0);
          vPlanarWPos = wp4.xyz;
          vPlanarCoord = uPlanarMat * wp4;
          ${hasShoreDepth ? "vWaterDepth = aWaterDepth;" : ""}
        }`
      );

    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform sampler2D tPlanarRefl;
        uniform float uTime, uBaseRough, uPuddleRough, uPuddleThresh, uPuddleScale;
        uniform float uF0, uFresPow, uMaxRefl, uMinRefl, uDistort, uRain, uWindSpd;
        uniform int uMode;
        uniform vec3 uReflTint, uDeepCol;
        varying vec4 vPlanarCoord;
        varying vec3 vPlanarWPos;
        ${hasShoreDepth ? "varying float vWaterDepth;" : ""}
        ${REFLECTOR_GLSL}
        float gPuddleMask;
        float gSurfaceRough;`
      )
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        ${hasShoreDepth ? "if (vWaterDepth <= 0.004) discard;" : ""}
        {
          if (uMode == 0) {
            float nP = prFbm(vPlanarWPos.xz * uPuddleScale) * 0.82 + prNoise(vPlanarWPos.xz * 2.1) * 0.18;
            gPuddleMask = smoothstep(uPuddleThresh - 0.06, uPuddleThresh + 0.08, nP);
            // Dampen & darken asphalt/stone inside puddles
            diffuseColor.rgb *= mix(0.86, 0.42, gPuddleMask);
          } else if (uMode == 2) {
            gPuddleMask = 1.0;
            ${hasShoreDepth ? "diffuseColor.rgb = mix(diffuseColor.rgb, uDeepCol, smoothstep(0.02, 0.32, vWaterDepth));" : "diffuseColor.rgb = mix(diffuseColor.rgb, uDeepCol, 0.55);"}
          } else {
            gPuddleMask = 0.0;
          }
        }`
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
        {
          gSurfaceRough = uMode == 0 ? mix(roughnessFactor, uPuddleRough, gPuddleMask) : roughnessFactor;
          roughnessFactor = clamp(gSurfaceRough, 0.03, 0.96);
        }`
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        {
          vec2 rip = vec2(0.0);
          if (uRain > 0.005) {
            rip += prRainRipples(vPlanarWPos.xz, uTime) * uRain * (0.25 + 0.75 * gPuddleMask);
          }
          if (uMode == 2 || gPuddleMask > 0.05) {
            rip += prWindChop(vPlanarWPos.xz, uTime * uWindSpd) * 0.18 * (uMode == 2 ? 1.0 : gPuddleMask);
          }
          vec3 tx = normalize((viewMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz);
          vec3 tz = normalize((viewMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz);
          // Puddles flatten underlying cobble/asphalt macro bumps into a smooth water mirror!
          normal = normalize(mix(normal, nonPerturbedNormal, gPuddleMask * 0.88) + (tx * rip.x + tz * rip.y) * 0.32);
        }`
      )
      .replace(
        "#include <opaque_fragment>",
        `#include <opaque_fragment>
        {
          vec2 suv = vPlanarCoord.xy / max(0.0001, vPlanarCoord.w);
          vec2 nDelta = (normal.xy - nonPerturbedNormal.xy) * uDistort;
          // Anisotropic roughness blur: sample 2 vertical offsets across roughness-selected mip levels (0.35 -> 5.2)!
          float lod = clamp(gSurfaceRough * 6.8, 0.25, 5.4);
          vec2 offY = vec2(0.0, 0.0035 * gSurfaceRough);
          vec3 r0 = textureLod(tPlanarRefl, clamp(suv + nDelta, 0.002, 0.998), lod).rgb;
          vec3 r1 = textureLod(tPlanarRefl, clamp(suv + nDelta * 1.45 + offY, 0.002, 0.998), lod + 0.75).rgb;
          vec3 r2 = textureLod(tPlanarRefl, clamp(suv + nDelta * 1.45 - offY, 0.002, 0.998), lod + 0.75).rgb;
          vec3 reflCol = (r0 * 0.50 + (r1 + r2) * 0.25) * uReflTint;

          // Physical Schlick dielectric Fresnel: subtle straight-down, vibrant mirror at shallow grazing angles!
          float cosTheta = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
          float schlick = uF0 + (1.0 - uF0) * pow(1.0 - cosTheta, uFresPow);
          float reflWeight = mix(uMinRefl, uMaxRefl, clamp(schlick * 1.35, 0.0, 1.0));
          if (uMode == 0) {
            // Dry margins reflect weakly & blurry; standing puddles reflect brightly & crisply!
            reflWeight *= mix(0.28, 1.0, gPuddleMask);
          }
          gl_FragColor.rgb = mix(gl_FragColor.rgb, reflCol, clamp(reflWeight, 0.0, 0.94));
          ${hasShoreDepth ? "gl_FragColor.a = smoothstep(0.004, 0.075, vWaterDepth);" : ""}
        }`
      );
  };
  mat.customProgramCacheKey = () => `planarRefl6_${mode}_${hasShoreDepth ? 1 : 0}`;

  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  mesh.receiveShadow = true;
  mesh.layers.set(NOINK);

  const vcam = new THREE.PerspectiveCamera();
  bindPlanarReflectionPass(mesh, rt, uni.uPlanarMat.value, vcam);

  return {
    mesh,
    mat,
    rt,
    uni,
    update(t: number) {
      uni.uTime.value = t;
    },
    dispose() {
      rt.dispose();
      geo.dispose();
      mat.dispose();
    },
  };
}
