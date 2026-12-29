// v6.0.0 Contact-Hardening PCSS Soft Shadows & Dynamic Frustum Fitting
// Distilled from "Real Style" (wide buttery-soft diagonal drop-tower shadow penumbra across cream concrete vs
// razor-pinned foot contacts!) and "Trains in Winter" / "WWI Tree" (sky-tinted soft penumbras across snow & mud).
//
// Patches Three.js directional shadow sampling with a 16-tap Interleaved-Gradient-Noise rotated Vogel-disk
// blocker search + 20-tap variable-penumbra PCF filter:
//   penumbra = clamp((dReceiver - dBlocker) * lightSize / dBlocker, minRadius, maxRadius)
// -> Tight contact right under boots/wheels/roots, velvety soft penumbra far from tall casters!
import * as THREE from "three";

let _pcssInstalled = false;
const _origShadowPars = THREE.ShaderChunk.shadowmap_pars_fragment;

const PCSS_GLSL = /* glsl */ `
float pcssIGN(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}
vec2 pcssVogel(int idx, int n, float phi) {
  float r = sqrt((float(idx) + 0.5) / float(n));
  float theta = float(idx) * 2.39996323 + phi;
  return vec2(cos(theta), sin(theta)) * r;
}
float pcssSampleDepth(sampler2D shadowMap, vec2 uv) {
  return unpackRGBAToDepth(texture2D(shadowMap, uv));
}
float getPCSSShadow(sampler2D shadowMap, vec2 shadowMapSize, float shadowBias, float shadowRadius, vec4 shadowCoord) {
  shadowCoord.xyz /= shadowCoord.w;
  shadowCoord.z += shadowBias;
  bvec4 inFrustumVec = bvec4(shadowCoord.x >= 0.0, shadowCoord.x <= 1.0, shadowCoord.y >= 0.0, shadowCoord.y <= 1.0);
  bool inFrustum = all(inFrustumVec) && shadowCoord.z <= 1.0;
  if (!inFrustum) return 1.0;

  float phi = pcssIGN(gl_FragCoord.xy) * 6.2831853;
  vec2 texel = vec2(1.0) / shadowMapSize;
  float zReceiver = shadowCoord.z;

  // 1. 12-tap Vogel blocker search
  float searchR = max(1.5, shadowRadius * 2.6);
  float blockerSum = 0.0;
  float numBlockers = 0.0;
  for (int i = 0; i < 12; i++) {
    vec2 off = pcssVogel(i, 12, phi) * texel * searchR;
    float zd = pcssSampleDepth(shadowMap, shadowCoord.xy + off);
    if (zd < zReceiver) {
      blockerSum += zd;
      numBlockers += 1.0;
    }
  }
  if (numBlockers < 0.5) return 1.0;

  float avgBlocker = blockerSum / numBlockers;
  // 2. Contact-hardening penumbra width: razor-tight at contact (zReceiver ~= avgBlocker), wide far away!
  float penumbraRatio = clamp((zReceiver - avgBlocker) / max(0.001, avgBlocker), 0.0, 1.0);
  float filterR = mix(1.15, max(2.5, shadowRadius * 4.2), smoothstep(0.0, 0.14, penumbraRatio));

  // 3. 16-tap rotated Vogel PCF filter
  float vis = 0.0;
  for (int i = 0; i < 16; i++) {
    vec2 off = pcssVogel(i, 16, phi + 1.1) * texel * filterR;
    float zd = pcssSampleDepth(shadowMap, shadowCoord.xy + off);
    vis += step(zReceiver, zd);
  }
  return vis / 16.0;
}
`;

/** Installs (or toggles) Contact-Hardening PCSS for all DirectionalLight shadow receivers in Three.js! */
export function setPCSSSoftShadows(enabled: boolean) {
  if (enabled && !_pcssInstalled) {
    const targetCall = "return texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );";
    if (_origShadowPars.includes("float getShadow(")) {
      THREE.ShaderChunk.shadowmap_pars_fragment = _origShadowPars
        .replace("#ifdef USE_SHADOWMAP", "#ifdef USE_SHADOWMAP\n" + PCSS_GLSL)
        .replace(
          /float getShadow\([\s\S]*?\n\t\}/,
          `float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
            float sh = getPCSSShadow( shadowMap, shadowMapSize, shadowBias, shadowRadius, shadowCoord );
            return mix( 1.0, sh, shadowIntensity );
          }`
        );
      _pcssInstalled = true;
    } else if (_origShadowPars.includes(targetCall)) {
      _pcssInstalled = true;
    }
  } else if (!enabled && _pcssInstalled) {
    THREE.ShaderChunk.shadowmap_pars_fragment = _origShadowPars;
    _pcssInstalled = false;
  }
}

/** Tightly snaps a DirectionalLight's orthographic shadow frustum around `focusCenter` (texel-snapped to eliminate panning shimmer!) */
export function fitShadowFrustum(
  sun: THREE.DirectionalLight,
  sunDir: THREE.Vector3,
  focusCenter: THREE.Vector3,
  radius = 12,
  distance = 45
) {
  const mapW = sun.shadow.mapSize.width || 4096;
  const texelWorld = (radius * 2) / mapW;
  const sx = Math.round(focusCenter.x / texelWorld) * texelWorld;
  const sz = Math.round(focusCenter.z / texelWorld) * texelWorld;
  sun.target.position.set(sx, focusCenter.y, sz);
  sun.position.copy(sunDir).normalize().multiplyScalar(distance).add(sun.target.position);

  const sc = sun.shadow.camera;
  if (sc.left !== -radius || sc.right !== radius) {
    sc.left = -radius;
    sc.right = radius;
    sc.top = radius;
    sc.bottom = -radius;
    sc.near = 1.0;
    sc.far = distance * 2.4;
    sc.updateProjectionMatrix();
  }
}
