// v6.0.0 High-Density GPU Instancing & Architectural Repeat Kit
// Distilled from "Real Style" (40+ parked cars, lattice tower trusses, marquee bulbs, catenary string lights),
// "Cart Army" (armies, 82 rocket-arrows, hillside grass clumps), and "WWI Tree" (hundreds of sandbags, trench planks,
// barbed-wire posts) — renders 1,000-5,000 background props in <5 draw calls with deterministic PRNG & shadow support!
import * as THREE from "three";
import { NOINK } from "./ink";

function iHash(i: number, s: number): number {
  const n = Math.sin(i * 127.1 + s * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

export type ScatterOpts = {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  depthMaterial?: THREE.Material;
  count: number;
  area: [number, number, number, number]; // [minX, maxX, minZ, maxZ]
  heightAt?: (x: number, z: number) => number;
  yOffset?: number;
  exclude?: (x: number, z: number) => boolean;
  scaleRange?: [number, number];
  tiltMax?: number;
  colorJitter?: number;                   // +- brightness/warmth variation (default 0.10)
  baseColor?: THREE.ColorRepresentation;
  castShadow?: boolean;
  receiveShadow?: boolean;
  seed?: number;
};

/** Scatters up to thousands of terrain-snapped GPU instances with per-instance scale, tilt, yaw & color variation! */
export function scatterInstances(opts: ScatterOpts): THREE.InstancedMesh {
  const {
    geometry, material, depthMaterial, count, area,
    heightAt, yOffset = 0, exclude,
    scaleRange = [0.85, 1.18], tiltMax = 0.08, colorJitter = 0.10,
    baseColor = "#ffffff", castShadow = true, receiveShadow = true, seed = 61,
  } = opts;

  const [minX, maxX, minZ, maxZ] = area;
  const dummy = new THREE.Object3D();
  const baseC = new THREE.Color(baseColor);
  const col = new THREE.Color();
  const placements: { m: THREE.Matrix4; c: THREE.Color }[] = [];

  let tries = 0;
  const maxTries = count * 8;
  while (placements.length < count && tries < maxTries) {
    const k = tries++;
    const x = minX + iHash(k, seed) * (maxX - minX);
    const z = minZ + iHash(k, seed + 1) * (maxZ - minZ);
    if (exclude && exclude(x, z)) continue;
    const y = (heightAt ? heightAt(x, z) : 0) + yOffset;
    const sc = scaleRange[0] + iHash(k, seed + 2) * (scaleRange[1] - scaleRange[0]);
    dummy.position.set(x, y, z);
    dummy.rotation.set(
      (iHash(k, seed + 3) - 0.5) * 2 * tiltMax,
      iHash(k, seed + 4) * Math.PI * 2,
      (iHash(k, seed + 5) - 0.5) * 2 * tiltMax
    );
    dummy.scale.set(sc * (0.94 + iHash(k, seed + 6) * 0.12), sc, sc * (0.94 + iHash(k, seed + 7) * 0.12));
    dummy.updateMatrix();

    const jit = 1 + (iHash(k, seed + 8) - 0.5) * 2 * colorJitter;
    const warm = (iHash(k, seed + 9) - 0.5) * colorJitter * 0.5;
    col.setRGB(
      Math.min(1.4, baseC.r * jit + warm),
      Math.min(1.4, baseC.g * jit),
      Math.min(1.4, baseC.b * jit - warm)
    );
    placements.push({ m: dummy.matrix.clone(), c: col.clone() });
  }

  const inst = new THREE.InstancedMesh(geometry, material, Math.max(1, placements.length));
  inst.castShadow = castShadow;
  inst.receiveShadow = receiveShadow;
  if (depthMaterial) inst.customDepthMaterial = depthMaterial;

  for (let i = 0; i < placements.length; i++) {
    inst.setMatrixAt(i, placements[i].m);
    inst.setColorAt(i, placements[i].c);
  }
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  return inst;
}

/** Architectural linear/grid repeater (picket fences, rail ties, sandbag rows, steel lattice trusses, book shelves!) */
export function archRepeat(opts: {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  transforms: { pos: [number, number, number]; rot?: [number, number, number]; scale?: [number, number, number]; color?: THREE.ColorRepresentation }[];
  castShadow?: boolean;
  receiveShadow?: boolean;
}): THREE.InstancedMesh {
  const { geometry, material, transforms, castShadow = true, receiveShadow = true } = opts;
  const inst = new THREE.InstancedMesh(geometry, material, Math.max(1, transforms.length));
  inst.castShadow = castShadow;
  inst.receiveShadow = receiveShadow;
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  for (let i = 0; i < transforms.length; i++) {
    const tr = transforms[i];
    dummy.position.set(...tr.pos);
    dummy.rotation.set(...(tr.rot ?? [0, 0, 0]));
    dummy.scale.set(...(tr.scale ?? [1, 1, 1]));
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
    col.set(tr.color ?? "#ffffff");
    inst.setColorAt(i, col);
  }
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  return inst;
}

/** Catenary Hanging String-Light Festoon (sagged wire + instanced warm glowing bulbs — Trains station & Real Style sunset!) */
export function makeCatenaryStringLights(opts: {
  from: THREE.Vector3;
  to: THREE.Vector3;
  sag?: number;
  bulbCount?: number;
  bulbColor?: string;
  bulbRadius?: number;
}) {
  const { from, to, sag = 0.45, bulbCount = 11, bulbColor = "#ffbe64", bulbRadius = 0.052 } = opts;
  const group = new THREE.Group();
  const pts: THREE.Vector3[] = [];
  const segs = 24;
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const p = new THREE.Vector3().lerpVectors(from, to, u);
    p.y -= Math.sin(u * Math.PI) * sag;
    pts.push(p);
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const wire = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 24, 0.012, 6, false),
    new THREE.MeshStandardMaterial({ color: "#22262e", roughness: 0.7 })
  );
  group.add(wire);

  const bulbGeo = new THREE.SphereGeometry(bulbRadius, 10, 8);
  const bulbMat = new THREE.MeshBasicMaterial({ color: bulbColor, fog: false });
  const bulbs = new THREE.InstancedMesh(bulbGeo, bulbMat, bulbCount);
  bulbs.layers.set(NOINK);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < bulbCount; i++) {
    const u = (i + 0.5) / bulbCount;
    const p = curve.getPoint(u);
    dummy.position.set(p.x, p.y - bulbRadius * 0.9, p.z);
    dummy.scale.set(0.85, 1.2, 0.85);
    dummy.updateMatrix();
    bulbs.setMatrixAt(i, dummy.matrix);
  }
  bulbs.instanceMatrix.needsUpdate = true;
  group.add(bulbs);
  return group;
}
