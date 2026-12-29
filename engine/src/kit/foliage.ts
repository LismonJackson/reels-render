// v6.0.0 Alpha-Cut Botanical Foliage Kit (Outward Spherical-Transfer Bent Normals + Scalloped Cutout Shadows + Wind!)
// Distilled from "Real Style", "Wi-Fi House", "Cart Army", and "WWI Tree":
//   - SDF-painted crisp alpha-cut leaf-cluster, pine-bough, fern-frond, and grass-tuft CanvasTextures
//   - Outward spherical-transfer normals (vertex normals blend 75% toward normalize(pos - canopyCenter) so intersecting
//     alpha cards shade like a lush volumetric Pixar tree crown rather than flat crossing cards!)
//   - Matching alphaTest=0.46 customDepthMaterial so every tree, bush, and tuft casts real leaf-dappled shadows
//     and writes clean depth for LensBlur bokeh & planar reflections!
import * as THREE from "three";

export type FoliageSpriteKind = "leafCluster" | "pineBough" | "grassTuft";

const _texCache = new Map<string, THREE.CanvasTexture>();

function fHash(i: number, s: number): number {
  const n = Math.sin(i * 127.1 + s * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

/** Synthesizes a high-res alpha-cut botanical sprite texture (256x256) with rich inner-AO to sunlit-tip gradients! */
export function makeAlphaFoliageTex(
  kind: FoliageSpriteKind,
  opts: { darkColor?: string; midColor?: string; tipColor?: string; seed?: number } = {}
): THREE.CanvasTexture {
  const dark = opts.darkColor ?? (kind === "pineBough" ? "#19382c" : "#224d1e");
  const mid = opts.midColor ?? (kind === "pineBough" ? "#2d5c46" : "#44842c");
  const tip = opts.tipColor ?? (kind === "pineBough" ? "#5d9675" : "#8ac944");
  const seed = opts.seed ?? 29;
  const key = `${kind}_${dark}_${mid}_${tip}_${seed}`;
  const hit = _texCache.get(key);
  if (hit) return hit;

  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const g = c.getContext("2d")!;
  g.clearRect(0, 0, 256, 256);

  if (kind === "grassTuft") {
    const blades = 17;
    for (let i = 0; i < blades; i++) {
      const u = i / (blades - 1);
      const x0 = 128 + (u - 0.5) * 96 + (fHash(i, seed) - 0.5) * 14;
      const lean = (u - 0.5) * 95 + (fHash(i, seed + 1) - 0.5) * 32;
      const h = 145 + fHash(i, seed + 2) * 85;
      const w = 8 + fHash(i, seed + 3) * 6;
      const grad = g.createLinearGradient(x0, 252, x0 + lean, 252 - h);
      grad.addColorStop(0, dark);
      grad.addColorStop(0.55, mid);
      grad.addColorStop(1, tip);
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(x0 - w, 254);
      g.quadraticCurveTo(x0 + lean * 0.35 - w * 0.35, 254 - h * 0.55, x0 + lean, 254 - h);
      g.quadraticCurveTo(x0 + lean * 0.35 + w * 0.45, 254 - h * 0.55, x0 + w, 254);
      g.closePath();
      g.fill();
    }
  } else {
    // Layered organic ruffled leaf cluster / pine bough (dark core -> mid leaves -> bright outer rim leaves!)
    const count = kind === "pineBough" ? 46 : 36;
    for (let i = 0; i < count; i++) {
      const layer = i / count; // 0 = inner core, 1 = outer sunlit tips
      const ang = fHash(i, seed) * Math.PI * 2;
      const rad = (0.12 + Math.pow(fHash(i, seed + 1), 0.75) * 0.72) * 94;
      const lx = 128 + Math.cos(ang) * rad;
      const ly = 128 + Math.sin(ang) * rad;
      const rot = ang + (fHash(i, seed + 2) - 0.5) * 0.9;
      const rw = kind === "pineBough" ? 11 + fHash(i, seed + 3) * 8 : 22 + fHash(i, seed + 3) * 14;
      const rh = kind === "pineBough" ? 36 + fHash(i, seed + 4) * 18 : 34 + fHash(i, seed + 4) * 18;

      g.save();
      g.translate(lx, ly);
      g.rotate(rot + Math.PI / 2);
      g.fillStyle = layer < 0.32 ? dark : layer < 0.72 ? mid : tip;
      g.beginPath();
      g.moveTo(0, -rh * 0.58);
      g.quadraticCurveTo(rw * 0.75, -rh * 0.1, 0, rh * 0.52);
      g.quadraticCurveTo(-rw * 0.75, -rh * 0.1, 0, -rh * 0.58);
      g.closePath();
      g.fill();
      g.restore();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  _texCache.set(key, tex);
  return tex;
}

/** Builds a merged curved alpha-card foliage volume with outward spherical-transfer bent normals + wind sway! */
export function makeAlphaFoliageCanopy(opts: {
  kind?: FoliageSpriteKind;
  cardCount?: number;
  radiusX?: number;
  radiusY?: number;
  radiusZ?: number;
  cardSize?: number;
  darkColor?: string;
  midColor?: string;
  tipColor?: string;
  windAmp?: number;
  seed?: number;
}) {
  const {
    kind = "leafCluster",
    cardCount = 108,
    radiusX = 1.35,
    radiusY = 1.15,
    radiusZ = 1.35,
    cardSize = 0.96,
    darkColor,
    midColor,
    tipColor,
    windAmp = 0.055,
    seed = 41,
  } = opts;

  const tex = makeAlphaFoliageTex(kind, { darkColor, midColor, tipColor, seed });

  // Build merged buffer geometry of slightly curved 2x2 quads distributed across an ellipsoid shell + interior core!
  const basePlane = new THREE.PlaneGeometry(1, 1, 2, 2);
  const bp = basePlane.attributes.position as THREE.BufferAttribute;
  for (let k = 0; k < bp.count; k++) {
    const px = bp.getX(k), py = bp.getY(k);
    bp.setZ(k, 0.14 * (1 - (px * px + py * py) * 2)); // subtle cup curvature prevents razor-flat edge-on dropouts!
  }
  basePlane.computeVertexNormals();

  const vPerCard = bp.count;
  const idxTemplate = basePlane.index!;
  const iPerCard = idxTemplate.count;

  const positions = new Float32Array(cardCount * vPerCard * 3);
  const normals = new Float32Array(cardCount * vPerCard * 3);
  const uvs = new Float32Array(cardCount * vPerCard * 2);
  const colors = new Float32Array(cardCount * vPerCard * 3);
  const indices = new Uint16Array(cardCount * iPerCard);

  const dummy = new THREE.Object3D();
  const vPos = new THREE.Vector3();
  const vNorm = new THREE.Vector3();
  const sphNorm = new THREE.Vector3();
  const baseUV = basePlane.attributes.uv as THREE.BufferAttribute;
  const baseNorm = basePlane.attributes.normal as THREE.BufferAttribute;
  const rotMat = new THREE.Matrix3();
  const col = new THREE.Color();

  for (let c = 0; c < cardCount; c++) {
    // First 28% of cards pack a lush dark-AO inner bough core; remaining 72% form ruffled sunlit outer shell!
    const isCore = c < cardCount * 0.28;
    const phi = Math.acos(1 - 2 * ((c + 0.5) / cardCount));
    const theta = Math.PI * (1 + Math.sqrt(5)) * c + fHash(c, seed) * 0.45;
    const shellR = isCore
      ? 0.16 + 0.42 * fHash(c, seed + 1)
      : 0.55 + 0.45 * Math.pow(fHash(c, seed + 1), 0.45);
    const cx = Math.sin(phi) * Math.cos(theta) * radiusX * shellR;
    const cy = Math.cos(phi) * radiusY * shellR;
    const cz = Math.sin(phi) * Math.sin(theta) * radiusZ * shellR;

    dummy.position.set(cx, cy, cz);
    dummy.lookAt(cx * 2.1 + 0.01, cy * 2.0 + 0.35, cz * 2.1 + 0.01);
    dummy.rotateZ((fHash(c, seed + 2) - 0.5) * Math.PI * 2);
    const sc = cardSize * (isCore ? 1.05 + fHash(c, seed + 3) * 0.35 : 0.80 + fHash(c, seed + 3) * 0.45);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    rotMat.getNormalMatrix(dummy.matrix);

    const shade = 0.72 + 0.32 * Math.max(0, (cy / Math.max(0.1, radiusY)) * 0.5 + 0.5) * shellR;
    col.setRGB(shade, shade * 1.02, shade * 0.96);

    for (let k = 0; k < vPerCard; k++) {
      vPos.fromBufferAttribute(bp, k).applyMatrix4(dummy.matrix);
      vNorm.fromBufferAttribute(baseNorm, k).applyMatrix3(rotMat).normalize();
      // Outward spherical-transfer bent normal (78% spherical volume normal + 22% card normal!)
      sphNorm.set(vPos.x / Math.max(0.1, radiusX), vPos.y / Math.max(0.1, radiusY) + 0.18, vPos.z / Math.max(0.1, radiusZ)).normalize();
      vNorm.lerp(sphNorm, 0.78).normalize();

      const vi = (c * vPerCard + k);
      positions[vi * 3] = vPos.x;
      positions[vi * 3 + 1] = vPos.y;
      positions[vi * 3 + 2] = vPos.z;
      normals[vi * 3] = vNorm.x;
      normals[vi * 3 + 1] = vNorm.y;
      normals[vi * 3 + 2] = vNorm.z;
      uvs[vi * 2] = baseUV.getX(k);
      uvs[vi * 2 + 1] = baseUV.getY(k);
      colors[vi * 3] = col.r;
      colors[vi * 3 + 1] = col.g;
      colors[vi * 3 + 2] = col.b;
    }

    for (let k = 0; k < iPerCard; k++) {
      indices[c * iPerCard + k] = c * vPerCard + idxTemplate.getX(k);
    }
  }

  basePlane.dispose();
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  geo.computeBoundingSphere();

  const uTime = { value: 0 };
  const injectWind = (sh: { uniforms: Record<string, { value: unknown }>; vertexShader: string }) => {
    sh.uniforms.uFolTime = uTime;
    sh.uniforms.uFolAmp = { value: windAmp };
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uFolTime, uFolAmp;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        {
          float gust = sin(uFolTime * 2.3 + transformed.x * 1.9 + transformed.z * 1.5)
                     + 0.45 * cos(uFolTime * 4.1 + transformed.y * 2.7);
          transformed.x += gust * uFolAmp;
          transformed.z += gust * uFolAmp * 0.55;
        }`
      );
  };

  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    vertexColors: true,
    alphaTest: 0.46,
    side: THREE.DoubleSide,
    roughness: 0.78,
    metalness: 0.0,
  });
  mat.onBeforeCompile = injectWind;
  mat.customProgramCacheKey = () => `folCanopy_${windAmp.toFixed(3)}`;

  const depthMat = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: tex,
    alphaTest: 0.46,
    side: THREE.DoubleSide,
  });
  depthMat.onBeforeCompile = injectWind;

  const mesh = new THREE.Mesh(geo, mat);
  mesh.customDepthMaterial = depthMat;
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  return {
    mesh,
    mat,
    depthMat,
    tex,
    update(t: number) {
      uTime.value = t;
    },
  };
}
