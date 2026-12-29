// v3.0 Studio VFX, Diegetic Props, Nature & Scale Kit (100% deterministic pure functions of t):
//   - InstancedGrass:      2,500-6,000 wind-swaying 3D curved grass blades (NOINK) for lush meadows & foreground framing
//   - DiegeticSign:        crisp Canvas2D readable signs, neon plaques, clipboards & glowing animated screens
//   - BranchingSparkFuse:  glowing spline fuse with animated traveling spark + radial ember shower
//   - ZigzagTrailSystem:   erratic kinked 3D rocket/smoke trails with bloomed glowing rocket tips
//   - ToonExplosionCloud:  multi-lobe stylized fiery fireball & mushroom-cloud builder (zero flat sprite sheets)
//   - PropCascade:         rapid deterministic multi-prop assembly cascade with exact slot timestamps
//   - TimeOfDayRig:        keyframeable sky/fog/sun/lantern interpolation (Midday -> Dusk -> Night -> Dawn)
import * as THREE from "three";
import { NOINK } from "./ink";
import { hash, clamp01, lerp, smooth } from "./worldsKit";

/** Lush wind-swaying 3D instanced grass field (NOINK so blades never turn into noisy black needles) */
export class InstancedGrass {
  readonly mesh: THREE.InstancedMesh;
  readonly mat: THREE.ShaderMaterial;

  constructor(opts: {
    count: number;
    area: [number, number, number, number]; // [minX, maxX, minZ, maxZ]
    y?: number;
    exclude?: (x: number, z: number) => boolean;
    baseColor?: THREE.ColorRepresentation;
    tipColor?: THREE.ColorRepresentation;
    heightMin?: number;
    heightMax?: number;
    width?: number;
    seed?: number;
  }) {
    const {
      count, area, y = 0, exclude,
      baseColor = "#2d5c28", tipColor = "#7ec446",
      heightMin = 0.22, heightMax = 0.56, width = 0.055, seed = 17,
    } = opts;

    // Tapered curved blade (4 segments)
    const geo = new THREE.PlaneGeometry(width, 1.0, 1, 4);
    geo.translate(0, 0.5, 0);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const py = pos.getY(i);
      pos.setX(i, pos.getX(i) * (1 - py * 0.85));
      pos.setZ(i, py * py * 0.18); // natural gentle arc
    }
    geo.computeVertexNormals();

    this.mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uBase: { value: new THREE.Color(baseColor) },
        uTip: { value: new THREE.Color(tipColor) },
        uWind: { value: 0.22 },
      },
      vertexShader: /* glsl */ `
        uniform float uTime, uWind;
        varying float vH;
        void main() {
          vH = uv.y;
          vec3 p = position;
          vec4 wp = instanceMatrix * vec4(p, 1.0);
          float sway = sin(uTime * 2.4 + wp.x * 0.65 + wp.z * 0.55) * uWind * (vH * vH);
          wp.x += sway;
          wp.z += sway * 0.45;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uBase, uTip;
        varying float vH;
        void main() {
          vec3 c = mix(uBase, uTip, smoothstep(0.05, 0.95, vH));
          gl_FragColor = vec4(c, 1.0);
        }
      `,
      side: THREE.DoubleSide,
    });

    this.mesh = new THREE.InstancedMesh(geo, this.mat, count);
    this.mesh.layers.set(NOINK);
    this.mesh.frustumCulled = false;

    const dummy = new THREE.Object3D();
    let placed = 0;
    for (let i = 0; i < count * 3 && placed < count; i++) {
      const x = lerp(area[0], area[1], hash(i, seed));
      const z = lerp(area[2], area[3], hash(i, seed + 1));
      if (exclude && exclude(x, z)) continue;
      const h = lerp(heightMin, heightMax, hash(i, seed + 2));
      dummy.position.set(x, y - 0.015, z);
      dummy.rotation.set((hash(i, seed + 3) - 0.5) * 0.25, hash(i, seed + 4) * Math.PI * 2, (hash(i, seed + 5) - 0.5) * 0.22);
      dummy.scale.set(0.8 + hash(i, seed + 6) * 0.5, h, 1);
      dummy.updateMatrix();
      this.mesh.setMatrixAt(placed++, dummy.matrix);
    }
    this.mesh.count = placed;
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  update(t: number) {
    this.mat.uniforms.uTime.value = t;
  }
}

/** Crisp Canvas2D Diegetic Wooden/Metal Signboard (readable story signs, bilingual plaques, punchline labels) */
export function makeDiegeticSign(opts: {
  width: number;
  height: number;
  title: string;
  subtitle?: string;
  bg?: string;
  border?: string;
  fg?: string;
  accent?: string;
  emissive?: number;
  postHeight?: number;
}): THREE.Group {
  const {
    width, height, title, subtitle = "",
    bg = "#f4ead4", border = "#3a281c", fg = "#241a16", accent = "#c83828",
    emissive = 0, postHeight = 1.2,
  } = opts;
  const cv = document.createElement("canvas");
  cv.width = 512;
  cv.height = Math.max(128, Math.round((512 * height) / width));
  const g = cv.getContext("2d")!;
  g.fillStyle = bg;
  g.fillRect(0, 0, cv.width, cv.height);
  g.strokeStyle = border;
  g.lineWidth = 18;
  g.strokeRect(10, 10, cv.width - 20, cv.height - 20);
  g.strokeStyle = accent;
  g.lineWidth = 6;
  g.strokeRect(24, 24, cv.width - 48, cv.height - 48);

  g.fillStyle = fg;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = '900 66px "Arial Black", "Helvetica Neue", sans-serif';
  g.fillText(title, cv.width / 2, subtitle ? cv.height * 0.40 : cv.height * 0.52, cv.width - 72);
  if (subtitle) {
    g.fillStyle = accent;
    g.font = '800 42px "Arial Black", "Helvetica Neue", sans-serif';
    g.fillText(subtitle, cv.width / 2, cv.height * 0.72, cv.width - 72);
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  const grp = new THREE.Group();
  const boardMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.68,
    emissive: emissive > 0 ? new THREE.Color("#ffffff") : new THREE.Color("#000000"),
    emissiveMap: emissive > 0 ? tex : null,
    emissiveIntensity: emissive,
  });
  const backMat = new THREE.MeshStandardMaterial({ color: border, roughness: 0.8 });
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, 0.08),
    [backMat, backMat, backMat, backMat, boardMat, backMat]
  );
  board.position.y = postHeight + height * 0.5;
  board.castShadow = true;
  board.receiveShadow = true;
  grp.add(board);

  if (postHeight > 0) {
    const pMat = new THREE.MeshStandardMaterial({ color: border, roughness: 0.85 });
    for (const sx of [-width * 0.36, width * 0.36]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, postHeight + height * 0.4, 8), pMat);
      post.position.set(sx, (postHeight + height * 0.4) * 0.5, -0.02);
      post.castShadow = true;
      grp.add(post);
    }
  }
  return grp;
}

/** Animated Burning Spline Fuse with glowing traveling spark core, real PointLight, and sizzling ember sparks */
export class BranchingSparkFuse {
  readonly group = new THREE.Group();
  readonly curve: THREE.CatmullRomCurve3;
  private readonly sparkMesh: THREE.Mesh;
  private readonly sparkLight: THREE.PointLight;
  private readonly embers: THREE.Mesh[] = [];
  private readonly t0: number;
  private readonly t1: number;

  constructor(points: THREE.Vector3[], t0: number, t1: number) {
    this.curve = new THREE.CatmullRomCurve3(points);
    this.t0 = t0;
    this.t1 = t1;

    const ropeGeo = new THREE.TubeGeometry(this.curve, 36, 0.028, 8, false);
    const ropeMat = new THREE.MeshStandardMaterial({ color: "#4a3a2c", roughness: 0.92 });
    const rope = new THREE.Mesh(ropeGeo, ropeMat);
    rope.castShadow = true;
    this.group.add(rope);

    const coreMat = new THREE.MeshBasicMaterial({ color: "#fff6cc" });
    this.sparkMesh = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), coreMat);
    this.sparkMesh.layers.set(NOINK);
    this.group.add(this.sparkMesh);

    this.sparkLight = new THREE.PointLight("#ffaa38", 3.4, 3.2, 2.0);
    this.group.add(this.sparkLight);

    const embMat = new THREE.MeshBasicMaterial({ color: "#ffbf42" });
    for (let i = 0; i < 32; i++) {
      const m = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.085, 5), embMat);
      m.layers.set(NOINK);
      this.group.add(m);
      this.embers.push(m);
    }
  }

  /** Returns current world-space spark position (great for camera macro tracking!) */
  update(t: number): THREE.Vector3 {
    const active = t >= this.t0 && t <= this.t1;
    this.sparkMesh.visible = active;
    this.sparkLight.visible = active;
    const u = clamp01((t - this.t0) / Math.max(1e-4, this.t1 - this.t0));
    const pt = this.curve.getPoint(u);
    this.sparkMesh.position.copy(pt);
    this.sparkLight.position.copy(pt);
    this.sparkLight.intensity = active ? 3.2 + 1.4 * Math.sin(t * 48) : 0;

    for (let i = 0; i < this.embers.length; i++) {
      const e = this.embers[i];
      e.visible = active;
      if (!active) continue;
      const life = ((t * 4.5 + hash(i, 91)) % 1);
      const ang = hash(i, 92) * Math.PI * 2;
      const spd = 0.25 + hash(i, 93) * 0.45;
      e.position.set(
        pt.x + Math.cos(ang) * spd * life,
        pt.y + (0.35 + hash(i, 94) * 0.4) * life - 0.55 * life * life,
        pt.z + Math.sin(ang) * spd * life
      );
      e.scale.setScalar(Math.max(0.01, (1 - life) * 1.1));
    }
    return pt;
  }
}

/** Erratic Zigzagging Rocket / Smoke Ribbon System (kinked random-walk paths with glowing rocket tips!) */
export class ZigzagTrailSystem {
  readonly group = new THREE.Group();
  private readonly rockets: {
    curve: THREE.CatmullRomCurve3;
    tube: THREE.Mesh;
    tip: THREE.Mesh;
    body: THREE.Mesh;
    tLaunch: number;
    dur: number;
  }[] = [];

  constructor(opts: {
    origin: THREE.Vector3;
    count: number;
    tStart: number;
    stagger?: number;
    spreadX?: number;
    spreadZ?: number;
    height?: number;
    seed?: number;
  }) {
    const { origin, count, tStart, stagger = 0.035, spreadX = 4.8, spreadZ = 4.2, height = 6.8, seed = 51 } = opts;
    const smokeMat = new THREE.MeshStandardMaterial({ color: "#f6f0e6", roughness: 0.9, transparent: true, opacity: 0.92 });
    const tipMat = new THREE.MeshBasicMaterial({ color: "#ffcf58" });
    const bodyMat = new THREE.MeshStandardMaterial({ color: "#cc3828", roughness: 0.55 });

    for (let i = 0; i < count; i++) {
      const pts: THREE.Vector3[] = [];
      const dirX = (hash(i, seed) - 0.5) * spreadX;
      const dirZ = (hash(i, seed + 1) - 0.35) * spreadZ;
      const maxH = height * (0.68 + hash(i, seed + 2) * 0.45);
      for (let k = 0; k <= 10; k++) {
        const u = k / 10;
        const kinkX = k === 0 ? 0 : (hash(i * 19 + k, seed + 3) - 0.5) * 2.4 * u;
        const kinkZ = k === 0 ? 0 : (hash(i * 19 + k, seed + 4) - 0.5) * 1.8 * u;
        pts.push(new THREE.Vector3(
          origin.x + dirX * u + kinkX,
          origin.y + maxH * Math.pow(u, 0.85),
          origin.z + dirZ * u + kinkZ
        ));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const geo = new THREE.TubeGeometry(curve, 36, 0.095, 7, false);
      const tube = new THREE.Mesh(geo, smokeMat.clone());
      tube.layers.set(NOINK);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), tipMat);
      tip.layers.set(NOINK);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.056, 0.62, 8), bodyMat);
      this.group.add(tube, tip, body);
      this.rockets.push({ curve, tube, tip, body, tLaunch: tStart + i * stagger, dur: 1.45 + hash(i, seed + 5) * 0.55 });
    }
  }

  /** Accepts raw time OR bullet-time remapped `simT`! */
  update(simT: number) {
    const up = new THREE.Vector3(0, 1, 0);
    for (const r of this.rockets) {
      const u = (simT - r.tLaunch) / r.dur;
      if (u <= 0) {
        r.tube.visible = r.tip.visible = r.body.visible = false;
        continue;
      }
      const clamped = Math.min(1, u);
      const fade = u > 1 ? Math.max(0, 1 - (u - 1) * 0.45) : 1;
      r.tube.visible = fade > 0.02;
      r.tip.visible = u <= 1.05;
      r.body.visible = u <= 1.05;

      const totalIdx = r.tube.geometry.index ? r.tube.geometry.index.count : 0;
      r.tube.geometry.setDrawRange(0, Math.floor(totalIdx * clamped));
      (r.tube.material as THREE.MeshStandardMaterial).opacity = 0.78 * fade;

      const pt = r.curve.getPoint(clamped);
      const tan = r.curve.getTangent(clamped).normalize();
      r.tip.position.copy(pt);
      r.body.position.copy(pt).addScaledVector(tan, 0.22);
      r.body.quaternion.setFromUnitVectors(up, tan);
    }
  }
}

/** Stylized Multi-Lobe Cartoon Fireball & Towering Sculpted Mushroom Cloud (inked sculpted puffs, zero rubber balloons!) */
export class ToonExplosionCloud {
  readonly group = new THREE.Group();
  private readonly lobes: { mesh: THREE.Mesh; basePos: THREE.Vector3; baseR: number; phase: number; role: "core" | "stem" | "cap" }[] = [];
  private readonly flashLight: THREE.PointLight;
  private readonly tStart: number;
  private readonly dissipateAfter: number;

  constructor(opts: { pos: THREE.Vector3; tStart: number; scale?: number; mushroom?: boolean; seed?: number; dissipateAfter?: number }) {
    const { pos, tStart, scale = 0.82, mushroom = true, seed = 88, dissipateAfter = Infinity } = opts;
    this.tStart = tStart;
    this.dissipateAfter = dissipateAfter;
    this.group.position.copy(pos);

    const coreMat = new THREE.MeshBasicMaterial({ color: "#fff4b8" });
    const fireMat = new THREE.MeshStandardMaterial({ color: "#ff8c24", emissive: "#ff6214", emissiveIntensity: 0.72, roughness: 0.75, flatShading: true });
    const litSmokeMat = new THREE.MeshStandardMaterial({ color: "#dfd6ca", emissive: "#c86828", emissiveIntensity: 0.16, roughness: 0.88, flatShading: true });
    const darkSmokeMat = new THREE.MeshStandardMaterial({ color: "#584f4a", emissive: "#783214", emissiveIntensity: 0.14, roughness: 0.92, flatShading: true });

    const makeSculptedGeo = (s: number) => {
      const geo = new THREE.IcosahedronGeometry(1, 2);
      const p = geo.attributes.position as THREE.BufferAttribute;
      for (let k = 0; k < p.count; k++) {
        const vx = p.getX(k), vy = p.getY(k), vz = p.getZ(k);
        const bump = 1 + 0.20 * Math.sin(vx * 3.7 + s) * Math.cos(vy * 4.1 - s * 0.7) + 0.12 * Math.sin(vz * 5.3 + s * 1.3);
        p.setXYZ(k, vx * bump, vy * bump, vz * bump);
      }
      geo.computeVertexNormals();
      return geo;
    };

    // 4 hot inner core puffs (NOINK), 8 tightly stacked anchored stem puffs, 18 billowing sculpted mushroom-cap puffs (inked!)
    const total = 30;
    for (let i = 0; i < total; i++) {
      const role: "core" | "stem" | "cap" = i < 4 ? "core" : (mushroom && i < 12) ? "stem" : "cap";
      const ang = hash(i, seed) * Math.PI * 2;
      let bx = 0, by = 0, bz = 0, baseR = 0.5;
      if (role === "core") {
        const rad = 0.35 * scale;
        bx = Math.cos(ang) * rad; bz = Math.sin(ang) * rad;
        by = (0.55 + hash(i, seed + 1) * 0.65) * scale;
        baseR = 0.48 * scale;
      } else if (role === "stem") {
        const k = i - 4;
        const rad = (0.18 + 0.12 * hash(i, seed + 1)) * scale;
        bx = Math.cos(ang) * rad; bz = Math.sin(ang) * rad;
        by = (0.35 + k * 0.32) * scale;
        baseR = (0.38 + (k < 2 ? 0.18 : 0.05) + hash(i, seed + 2) * 0.12) * scale;
      } else {
        const k = i - 12;
        const ring = k < 10 ? 1.05 : 0.55;
        const rad = (ring * (0.65 + hash(i, seed + 1) * 0.55)) * scale;
        bx = Math.cos(ang) * rad; bz = Math.sin(ang) * rad;
        by = (2.55 + (k < 10 ? 0.2 : 0.85) + (hash(i, seed + 2) - 0.4) * 0.55) * scale;
        baseR = (0.42 + hash(i, seed + 3) * 0.28) * scale;
      }
      const mat = role === "core" ? coreMat : role === "stem" ? (i % 2 === 0 ? fireMat : litSmokeMat) : (i % 3 === 0 ? fireMat : i % 3 === 1 ? litSmokeMat : darkSmokeMat);
      const m = new THREE.Mesh(makeSculptedGeo(seed + i * 2.1), mat);
      if (role === "core") m.layers.set(NOINK); // Outer sculpted smoke/fire puffs get crisp warm-espresso ink edges!
      this.group.add(m);
      this.lobes.push({ mesh: m, basePos: new THREE.Vector3(bx, by, bz), baseR, phase: hash(i, seed + 4) * 6, role });
    }

    this.flashLight = new THREE.PointLight("#ff9836", 0, 22 * scale, 1.4);
    this.flashLight.position.set(0, 1.6 * scale, 0);
    this.group.add(this.flashLight);
  }

  /** Accepts raw time OR bullet-time remapped `simT`! */
  update(simT: number) {
    const dt = simT - this.tStart;
    if (dt <= 0) {
      this.group.visible = false;
      this.flashLight.intensity = 0;
      return;
    }
    const cool = dt > this.dissipateAfter ? Math.max(0, 1 - smooth((dt - this.dissipateAfter) / 1.5)) : 1;
    if (cool <= 0.01) {
      this.group.visible = false;
      this.flashLight.intensity = 0;
      return;
    }
    this.group.visible = true;
    const grow = smooth(dt / 0.30);
    const rise = Math.min(1.35, dt * 0.24);
    const expand = grow * Math.min(1.18, 1 + dt * 0.08);

    this.flashLight.intensity = (dt < 1.2 ? 22 * Math.exp(-dt * 2.4) : 3.5) * cool;
    for (const l of this.lobes) {
      const rK = l.role === "stem" ? 0.22 : l.role === "core" ? 0.35 : 0.85;
      l.mesh.position.set(
        l.basePos.x * expand,
        l.basePos.y * grow + rise * rK,
        l.basePos.z * expand
      );
      const pulse = 1 + 0.04 * Math.sin(dt * 7 + l.phase);
      const coreFade = l.role === "core" ? Math.max(0.28, 1 - dt * 0.16) : 1.0;
      l.mesh.scale.setScalar(Math.max(0.01, l.baseR * expand * pulse * coreFade * cool));
    }
  }
}

/** Smoothly interpolate sun, fog, sky, and practical lantern lights across Midday -> Dusk -> Night -> Dawn */
export type MoodKey = {
  t: number;
  fogColor: string;
  sunColor: string;
  sunIntensity: number;
  hemiIntensity: number;
  lanternScale: number;
};

export function evalMood(keys: MoodKey[], t: number, fog: THREE.Fog, sun: THREE.DirectionalLight, hemi: THREE.HemisphereLight): number {
  if (keys.length === 0) return 1;
  let a = keys[0], b = keys[keys.length - 1];
  for (let i = 0; i < keys.length - 1; i++) {
    if (t >= keys[i].t && t <= keys[i + 1].t) {
      a = keys[i]; b = keys[i + 1]; break;
    }
  }
  const u = a === b ? 0 : smooth((t - a.t) / Math.max(1e-4, b.t - a.t));
  fog.color.copy(new THREE.Color(a.fogColor)).lerp(new THREE.Color(b.fogColor), u);
  sun.color.copy(new THREE.Color(a.sunColor)).lerp(new THREE.Color(b.sunColor), u);
  sun.intensity = lerp(a.sunIntensity, b.sunIntensity, u);
  hemi.intensity = lerp(a.hemiIntensity, b.hemiIntensity, u);
  return lerp(a.lanternScale, b.lanternScale, u);
}

/** v4.0 Volumetric Expanding Ground-Impact Dust Ring (triggered right on cannon-es landing impacts!) */
export class ImpactDustBurst {
  readonly group = new THREE.Group();
  private readonly puffs: { mesh: THREE.Mesh; dir: THREE.Vector3; speed: number; baseR: number }[] = [];
  private readonly tHit: number;

  constructor(opts: { pos: THREE.Vector3; tHit: number; count?: number; scale?: number; color?: string; seed?: number }) {
    const { pos, tHit, count = 14, scale = 1.0, color = "#cfc2ac", seed = 73 } = opts;
    this.tHit = tHit;
    this.group.position.copy(pos);
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.94, transparent: true, opacity: 0.36, depthWrite: false });
    const geo = new THREE.IcosahedronGeometry(1, 2);
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + hash(i, seed) * 0.4;
      const m = new THREE.Mesh(geo, mat.clone());
      m.layers.set(NOINK);
      this.group.add(m);
      this.puffs.push({
        mesh: m,
        dir: new THREE.Vector3(Math.cos(ang), 0.16 + hash(i, seed + 1) * 0.22, Math.sin(ang)),
        speed: (1.35 + hash(i, seed + 2) * 1.15) * scale,
        baseR: (0.14 + hash(i, seed + 3) * 0.11) * scale,
      });
    }
  }

  update(simT: number) {
    const dt = simT - this.tHit;
    if (dt <= 0 || dt > 1.8) {
      this.group.visible = false;
      return;
    }
    this.group.visible = true;
    const u = dt / 1.8;
    const easeOut = 1 - Math.pow(1 - u, 2.5);
    const alpha = Math.max(0, 0.36 * (1 - u * u));
    for (const p of this.puffs) {
      p.mesh.position.copy(p.dir).multiplyScalar(p.speed * easeOut);
      p.mesh.scale.set(p.baseR * (0.55 + easeOut * 1.65), p.baseR * (0.38 + easeOut * 1.15), p.baseR * (0.55 + easeOut * 1.65));
      (p.mesh.material as THREE.MeshStandardMaterial).opacity = alpha;
    }
  }
}

/** v4.0 Rising Curling Steam / Smoke Wisp (for hot machines, lanterns, chimneys, or blasted props) */
export class SmokeWisp {
  readonly group = new THREE.Group();
  private readonly puffs: { mesh: THREE.Mesh; phase: number }[] = [];
  private readonly height: number;
  private readonly radius: number;

  constructor(opts: { pos: THREE.Vector3; count?: number; height?: number; radius?: number; color?: string }) {
    const { pos, count = 10, height = 2.6, radius = 0.22, color = "#e4dfd8" } = opts;
    this.height = height;
    this.radius = radius;
    this.group.position.copy(pos);
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.92, transparent: true, opacity: 0.30, depthWrite: false });
    const geo = new THREE.IcosahedronGeometry(1, 2);
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat.clone());
      m.layers.set(NOINK);
      this.group.add(m);
      this.puffs.push({ mesh: m, phase: i / count });
    }
  }

  update(t: number, active = true) {
    this.group.visible = active;
    if (!active) return;
    for (let i = 0; i < this.puffs.length; i++) {
      const p = this.puffs[i];
      const u = (t * 0.44 + p.phase) % 1;
      p.mesh.position.set(Math.sin(u * 6.5 + i) * 0.24 * u, u * this.height, Math.cos(u * 5.2 + i) * 0.16 * u);
      const r = this.radius * (0.45 + u * 1.75);
      p.mesh.scale.set(r * 1.18, r * 0.84, r * 1.12);
      (p.mesh.material as THREE.MeshStandardMaterial).opacity = 0.30 * Math.sin(u * Math.PI);
    }
  }
}
