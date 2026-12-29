// v6.0.0 Analytic & Procedural Vertex Displacement Kit
// Distilled from "WWI Tree" (craters, mud trenches, gnarled root-flared bark ridges),
// "Cart Army" (eroded valley hills, gravel berms), and "Real Style" (raised industrial grating, furrowed lawns).
// Exposes exact deterministic `heightAt(x, z)` and `normalAt(x, z)` so characters, instanced grass/foliage,
// scattered props, physics bodies, and water-table planar reflection puddles align with sub-millimeter precision!
import * as THREE from "three";
import { NOINK } from "./ink";

function hash2(ix: number, iz: number, seed: number): number {
  const n = Math.sin(ix * 127.1 + iz * 311.7 + seed * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

function valueNoise2(x: number, z: number, seed: number): number {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz, seed);
  const b = hash2(ix + 1, iz, seed);
  const c = hash2(ix, iz + 1, seed);
  const d = hash2(ix + 1, iz + 1, seed);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

export function fbm2(x: number, z: number, octaves = 4, seed = 11): number {
  let amp = 0.5, freq = 1.0, sum = 0.0, norm = 0.0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * (valueNoise2(x * freq, z * freq, seed + i * 17) * 2 - 1);
    norm += amp;
    amp *= 0.5;
    freq *= 2.03;
  }
  return sum / Math.max(1e-5, norm);
}

const smoothstep = (e0: number, e1: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0 || 1e-6)));
  return t * t * (3 - 2 * t);
};

export type CraterSpec = {
  x: number;
  z: number;
  radius: number;
  depth: number;
  rimHeight?: number;
};

export type ChannelSpec = {
  x0: number; z0: number;
  x1: number; z1: number;
  width: number;
  depth: number;     // positive = sunken rut/trench/riverbed; negative = raised road berm!
};

export type DisplacedTerrainOpts = {
  size?: [number, number];
  segments?: [number, number];
  baseY?: number;
  hillAmp?: number;
  hillFreq?: number;
  microAmp?: number;
  microFreq?: number;
  craters?: CraterSpec[];
  channels?: ChannelSpec[];
  flattenBox?: { minX: number; maxX: number; minZ: number; maxZ: number; blend?: number; targetY?: number };
  dryColor?: THREE.ColorRepresentation;
  wetColor?: THREE.ColorRepresentation;
  highColor?: THREE.ColorRepresentation;
  waterY?: number;               // heights near/below waterY darken & turn glossy wet!
  map?: THREE.Texture;
  normalMap?: THREE.Texture;
  roughnessMap?: THREE.Texture;
  tileRepeat?: number;
  seed?: number;
};

/** Builds a high-resolution vertex-displaced 3D terrain mesh + analytic `heightAt(x, z)` / `normalAt(x, z)` queries! */
export function makeDisplacedTerrain(opts: DisplacedTerrainOpts = {}) {
  const size = opts.size ?? [80, 80];
  const segs = opts.segments ?? [160, 160];
  const baseY = opts.baseY ?? 0.0;
  const hillAmp = opts.hillAmp ?? 0.45;
  const hillFreq = opts.hillFreq ?? 0.075;
  const microAmp = opts.microAmp ?? 0.075;
  const microFreq = opts.microFreq ?? 0.55;
  const craters = opts.craters ?? [];
  const channels = opts.channels ?? [];
  const flat = opts.flattenBox;
  const seed = opts.seed ?? 37;

  const heightAt = (x: number, z: number): number => {
    let h = baseY
      + fbm2(x * hillFreq, z * hillFreq, 4, seed) * hillAmp
      + fbm2(x * microFreq, z * microFreq, 3, seed + 101) * microAmp;

    for (const c of craters) {
      const d = Math.hypot(x - c.x, z - c.z);
      if (d < c.radius * 1.55) {
        const bowl = smoothstep(c.radius, 0.0, d);
        const rim = (c.rimHeight ?? c.depth * 0.28) * Math.exp(-Math.pow((d - c.radius * 1.02) / (c.radius * 0.28), 2));
        h += -c.depth * bowl * bowl + rim;
      }
    }

    for (const ch of channels) {
      const dx = ch.x1 - ch.x0, dz = ch.z1 - ch.z0;
      const l2 = dx * dx + dz * dz || 1e-6;
      const t = Math.max(0, Math.min(1, ((x - ch.x0) * dx + (z - ch.z0) * dz) / l2));
      const px = ch.x0 + t * dx, pz = ch.z0 + t * dz;
      const dist = Math.hypot(x - px, z - pz);
      if (dist < ch.width * 1.4) {
        const profile = smoothstep(ch.width, ch.width * 0.25, dist);
        h -= ch.depth * profile;
      }
    }

    if (flat) {
      const bl = flat.blend ?? 1.5;
      const ox = Math.max(0, flat.minX - x, x - flat.maxX);
      const oz = Math.max(0, flat.minZ - z, z - flat.maxZ);
      const od = Math.hypot(ox, oz);
      const k = 1 - smoothstep(0.0, bl, od);
      if (k > 0) h = h * (1 - k) + (flat.targetY ?? baseY) * k;
    }
    return h;
  };

  const normalAt = (x: number, z: number, out = new THREE.Vector3()): THREE.Vector3 => {
    const e = 0.12;
    const hL = heightAt(x - e, z), hR = heightAt(x + e, z);
    const hD = heightAt(x, z - e), hU = heightAt(x, z + e);
    return out.set(hL - hR, 2 * e, hD - hU).normalize();
  };

  const geo = new THREE.PlaneGeometry(size[0], size[1], segs[0], segs[1]);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const cols = new Float32Array(pos.count * 3);
  const cDry = new THREE.Color(opts.dryColor ?? "#6e5c46");
  const cWet = new THREE.Color(opts.wetColor ?? "#362b22");
  const cHigh = new THREE.Color(opts.highColor ?? "#87765a");
  const tmpC = new THREE.Color();
  const tmpN = new THREE.Vector3();
  const waterY = opts.waterY ?? -999;
  const rep = opts.tileRepeat ?? Math.max(4, Math.round(size[0] / 3.5));

  const nArr = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const wx = pos.getX(i);
    const wz = -pos.getY(i);
    const wy = heightAt(wx, wz);
    // In local PlaneGeometry (before -PI/2 X rotation), local +Z becomes world +Y!
    pos.setZ(i, wy);
    uv.setXY(i, (wx / size[0] + 0.5) * rep, (wz / size[1] + 0.5) * rep);

    normalAt(wx, wz, tmpN);
    // World normal (nx, ny, nz) -> local PlaneGeometry normal (nx, nz, ny) before -PI/2 X rotation!
    nArr[i * 3] = tmpN.x;
    nArr[i * 3 + 1] = -tmpN.z;
    nArr[i * 3 + 2] = tmpN.y;

    const wetK = waterY > -900 ? smoothstep(waterY + 0.28, waterY - 0.04, wy) : 0;
    const highK = smoothstep(baseY, baseY + Math.max(0.2, hillAmp * 0.8), wy);
    tmpC.copy(cDry).lerp(cHigh, highK).lerp(cWet, wetK);
    cols[i * 3] = tmpC.r;
    cols[i * 3 + 1] = tmpC.g;
    cols[i * 3 + 2] = tmpC.b;
  }
  geo.setAttribute("normal", new THREE.BufferAttribute(nArr, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(cols, 3));

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: opts.map ?? null,
    normalMap: opts.normalMap ?? null,
    roughnessMap: opts.roughnessMap ?? null,
    roughness: 0.84,
    metalness: 0.02,
  });

  // Height-driven wet clay specular sheen near waterY (matches WWI Tree mud basins!)
  if (waterY > -900) {
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uDispWaterY = { value: waterY };
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying float vDispWY;")
        .replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvDispWY = (modelMatrix * vec4(transformed, 1.0)).y;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform float uDispWaterY;\nvarying float vDispWY;")
        .replace(
          "#include <roughnessmap_fragment>",
          `#include <roughnessmap_fragment>
          {
            float wSheen = smoothstep(uDispWaterY + 0.26, uDispWaterY - 0.03, vDispWY);
            roughnessFactor = mix(roughnessFactor, 0.11, wSheen);
          }`
        );
    };
    mat.customProgramCacheKey = () => `dispMud_${waterY.toFixed(2)}`;
  }

  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  mesh.layers.set(NOINK);

  return { mesh, mat, geo, heightAt, normalAt };
}

/** Displaces a high-segment Cylindrical Tree Trunk with deep vertical bark fissures, root buttress flares & gnarl twists! */
export function makeDisplacedTreeTrunk(opts: {
  height?: number;
  radiusBottom?: number;
  radiusTop?: number;
  ridgeDepth?: number;
  rootFlare?: number;
  bend?: number;
  material: THREE.Material;
  seed?: number;
}) {
  const {
    height = 3.8, radiusBottom = 0.42, radiusTop = 0.24,
    ridgeDepth = 0.075, rootFlare = 0.28, bend = 0.18, material, seed = 53,
  } = opts;
  const geo = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, 44, 36, false);
  geo.translate(0, height / 2, 0);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const uY = y / Math.max(0.01, height);
    const theta = Math.atan2(z, x);
    const r = Math.hypot(x, z);
    if (r > 1e-4) {
      const barkFurrow = Math.pow(1 - Math.abs(fbm2(Math.cos(theta) * 3.8 + seed, y * 0.95 + Math.sin(theta) * 3.8, 3, seed)), 2.0);
      const roots = Math.exp(-y * 1.65) * rootFlare * (0.55 + 0.45 * Math.cos(theta * 5.0 + seed));
      // Smoothly taper top 18% of trunk so it merges organically into foliage canopy with zero flat cylinder cap!
      const topTaper = uY > 0.82 ? Math.max(0.08, 1 - Math.pow((uY - 0.82) / 0.18, 1.6) * 0.85) : 1.0;
      const nr = (r + barkFurrow * ridgeDepth + roots) * topTaper;
      const swayX = Math.sin(uY * Math.PI * 0.85) * bend;
      pos.setXYZ(i, (x / r) * nr + swayX, y, (z / r) * nr);
    }
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
