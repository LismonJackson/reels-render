// v5.0.0 Photorealistic 3D-World + 2D-Cast Realism Kit (distilled from forensic study of viral 9:16 cartoon reels):
//   - makeSkyEnv(): Time-of-day procedural Sky/Sun/Ground PMREM IBL dome (replaces flat white-box RoomEnvironment!)
//   - applyRealismShader(): World-space PBR ground-edge dirt/AO + up-vector snow/frost accumulation + micro-roughness breakup
//   - makeVolumetricLamp(): Practical warm tungsten / cyan LED PointLight + glowing bulb + Fresnel-faded additive light cone
//   - makeFoliageHedge(): Multi-cluster organic leaf-tuft bushes & hedges (never smooth spheres!)
//   - makeSnowCap(): Pillowy beveled 3D snow cushion with cool cyan-blue subsurface underside & sunlit specular crest
//   - GRADE_CINEMATIC_DAY / GOLDEN / DUSK: Calibrated filmic split-tone presets for GradeEffect
import * as THREE from "three";
import { NOINK } from "./ink";
import type { GradeParams } from "./grade";

export type EnvMood = "day" | "golden" | "dusk" | "night";

/** Calibrated filmic split-tone color grades (lifted cool-blue shadow toe + warm sunlit highlights, zero crush!) */
export const GRADE_CINEMATIC_DAY: GradeParams = {
  ky: [0.024, 0.135, 0.305, 0.565, 0.815, 0.942, 1.0],
  sat: [0.94, 1.08, 1.04],
  tintS: [0.014, -0.008],   // cool sky-blue shadows
  tintM: [-0.004, 0.004],   // subtly warm natural mids
  tintH: [-0.008, 0.006],   // crisp sunlit cream highlights
  vig: [0.10, 0.48],
};

export const GRADE_CINEMATIC_GOLDEN: GradeParams = {
  ky: [0.026, 0.142, 0.320, 0.585, 0.830, 0.948, 1.0],
  sat: [0.92, 1.12, 1.10],
  tintS: [0.022, -0.010],   // cool slate-blue sunrise shadows
  tintM: [-0.010, 0.010],   // warm amber midtones
  tintH: [-0.014, 0.012],   // peach-gold highlight rolloff
  vig: [0.13, 0.44],
};

export const GRADE_CINEMATIC_DUSK: GradeParams = {
  ky: [0.030, 0.132, 0.295, 0.545, 0.805, 0.940, 1.0],
  sat: [0.98, 1.08, 1.06],
  tintS: [0.028, -0.012],   // deep luminous cobalt-blue dusk/night shadows
  tintM: [0.008, -0.004],   // cool twilight mids
  tintH: [-0.012, 0.014],   // warm 2700K practical tungsten highlights
  vig: [0.15, 0.42],
};

export function gradeForMood(mood: EnvMood): GradeParams {
  if (mood === "golden") return GRADE_CINEMATIC_GOLDEN;
  if (mood === "dusk" || mood === "night") return GRADE_CINEMATIC_DUSK;
  return GRADE_CINEMATIC_DAY;
}

/** Procedural Time-of-Day Sky/Sun/Ground PMREM IBL Environment (authentic reflections on metal, brass, glass, wet paint, snow!) */
export function makeSkyEnv(gl: THREE.WebGLRenderer, mood: EnvMood = "day"): THREE.WebGLRenderTarget {
  const envScene = new THREE.Scene();
  const palettes: Record<EnvMood, { top: string; hor: string; gnd: string; sun: string; sunDir: [number, number, number]; sunI: number }> = {
    day:    { top: "#2d6fd6", hor: "#c8e2f8", gnd: "#787058", sun: "#fff4d8", sunDir: [-0.55, 0.65, -0.52], sunI: 2.6 },
    golden: { top: "#2b4f8c", hor: "#f5c288", gnd: "#645848", sun: "#ffd090", sunDir: [-0.72, 0.24, -0.64], sunI: 3.0 },
    dusk:   { top: "#152544", hor: "#4a6c9e", gnd: "#2a3954", sun: "#ffb468", sunDir: [-0.65, 0.16, -0.74], sunI: 1.8 },
    night:  { top: "#0c162c", hor: "#23395c", gnd: "#142038", sun: "#8cb4ec", sunDir: [0.45, 0.55, -0.70],  sunI: 1.2 },
  };
  const pal = palettes[mood];
  const domeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      cTop: { value: new THREE.Color(pal.top) },
      cHor: { value: new THREE.Color(pal.hor) },
      cGnd: { value: new THREE.Color(pal.gnd) },
      cSun: { value: new THREE.Color(pal.sun) },
      uSunDir: { value: new THREE.Vector3(...pal.sunDir).normalize() },
      uSunI: { value: pal.sunI },
    },
    vertexShader: "varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `
      uniform vec3 cTop, cHor, cGnd, cSun, uSunDir; uniform float uSunI; varying vec3 vD;
      void main() {
        vec3 d = normalize(vD);
        vec3 col = d.y >= 0.0
          ? mix(cHor, cTop, smoothstep(0.0, 0.65, d.y))
          : mix(cHor * 0.72, cGnd, smoothstep(0.0, -0.45, d.y));
        float s = max(dot(d, uSunDir), 0.0);
        col += cSun * uSunI * (pow(s, 14.0) * 0.35 + smoothstep(0.985, 0.996, s) * 1.4);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), domeMat));
  // Subtle warm practical bounce card in dusk/night so metallic undersides catch warm tungsten glints
  if (mood === "dusk" || mood === "night") {
    const warmCard = new THREE.Mesh(
      new THREE.PlaneGeometry(6, 4),
      new THREE.MeshBasicMaterial({ color: "#ff9d42", side: THREE.DoubleSide })
    );
    warmCard.position.set(4, 1.5, 6);
    warmCard.lookAt(0, 1, 0);
    envScene.add(warmCard);
  }
  const pmrem = new THREE.PMREMGenerator(gl);
  const rt = pmrem.fromScene(envScene, 0.02);
  domeMat.dispose();
  pmrem.dispose();
  return rt;
}

export type RealismShaderOpts = {
  groundY?: number;          // world Y of ground contact dirt/AO fade (default 0.0)
  groundAOHeight?: number;   // height in meters of contact grime/AO fade (default 0.30)
  groundAOStrength?: number; // 0..0.45 darkening at base contact (default 0.22)
  snowAmount?: number;       // 0..1 world-up frost/snow accumulation on top faces (default 0.0)
  snowColor?: string;        // tint for accumulated snow/frost (default "#d8e6f8")
  roughBreakup?: number;     // 0..0.25 world-space micro-roughness weathering variation (default 0.12)
  grimeTint?: string;        // subtle dirt/AO tint near base (default "#242c38")
};

/** Injects world-space ground-contact dirt/AO, optional up-vector snow/frost accumulation, and micro-roughness weathering
 *  into every MeshStandardMaterial / MeshPhysicalMaterial in a subtree — turns clean 3D props into tactile film miniatures! */
export function applyRealismShader(root: THREE.Object3D, opts: RealismShaderOpts = {}) {
  const {
    groundY = 0.0,
    groundAOHeight = 0.30,
    groundAOStrength = 0.22,
    snowAmount = 0.0,
    snowColor = "#d8e6f8",
    roughBreakup = 0.12,
  } = opts;
  const snowCol = new THREE.Color(snowColor);
  const cacheKey = `real5_${groundY.toFixed(2)}_${groundAOHeight.toFixed(2)}_${groundAOStrength.toFixed(2)}_${snowAmount.toFixed(2)}_${roughBreakup.toFixed(2)}`;

  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const raw of mats) {
      const m = raw as THREE.MeshStandardMaterial;
      if (!m || (!m.isMeshStandardMaterial && !(m as THREE.MeshPhysicalMaterial).isMeshPhysicalMaterial)) continue;
      if (m.transparent && m.opacity < 0.5) continue; // skip glass/beams
      if ((m.userData as { _real5?: boolean })._real5) continue;
      (m.userData as { _real5?: boolean })._real5 = true;
      const prevCompile = m.onBeforeCompile;
      m.onBeforeCompile = (sh, renderer) => {
        if (prevCompile) prevCompile(sh, renderer);
        sh.uniforms.uRealGroundY = { value: groundY };
        sh.uniforms.uRealAOHeight = { value: Math.max(0.05, groundAOHeight) };
        sh.uniforms.uRealAOStr = { value: groundAOStrength };
        sh.uniforms.uRealSnow = { value: snowAmount };
        sh.uniforms.uRealSnowCol = { value: snowCol };
        sh.uniforms.uRealRoughB = { value: roughBreakup };

        sh.vertexShader = sh.vertexShader
          .replace("#include <common>", "#include <common>\nvarying vec3 vRealWPos;\nvarying vec3 vRealWNorm;")
          .replace(
            "#include <worldpos_vertex>",
            "#include <worldpos_vertex>\nvRealWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvRealWNorm = normalize(mat3(modelMatrix) * objectNormal);"
          );

        sh.fragmentShader = sh.fragmentShader
          .replace(
            "#include <common>",
            `#include <common>
            uniform float uRealGroundY, uRealAOHeight, uRealAOStr, uRealSnow, uRealRoughB;
            uniform vec3 uRealSnowCol;
            varying vec3 vRealWPos, vRealWNorm;
            float realHash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
            float realNoise2(vec2 p) {
              vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
              return mix(mix(realHash2(i), realHash2(i + vec2(1.0, 0.0)), f.x),
                         mix(realHash2(i + vec2(0.0, 1.0)), realHash2(i + vec2(1.0, 1.0)), f.x), f.y);
            }`
          )
          .replace(
            "#include <color_fragment>",
            `#include <color_fragment>
            {
              float nMacro = realNoise2(vRealWPos.xz * 1.8 + vRealWPos.y * 0.7);
              float nMicro = realNoise2(vRealWPos.xz * 9.5 + vRealWPos.y * 5.2);
              // Ground-edge contact grime & ambient occlusion darkening near groundY
              float gAO = smoothstep(0.0, uRealAOHeight, vRealWPos.y - uRealGroundY);
              diffuseColor.rgb *= mix(1.0 - uRealAOStr, 1.0, gAO);
              // Subtle painterly macro weathering variation (prevents sterile plastic flatness)
              diffuseColor.rgb *= (0.95 + 0.10 * nMacro);
              // Optional world-up snow / frost accumulation on top-facing surfaces
              if (uRealSnow > 0.005) {
                float upMask = smoothstep(0.56, 0.86, vRealWNorm.y + (nMicro - 0.5) * 0.22) * uRealSnow;
                diffuseColor.rgb = mix(diffuseColor.rgb, uRealSnowCol, upMask);
              }
            }`
          )
          .replace(
            "#include <roughnessmap_fragment>",
            `#include <roughnessmap_fragment>
            {
              float nR = realNoise2(vRealWPos.xz * 7.5 + vRealWPos.y * 4.0);
              roughnessFactor = clamp(roughnessFactor + (nR - 0.5) * 2.0 * uRealRoughB, 0.06, 0.96);
              if (uRealSnow > 0.005) {
                float upM = smoothstep(0.56, 0.86, vRealWNorm.y + (nR - 0.5) * 0.22) * uRealSnow;
                roughnessFactor = mix(roughnessFactor, 0.44, upM);
              }
            }`
          );
      };
      m.customProgramCacheKey = () => cacheKey;
      m.needsUpdate = true;
    }
  });
}

/** Practical Warm Tungsten or Cyan LED Lamp with Glowing Emissive Bulb + Additive Fresnel Volumetric Cone */
export function makeVolumetricLamp(opts: {
  pos: THREE.Vector3;
  color?: string;
  intensity?: number;
  distance?: number;
  coneLength?: number;
  coneRadius?: number;
  coneOpacity?: number;
  bulbRadius?: number;
  dir?: THREE.Vector3;
}) {
  const {
    pos, color = "#ff9d3b", intensity = 10, distance = 11,
    coneLength = 3.6, coneRadius = 1.65, coneOpacity = 0.22, bulbRadius = 0.11,
    dir = new THREE.Vector3(0, -1, 0),
  } = opts;
  const group = new THREE.Group();
  group.position.copy(pos);

  const light = new THREE.PointLight(color, intensity, distance, 1.7);
  group.add(light);

  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(bulbRadius, 12, 10),
    new THREE.MeshBasicMaterial({ color, fog: false })
  );
  bulb.layers.set(NOINK);
  group.add(bulb);

  const coneGeo = new THREE.CylinderGeometry(bulbRadius * 0.8, coneRadius, coneLength, 28, 1, true);
  coneGeo.translate(0, -coneLength / 2, 0);
  const coneMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uCol: { value: new THREE.Color(color) },
      uOp: { value: coneOpacity },
    },
    vertexShader: `
      varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vV = -mv.xyz;
        vN = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uCol; uniform float uOp;
      varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main() {
        float fres = pow(abs(dot(normalize(vN), normalize(vV))), 1.9);
        float along = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
        float a = uOp * fres * along;
        gl_FragColor = vec4(uCol * a, 1.0);
      }
    `,
  });
  const cone = new THREE.Mesh(coneGeo, coneMat);
  cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.clone().normalize());
  cone.layers.set(NOINK);
  cone.renderOrder = 4;
  group.add(cone);

  return { group, light, bulb, cone };
}

/** Organic Multi-Cluster Foliage Hedge / Bush (self-shadowing leaf clusters, never bare smooth spheres!) */
export function makeFoliageHedge(opts: {
  width: number; height: number; depth: number;
  baseColor?: string; tipColor?: string; seed?: number;
}) {
  const { width, height, depth, baseColor = "#2f5d24", tipColor = "#6ca636", seed = 17 } = opts;
  const group = new THREE.Group();
  const h = (i: number, s: number) => {
    const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  const coreMat = new THREE.MeshStandardMaterial({ color: baseColor, roughness: 0.90 });
  const core = new THREE.Mesh(new THREE.BoxGeometry(width * 0.86, height * 0.84, depth * 0.82), coreMat);
  core.position.y = height * 0.42;
  core.castShadow = true; core.receiveShadow = true;
  group.add(core);

  const leafGeo = new THREE.IcosahedronGeometry(1, 1);
  const count = Math.min(180, Math.max(55, Math.round(width * height * 65)));
  const cBase = new THREE.Color(baseColor);
  const cTip = new THREE.Color(tipColor);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.86, flatShading: true });
  const inst = new THREE.InstancedMesh(leafGeo, mat, count);
  inst.castShadow = true; inst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const px = (h(i, seed) - 0.5) * width;
    const py = 0.12 + h(i, seed + 1) * (height - 0.12);
    const pz = (h(i, seed + 2) - 0.5) * depth;
    const r = 0.08 + h(i, seed + 3) * 0.075;
    dummy.position.set(px, py, pz);
    dummy.rotation.set(h(i, seed + 4) * 6, h(i, seed + 5) * 6, h(i, seed + 6) * 6);
    dummy.scale.set(r * 1.25, r * 0.82, r * 1.10);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
    col.copy(cBase).lerp(cTip, Math.min(1, (py / height) * 0.85 + h(i, seed + 7) * 0.25));
    inst.setColorAt(i, col);
  }
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  group.add(inst);
  return group;
}

/** Pillowy 3D Snow Cap / Cushion (warm sunlit crest + cool cyan-blue subsurface underside!) */
export function makeSnowCap(width: number, height: number, depth: number) {
  const geo = new THREE.BoxGeometry(width, height, depth, 10, 4, 10);
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const nx = x / Math.max(0.01, width * 0.5);
    const nz = z / Math.max(0.01, depth * 0.5);
    const edgeRound = Math.max(0, 1 - 0.35 * (nx * nx + nz * nz));
    const puff = 0.03 * Math.sin(x * 4.2 + z * 3.1);
    const ny = y > 0 ? y * (0.65 + 0.45 * edgeRound) + puff : y * 0.85;
    p.setXYZ(i, x, ny, z);
  }
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({
    color: "#edf3fc",
    roughness: 0.46,
    metalness: 0.0,
    emissive: "#5e7fb0",
    emissiveIntensity: 0.14, // subtle cool cyan-blue snow subsurface scatter!
  });
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
