// v6.0.0 Deterministic Zero-Download Procedural PBR Texture Suite
// Synthesizes tileable synchronized { map, normalMap, roughnessMap, heightMap } sets directly in memory
// with analytic Sobel height-to-tangent-normal conversion & 16x anisotropic filtering!
// Presets distilled from all 6 reference videos:
//   - "paverConcrete": staggered ashlar plaza tiles, mortar grooves, per-tile luminance jitter, aggregate speckle
//   - "wetAsphalt": dark aggregate noise + puddle/wear roughness breakup
//   - "mudStrata": gritty wet battlefield clay + pebbles + micro-cracks
//   - "gnarledBark": deep longitudinal bark fissures + moss/lichen mottling
//   - "weatheredPlanks": individual timber boards, wood-grain fibers, warm per-plank hue shift
//   - "armoredSteel": brushed steel grain + riveted weld seams + edge wear & rust patches
//   - "stuccoBrick": mottled Mediterranean plaster + subtle plaster troweling grain
//   - "diamondPlate": raised industrial checker-plate steel grating
import * as THREE from "three";

export type ProceduralPreset =
  | "paverConcrete"
  | "wetAsphalt"
  | "mudStrata"
  | "gnarledBark"
  | "weatheredPlanks"
  | "armoredSteel"
  | "stuccoBrick"
  | "diamondPlate";

export type ProceduralPBRSet = {
  map: THREE.DataTexture;
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
  heightMap: THREE.DataTexture;
};

const _cache = new Map<string, ProceduralPBRSet>();

// Periodic tileable lattice hash (wraps cleanly mod period!)
function pHash(ix: number, iy: number, period: number, seed: number): number {
  const wx = ((ix % period) + period) % period;
  const wy = ((iy % period) + period) % period;
  const n = Math.sin(wx * 127.1 + wy * 311.7 + seed * 53.3) * 43758.5453;
  return n - Math.floor(n);
}

function pNoise(u: number, v: number, freq: number, seed: number): number {
  const x = u * freq, y = v * freq;
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = pHash(ix, iy, freq, seed);
  const b = pHash(ix + 1, iy, freq, seed);
  const c = pHash(ix, iy + 1, freq, seed);
  const d = pHash(ix + 1, iy + 1, freq, seed);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function pFbm(u: number, v: number, baseFreq: number, octaves: number, seed: number): number {
  let amp = 0.5, freq = baseFreq, sum = 0, norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * pNoise(u, v, freq, seed + i * 19);
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / Math.max(1e-5, norm);
}

const clamp255 = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)));

/** Generates (and caches) a seamless tileable 256x256 or 512x512 PBR { map, normalMap, roughnessMap, heightMap } set! */
export function makeProceduralPBR(
  preset: ProceduralPreset,
  opts: { size?: number; repeat?: number; normalStrength?: number; seed?: number } = {}
): ProceduralPBRSet {
  const N = opts.size ?? 256;
  const rep = opts.repeat ?? 4;
  const nStr = opts.normalStrength ?? 2.4;
  const seed = opts.seed ?? 17;
  const key = `${preset}_${N}_${rep}_${nStr.toFixed(2)}_${seed}`;
  const hit = _cache.get(key);
  if (hit) return hit;

  const albedo = new Uint8Array(N * N * 4);
  const rough = new Uint8Array(N * N * 4);
  const heightF = new Float32Array(N * N);
  const heightU = new Uint8Array(N * N * 4);
  const normal = new Uint8Array(N * N * 4);

  for (let y = 0; y < N; y++) {
    const v = y / N;
    for (let x = 0; x < N; x++) {
      const u = x / N;
      const idx = y * N + x;
      let r = 0.5, g = 0.5, b = 0.5, rgh = 0.7, h = 0.5;

      const grain = pFbm(u, v, 32, 3, seed);
      const macro = pFbm(u, v, 6, 4, seed + 41);

      if (preset === "paverConcrete") {
        const rows = 6, cols = 3;
        const row = Math.floor(v * rows);
        const stag = (row % 2) * 0.5;
        const cu = (u * cols + stag) % 1;
        const cv = (v * rows) % 1;
        const colId = Math.floor((u * cols + stag)) % cols;
        const cellJit = (pHash(colId, row, 16, seed + 7) - 0.5) * 0.11;
        const mortarX = Math.min(cu, 1 - cu);
        const mortarY = Math.min(cv, 1 - cv);
        const groove = Math.min(1, Math.min(mortarX * 26, mortarY * 18));
        const base = 0.72 + cellJit + (grain - 0.5) * 0.10 + (macro - 0.5) * 0.08;
        const mShade = 0.42 + 0.58 * groove;
        r = base * 1.02 * mShade;
        g = base * 0.99 * mShade;
        b = base * 0.93 * mShade;
        h = groove * 0.75 + grain * 0.25;
        rgh = 0.80 + (1 - groove) * 0.14 + (grain - 0.5) * 0.10;
      } else if (preset === "wetAsphalt") {
        const spk = pNoise(u, v, 64, seed + 3);
        const wear = pFbm(u, v, 4, 4, seed + 11);
        const base = 0.20 + (spk - 0.5) * 0.09 + (macro - 0.5) * 0.06;
        r = base * 0.96; g = base * 0.99; b = base * 1.08;
        h = 0.45 + spk * 0.35 + macro * 0.20;
        rgh = 0.34 + wear * 0.48;
      } else if (preset === "mudStrata") {
        const grit = pNoise(u, v, 48, seed + 9);
        const wet = pFbm(u, v, 5, 4, seed + 23);
        const lum = 0.32 + (macro - 0.5) * 0.14 + (grit - 0.5) * 0.08;
        r = lum * 1.14; g = lum * 0.94; b = lum * 0.74;
        h = macro * 0.65 + grit * 0.35;
        rgh = 0.22 + wet * 0.66;
      } else if (preset === "gnarledBark") {
        const ridge = pFbm(u * 3.0, v * 0.45, 8, 4, seed + 5);
        const crack = Math.pow(ridge, 1.5);
        const moss = Math.max(0, pFbm(u, v, 5, 3, seed + 77) - 0.58) * 1.8;
        const lum = 0.22 + crack * 0.28 + (grain - 0.5) * 0.06;
        r = lum * 1.12 * (1 - moss * 0.4) + moss * 0.24;
        g = lum * 0.94 * (1 - moss * 0.2) + moss * 0.38;
        b = lum * 0.78 * (1 - moss * 0.4) + moss * 0.18;
        h = crack * 0.85 + grain * 0.15;
        rgh = 0.78 + (1 - crack) * 0.16;
      } else if (preset === "weatheredPlanks") {
        const planks = 6;
        const pid = Math.floor(v * planks);
        const pv = (v * planks) % 1;
        const seam = Math.min(1, Math.min(pv, 1 - pv) * 28);
        const fiber = pFbm(u * 0.35, v * 2.8, 16, 3, seed + pid * 7);
        const pJit = (pHash(pid, 1, 16, seed + 31) - 0.5) * 0.12;
        const base = (0.48 + pJit + (fiber - 0.5) * 0.14) * (0.35 + 0.65 * seam);
        r = base * 1.18; g = base * 0.92; b = base * 0.68;
        h = seam * 0.72 + fiber * 0.28;
        rgh = 0.62 + (1 - fiber) * 0.22;
      } else if (preset === "armoredSteel") {
        const brush = pNoise(u * 0.25, v * 4.0, 32, seed + 13);
        const rust = Math.max(0, pFbm(u, v, 6, 4, seed + 59) - 0.60) * 2.4;
        const seamX = Math.min(u, 1 - u) < 0.018 || Math.abs(v - 0.5) < 0.015 ? 0.55 : 1.0;
        const steel = (0.44 + (brush - 0.5) * 0.10 + (macro - 0.5) * 0.08) * seamX;
        r = steel * 0.94 * (1 - rust) + rust * 0.52;
        g = steel * 1.00 * (1 - rust) + rust * 0.26;
        b = steel * 1.10 * (1 - rust) + rust * 0.16;
        h = seamX * 0.75 + brush * 0.25;
        rgh = 0.26 + brush * 0.14 + rust * 0.52;
      } else if (preset === "stuccoBrick") {
        const trowel = pFbm(u, v, 14, 4, seed + 19);
        const base = 0.78 + (macro - 0.5) * 0.12 + (trowel - 0.5) * 0.08;
        r = base * 1.04; g = base * 0.98; b = base * 0.90;
        h = trowel * 0.65 + grain * 0.35;
        rgh = 0.86 + (grain - 0.5) * 0.08;
      } else {
        // diamondPlate
        const cellU = (u * 12) % 1, cellV = (v * 12) % 1;
        const alt = (Math.floor(u * 12) + Math.floor(v * 12)) % 2 === 0;
        const du = cellU - 0.5, dv = cellV - 0.5;
        const rotA = alt ? du + dv : du - dv;
        const rotB = alt ? du - dv : du + dv;
        const lug = Math.max(0, 1 - (Math.abs(rotA) * 3.2 + Math.abs(rotB) * 8.5));
        const bump = Math.min(1, lug * 1.8);
        const base = 0.46 + bump * 0.16 + (grain - 0.5) * 0.06;
        r = base * 0.96; g = base * 1.00; b = base * 1.06;
        h = 0.35 + bump * 0.60 + grain * 0.05;
        rgh = 0.38 - bump * 0.14 + (grain - 0.5) * 0.08;
      }

      heightF[idx] = h;
      const o = idx * 4;
      albedo[o] = clamp255(r);
      albedo[o + 1] = clamp255(g);
      albedo[o + 2] = clamp255(b);
      albedo[o + 3] = 255;

      const rv = clamp255(rgh);
      rough[o] = rv; rough[o + 1] = rv; rough[o + 2] = rv; rough[o + 3] = 255;

      const hv = clamp255(h);
      heightU[o] = hv; heightU[o + 1] = hv; heightU[o + 2] = hv; heightU[o + 3] = 255;
    }
  }

  // Analytic periodic Sobel height -> tangent-space normal map!
  for (let y = 0; y < N; y++) {
    const ym = (y - 1 + N) % N, yp = (y + 1) % N;
    for (let x = 0; x < N; x++) {
      const xm = (x - 1 + N) % N, xp = (x + 1) % N;
      const tl = heightF[ym * N + xm], tc = heightF[ym * N + x], tr = heightF[ym * N + xp];
      const ml = heightF[y * N + xm],                            mr = heightF[y * N + xp];
      const bl = heightF[yp * N + xm], bc = heightF[yp * N + x], br = heightF[yp * N + xp];
      const dX = ((tr + 2 * mr + br) - (tl + 2 * ml + bl)) * nStr;
      const dY = ((bl + 2 * bc + br) - (tl + 2 * tc + tr)) * nStr;
      const invLen = 1 / Math.hypot(dX, dY, 1.0);
      const nx = -dX * invLen * 0.5 + 0.5;
      const ny = -dY * invLen * 0.5 + 0.5;
      const nz = 1.0 * invLen * 0.5 + 0.5;
      const o = (y * N + x) * 4;
      normal[o] = clamp255(nx);
      normal[o + 1] = clamp255(ny);
      normal[o + 2] = clamp255(nz);
      normal[o + 3] = 255;
    }
  }

  const mkTex = (buf: Uint8Array, srgb: boolean) => {
    const t = new THREE.DataTexture(buf, N, N, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rep, rep);
    t.anisotropy = 16;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  };

  const out: ProceduralPBRSet = {
    map: mkTex(albedo, true),
    normalMap: mkTex(normal, false),
    roughnessMap: mkTex(rough, false),
    heightMap: mkTex(heightU, false),
  };
  _cache.set(key, out);
  return out;
}
