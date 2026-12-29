// v6.0.0 Physical Subsurface Scattering (SSS) & View-Dependent Back-Lit Translucency Shader
// Distilled from:
//   - "Real Style" (golden-hour backlit tree canopies, grass tips, lampshades & glowing red alarm domes)
//   - "Japan Window" (translucent red paper chochin lanterns, frosted TUC exchange window, glowing lightboxes)
//   - "WWI Tree" (warm amber light bleeding through thin split bark edges & canvas tents)
//   - "Trains in Winter" (cool cyan-blue subsurface snow cushions & warm sunlit snow crests)
//
// Implements Colin Barre-Brisebois / Frostbite fast translucency + soft wrap-diffuse on any MeshStandardMaterial
// or MeshPhysicalMaterial (including InstancedMesh & alpha-cut foliage canopies!).
import * as THREE from "three";

export type SubsurfaceOpts = {
  tint?: THREE.ColorRepresentation;  // scattered internal color (e.g. "#a8e848" foliage, "#ff8430" lantern/wood, "#6a98d8" snow)
  thickness?: number;                // 0..1 translucency thickness multiplier (default 0.65)
  power?: number;                    // forward-scatter tightness exponent (default 3.2)
  distortion?: number;               // normal distortion of light vector 0..1 (default 0.35)
  scale?: number;                    // overall back-lit glow gain (default 0.85)
  wrap?: number;                     // wrap-diffuse terminator softening 0..0.8 (default 0.38)
  ambientScatter?: number;           // subtle omnidirectional internal scatter (default 0.12)
};

/** Injects view-dependent back-lit subsurface translucency & wrap-diffuse into every Standard/Physical material in `root`! */
export function applySubsurfaceScattering(root: THREE.Object3D, opts: SubsurfaceOpts = {}) {
  const tint = new THREE.Color(opts.tint ?? "#9ee04c");
  const thickness = opts.thickness ?? 0.65;
  const power = opts.power ?? 3.2;
  const distortion = opts.distortion ?? 0.35;
  const scale = opts.scale ?? 0.85;
  const wrap = opts.wrap ?? 0.38;
  const amb = opts.ambientScatter ?? 0.12;
  const key = `sss6_${tint.getHexString()}_${thickness.toFixed(2)}_${power.toFixed(1)}_${wrap.toFixed(2)}`;

  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const raw of mats) {
      const m = raw as THREE.MeshStandardMaterial;
      if (!m || (!m.isMeshStandardMaterial && !(m as THREE.MeshPhysicalMaterial).isMeshPhysicalMaterial)) continue;
      if ((m.userData as { _sss6?: boolean })._sss6) continue;
      (m.userData as { _sss6?: boolean })._sss6 = true;

      const prev = m.onBeforeCompile;
      m.onBeforeCompile = (sh, renderer) => {
        if (prev) prev(sh, renderer);
        sh.uniforms.uSSSTint = { value: tint };
        sh.uniforms.uSSSParams = { value: new THREE.Vector4(thickness * scale, power, distortion, wrap) };
        sh.uniforms.uSSSAmb = { value: amb };

        sh.fragmentShader = sh.fragmentShader
          .replace(
            "#include <common>",
            `#include <common>
            uniform vec3 uSSSTint;
            uniform vec4 uSSSParams; // x = gain, y = power, z = distortion, w = wrap
            uniform float uSSSAmb;`
          )
          .replace(
            "#include <lights_fragment_end>",
            `#include <lights_fragment_end>
            {
              vec3 sssV = normalize(vViewPosition);
              vec3 sssTotal = diffuseColor.rgb * uSSSTint * uSSSAmb;
              #if NUM_DIR_LIGHTS > 0
              for (int i = 0; i < NUM_DIR_LIGHTS; i++) {
                vec3 sssL = directionalLights[i].direction;
                vec3 sssCol = directionalLights[i].color;
                // 1. Wrap-diffuse lift across harsh shadow terminator
                float ndlRaw = dot(geometryNormal, sssL);
                float wrapTerm = max(0.0, (ndlRaw + uSSSParams.w) / (1.0 + uSSSParams.w)) - max(0.0, ndlRaw);
                // 2. View-dependent back-lit forward scattering (glows vibrantly when looking toward light!)
                vec3 backH = normalize(sssL + geometryNormal * uSSSParams.z);
                float backVdotH = pow(clamp(dot(sssV, -backH), 0.0, 1.0), uSSSParams.y);
                sssTotal += sssCol * diffuseColor.rgb * uSSSTint * (wrapTerm * 0.55 + backVdotH * uSSSParams.x);
              }
              #endif
              #if NUM_POINT_LIGHTS > 0
              for (int i = 0; i < NUM_POINT_LIGHTS; i++) {
                vec3 lVec = pointLights[i].position - (-vViewPosition);
                float lDist = length(lVec);
                if (pointLights[i].distance <= 0.0 || lDist < pointLights[i].distance) {
                  vec3 pL = lVec / max(0.001, lDist);
                  float att = pow(clamp(1.0 - lDist / max(0.01, pointLights[i].distance), 0.0, 1.0), pointLights[i].decay);
                  vec3 pBackH = normalize(pL + geometryNormal * uSSSParams.z);
                  float pBack = pow(clamp(dot(sssV, -pBackH), 0.0, 1.0), uSSSParams.y);
                  float pWrap = max(0.0, (dot(geometryNormal, pL) + uSSSParams.w) / (1.0 + uSSSParams.w));
                  sssTotal += pointLights[i].color * att * diffuseColor.rgb * uSSSTint * (pWrap * 0.25 + pBack * uSSSParams.x * 0.85);
                }
              }
              #endif
              reflectedLight.directDiffuse += sssTotal;
            }`
          );
      };
      const prevKey = m.customProgramCacheKey?.bind(m);
      m.customProgramCacheKey = () => (prevKey ? prevKey() + "_" : "") + key;
      m.needsUpdate = true;
    }
  });
}
