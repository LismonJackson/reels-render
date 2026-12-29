// Camera tools on top of the key system in story.ts (CAMS: { f, dur?, cut?, ease?, s }).
// Nothing in the bridge or cap compositions uses this file, so it cannot change them; a new story imports what it needs.
//
//   snapEase   a move that starts fast and settles (ease-out), for whip pans, snap zooms and "the camera reacts" beats.
//              The default glide (symmetric smootherstep) stays the normal move; use snapEase for about one move in five.
//   follow     a framing that rides with a moving object (a cap, a ball, a bullet, a bird): the transition from one
//              subject to the next without a cut. Glide into it, ride, glide out onto the next subject.
//   flight     one camera through many points (20 and more) with a smoothed path and an even speed, for a long
//              continuous shot with no cuts. flightReport() measures it before any render.
//
// Example (a story of your own, frame numbers local to the shot):
//
//   import { snapEase, follow, flight, flightReport } from "./camtools";
//   const capPath = (f: number): V3 => [7 + 0.02 * (f - 46), D0 + 1.2 + 0.05 * (f - 46), -32.8];  // where the object is
//   CAMS[17] = [
//     { f: 0, s: S17a },                                             // hold on the kid (push-in inside S17a)
//     { f: 46, dur: 14, s: follow(capPath, [0.4, 0.3, -5.5]) },      // the cap flies off: glide onto it and ride with it
//     { f: 96, dur: 22, s: S17b },                                   // it lands in the lady's hands: glide onto her
//     { f: 150, dur: 16, ease: snapEase(), s: S17c },               // a snap zoom on the punch word, settles in ~8 f
//   ];
//   const FLY = flight([{ pos: [0, 30, -60], look: [0, 0, 0] }, ...20 more points...], 200, 1010, { ground: 0, clearance: 0.8 });
//   CAMS[18] = [{ f: 200, s: FLY }];
//   console.log(flightReport(FLY, 200, 1010, 0)); // lowest point, top speed, speed jumps: run in node before the stills
//
// Numbers from our frame-by-frame analysis of the reference style (references/measurements.md, "Camera"):
// a normal move takes ~23 f and peaks at ~14-16 px/f at 720p; strong moves peak at up to ~36 px/f; a whip pan runs
// 45-90 px/f for 7-25 f with a 2-3 f ramp and needs motion blur (render-mb.mjs gives it automatically).
import * as THREE from "three";
import type { V3 } from "./story";
export type { V3 };
import { computeCameraBlur } from "./camblur";
/** a camera state: position, look-at point, optional field of view (deg) and roll (rad) */
export type Shot = { pos: V3; look: V3; fov?: number; roll?: number };

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smoothstep5 = (x: number) => { const u = clamp01(x); return u * u * u * (u * (6 * u - 15) + 10); };

/**
 * Ease-out with a settle: the speed climbs for `ramp` frames, peaks, then dies away exponentially (`k` = how hard),
 * reaching the target at u = 1 with no overshoot. With the defaults on a 24 f move the speed peaks on frame 3, is
 * down to half 3 f later and to a tenth by frame 12. Peak speed is about 4 x distance / dur, so keep dur >= 0.1 x the
 * move in 720p px for a peak of ~40 px/f.
 */
export const snapEase = (ramp = 2, k = 5) => (u: number, dur: number): number => {
  const t = clamp01(u) * dur, r = Math.min(Math.max(ramp, 0), dur * 0.5), D = Math.max(dur - r, 1e-6);
  const tail = (x: number) => (D / k) * (1 - Math.exp((-k * x) / D));
  const total = r / 2 + tail(D);
  const s = t < r ? (t * t) / (2 * Math.max(r, 1e-6)) : r / 2 + tail(t - r);
  return clamp01(s / total);
};

/**
 * Ride with a moving object. `path(f)` is the object's world position; the camera sits at path + `offset` (metres,
 * world axes) and looks at path + `aim`. `lag` frames of delay make the object lead the frame a little, which reads
 * as the camera chasing it. Use it as the target of a glide key: { f, dur: 10-16, s: follow(...) }.
 */
export const follow = (path: (f: number) => V3, offset: V3, opts: { aim?: V3; lag?: number; fov?: number; roll?: number } = {}) =>
  (f: number): Shot => {
    const { aim = [0, 0, 0], lag = 2, fov, roll } = opts;
    const p = path(f), q = path(f - lag);
    return {
      pos: [q[0] + offset[0], q[1] + offset[1], q[2] + offset[2]],
      look: [p[0] + aim[0], p[1] + aim[1], p[2] + aim[2]],
      ...(fov !== undefined ? { fov } : {}), ...(roll !== undefined ? { roll } : {}),
    };
  };

export type FlightPoint = { pos: V3; look: V3; fov?: number; roll?: number };

// centripetal Catmull-Rom (alpha 0.5): no loops and much less overshoot between close points than the uniform kind
const crPoint = (p0: V3, p1: V3, p2: V3, p3: V3, t: number): V3 => {
  const d = (a: V3, b: V3) => Math.max(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) ** 0.5, 1e-4);
  const t0 = 0, t1 = t0 + d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3);
  const u = t1 + (t2 - t1) * t;
  const out: V3 = [0, 0, 0];
  for (let i = 0; i < 3; i++) {
    const a1 = ((t1 - u) * p0[i] + (u - t0) * p1[i]) / (t1 - t0);
    const a2 = ((t2 - u) * p1[i] + (u - t1) * p2[i]) / (t2 - t1);
    const a3 = ((t3 - u) * p2[i] + (u - t2) * p3[i]) / (t3 - t2);
    const b1 = ((t2 - u) * a1 + (u - t0) * a2) / (t2 - t0);
    const b2 = ((t3 - u) * a2 + (u - t1) * a3) / (t3 - t1);
    out[i] = ((t2 - u) * b1 + (u - t1) * b2) / (t2 - t1);
  }
  return out;
};
const along = (pts: V3[], s: number): V3 => {
  const n = pts.length - 1, x = Math.min(Math.max(s, 0), 1) * n, i = Math.min(Math.floor(x), n - 1);
  const P = (j: number) => pts[Math.max(0, Math.min(n, j))];
  const ext = (a: V3, b: V3): V3 => [2 * a[0] - b[0], 2 * a[1] - b[1], 2 * a[2] - b[2]];
  const p0 = i === 0 ? ext(P(0), P(1)) : P(i - 1), p3 = i + 2 > n ? ext(P(n), P(n - 1)) : P(i + 2);
  return crPoint(p0, P(i), P(i + 1), p3, x - i);
};

/**
 * One continuous camera from frame f0 to f1 through all `points`. The position follows a centripetal Catmull-Rom
 * spline, re-timed by arc length so the speed is even between the points (no surges where points are far apart);
 * `edge` frames ease in at the start and out at the end. The look point, fov and roll follow the same timing, so
 * the aim never runs ahead of the lens. `ground` + `clearance` keep the lens above the ground with a soft floor
 * (the spline can sag between two low points and dive under the ground otherwise).
 */
export const flight = (points: FlightPoint[], f0: number, f1: number,
  opts: { edge?: number; ground?: number; clearance?: number; samples?: number } = {}) => {
  if (points.length < 2) throw new Error("flight() needs at least 2 points");
  const { edge = 20, ground, clearance = 0.6, samples = 4000 } = opts;
  const P = points.map((p) => p.pos), L = points.map((p) => p.look);
  // arc-length table over the position spline
  const S: number[] = [0];
  let prev = along(P, 0);
  for (let i = 1; i <= samples; i++) { const q = along(P, i / samples); S.push(S[i - 1] + Math.hypot(q[0] - prev[0], q[1] - prev[1], q[2] - prev[2])); prev = q; }
  const total = S[samples] || 1;
  const paramAt = (dist: number) => { // binary search: spline parameter for a distance along the path
    let lo = 0, hi = samples;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] < dist) lo = m; else hi = m; }
    const seg = S[hi] - S[lo] || 1;
    return (lo + (dist - S[lo]) / seg) / samples;
  };
  // time -> distance: constant speed in the middle, smooth ramps of `edge` frames at both ends
  const dur = Math.max(f1 - f0, 1), e = Math.min(edge, dur / 2);
  // exact ramp: integrate a smoothstep speed profile numerically once
  const N = 2000, ramp: number[] = [0];
  for (let i = 1; i <= N; i++) ramp.push(ramp[i - 1] + smoothstep5((i - 0.5) / N) / N); // area under the ramp, 0..~0.5
  const rampArea = ramp[N] * e; // frames of "full speed" the ramp is worth
  const v = 1 / (dur - 2 * e + 2 * rampArea);
  const pos01 = (f: number) => {
    const t = Math.min(Math.max(f - f0, 0), dur);
    if (t < e) return v * e * ramp[Math.round((t / e) * N)];
    if (t > dur - e) return 1 - v * e * ramp[Math.round(((dur - t) / e) * N)];
    return v * (rampArea + (t - e));
  };
  const softFloor = (y: number) => {
    if (ground === undefined) return y;
    const m = ground + clearance, w = 0.5; // softplus over 0.5 m: no kink where the floor takes over
    return m + w * Math.log1p(Math.exp((y - m) / w));
  };
  return (f: number): Shot => {
    const s = paramAt(pos01(f) * total);
    const p = along(P, s), l = along(L, s);
    const x = s * (points.length - 1), i = Math.min(Math.floor(x), points.length - 2), u = x - i;
    const a = points[i], b = points[i + 1];
    const fov = (a.fov ?? 40) + ((b.fov ?? 40) - (a.fov ?? 40)) * smoothstep5(u);
    const roll = (a.roll ?? 0) + ((b.roll ?? 0) - (a.roll ?? 0)) * smoothstep5(u);
    return { pos: [p[0], softFloor(p[1]), p[2]], look: l, fov, roll };
  };
};

/** Check a camera path before rendering: lowest lens height, top speed and the biggest frame-to-frame speed jump. */
export const flightReport = (cam: (f: number) => Shot, f0: number, f1: number, ground = 0) => {
  let minY = Infinity, minAt = f0, vMax = 0, vAt = f0, jump = 0, jumpAt = f0, vPrev = -1;
  for (let f = f0; f < f1; f++) {
    const a = cam(f).pos, b = cam(f + 1).pos;
    if (a[1] - ground < minY) { minY = a[1] - ground; minAt = f; }
    const v = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    if (v > vMax) { vMax = v; vAt = f; }
    if (vPrev >= 0 && Math.abs(v - vPrev) > jump) { jump = Math.abs(v - vPrev); jumpAt = f; }
    vPrev = v;
  }
  return { lowest_m: +minY.toFixed(3), lowestAt: minAt, topSpeed_m_per_f: +vMax.toFixed(4), topSpeedAt: vAt,
    biggestSpeedJump_m_per_f: +jump.toFixed(4), jumpAt };
};

// ---------------- v2.0 Continuous Fast-Camera Primitives (Flying, Bird's-Eye, Orbit, Whip-Pan, Macro Dive) ----------------

export type EaseFn = (u: number) => number;
export const easeSmoother: EaseFn = smoothstep5;
export const easeSnapOut = (k = 5): EaseFn => (u) => snapEase(2, k)(u, 24);
export const easeWhip: EaseFn = (u) => {
  // Fast S-curve whip-pan: rapid acceleration through the midpoint (high velocity blur), crisp settle
  const x = clamp01(u);
  return x < 0.5 ? 0.5 * Math.pow(2 * x, 3.2) : 1 - 0.5 * Math.pow(2 * (1 - x), 3.2);
};

const lerpV3 = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];

/** High bird's-eye establishing flyover looking down across the stage before swooping toward a target */
export const birdsEye = (
  fromPos: V3,
  toPos: V3,
  fromLook: V3,
  toLook: V3,
  t0: number,
  t1: number,
  opts: { fov0?: number; fov1?: number; roll0?: number; roll1?: number; ease?: EaseFn } = {}
) => (t: number): Shot => {
  const u = (opts.ease ?? easeSmoother)(clamp01((t - t0) / Math.max(1e-4, t1 - t0)));
  return {
    pos: lerpV3(fromPos, toPos, u),
    look: lerpV3(fromLook, toLook, u),
    fov: (opts.fov0 ?? 48) + ((opts.fov1 ?? 38) - (opts.fov0 ?? 48)) * u,
    roll: (opts.roll0 ?? -0.04) + ((opts.roll1 ?? 0.01) - (opts.roll0 ?? -0.04)) * u,
  };
};

/** Continuous orbital crane/tracker revolving around a stationary or moving target point */
export const orbitTrack = (
  target: V3 | ((t: number) => V3),
  t0: number,
  t1: number,
  opts: {
    radius0: number; radius1?: number;
    angle0: number; angle1: number;
    height0: number; height1?: number;
    fov0?: number; fov1?: number;
    roll0?: number; roll1?: number;
    ease?: EaseFn;
  }
) => (t: number): Shot => {
  const u = (opts.ease ?? easeSmoother)(clamp01((t - t0) / Math.max(1e-4, t1 - t0)));
  const c = typeof target === "function" ? target(t) : target;
  const r = opts.radius0 + ((opts.radius1 ?? opts.radius0) - opts.radius0) * u;
  const ang = opts.angle0 + (opts.angle1 - opts.angle0) * u;
  const h = opts.height0 + ((opts.height1 ?? opts.height0) - opts.height0) * u;
  return {
    pos: [c[0] + Math.sin(ang) * r, c[1] + h, c[2] + Math.cos(ang) * r],
    look: c,
    fov: (opts.fov0 ?? 40) + ((opts.fov1 ?? opts.fov0 ?? 40) - (opts.fov0 ?? 40)) * u,
    roll: (opts.roll0 ?? 0) + ((opts.roll1 ?? opts.roll0 ?? 0) - (opts.roll0 ?? 0)) * u,
  };
};

/** Fast lateral/diagonal whip-pan between two camera states with mid-motion roll kick (triggers GPU motion blur!) */
export const whipPan = (
  a: Shot,
  b: Shot,
  t0: number,
  t1: number,
  rollKick = 0.06
) => (t: number): Shot => {
  const raw = clamp01((t - t0) / Math.max(1e-4, t1 - t0));
  const u = easeWhip(raw);
  const kick = Math.sin(raw * Math.PI) * rollKick;
  return {
    pos: lerpV3(a.pos, b.pos, u),
    look: lerpV3(a.look, b.look, u),
    fov: (a.fov ?? 40) + ((b.fov ?? 40) - (a.fov ?? 40)) * u,
    roll: (a.roll ?? 0) + ((b.roll ?? 0) - (a.roll ?? 0)) * u + kick,
  };
};

/** Fast macro dive from an overview shot straight down into a diegetic close-up prop */
export const macroDive = (
  from: Shot,
  to: Shot,
  t0: number,
  t1: number
) => (t: number): Shot => {
  const u = easeSnapOut(4.5)(clamp01((t - t0) / Math.max(1e-4, t1 - t0)));
  return {
    pos: lerpV3(from.pos, to.pos, u),
    look: lerpV3(from.look, to.look, u),
    fov: (from.fov ?? 44) + ((to.fov ?? 32) - (from.fov ?? 44)) * u,
    roll: (from.roll ?? 0) + ((to.roll ?? 0) - (from.roll ?? 0)) * u,
  };
};

export type CamSegment = {
  t0: number;
  t1: number;
  eval: (t: number) => Shot;
  cut?: boolean;      // if true, disables motion blur right on the first frame of this segment
};

/** Deterministic impact camera shake (exponentially decaying high-frequency impulse at impactTime) */
export const cameraShake = (t: number, impactTime: number, amp = 0.14, decay = 6.5): V3 => {
  const dt = t - impactTime;
  if (dt < 0 || dt > 1.8) return [0, 0, 0];
  const env = amp * Math.exp(-decay * dt);
  return [
    Math.sin(dt * 57.3) * env,
    Math.cos(dt * 71.1) * env * 0.85,
    Math.sin(dt * 43.7 + 1.2) * env * 0.4,
  ];
};

/** Continuous multi-segment camera timeline evaluator */
export const camTrack = (segments: CamSegment[]) => (t: number): { shot: Shot; isCutFrame: boolean } => {
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    if (t < seg.t1 || i === segments.length - 1) {
      const isCutFrame = Boolean(seg.cut && Math.abs(t - seg.t0) < 0.045);
      return { shot: seg.eval(Math.max(seg.t0, Math.min(seg.t1, t))), isCutFrame };
    }
  }
  return { shot: segments[0].eval(t), isCutFrame: false };
};

const _tmpLook = new THREE.Vector3();
const _prevCamPos = new THREE.Vector3();
const _prevCamQuat = new THREE.Quaternion();
const _probeCam = new THREE.PerspectiveCamera();

/** Apply a Shot directly to a Three.js PerspectiveCamera */
export const applyCamShot = (cam: THREE.PerspectiveCamera, s: Shot, shake: V3 = [0, 0, 0]) => {
  cam.position.set(s.pos[0] + shake[0], s.pos[1] + shake[1], s.pos[2] + shake[2]);
  cam.up.set(0, 1, 0);
  _tmpLook.set(s.look[0] + shake[0] * 0.4, s.look[1] + shake[1] * 0.4, s.look[2] + shake[2] * 0.4);
  cam.lookAt(_tmpLook);
  if (s.roll) cam.rotateZ(s.roll);
  cam.fov = s.fov ?? 40;
  cam.near = 0.15;
  cam.far = 800;
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
};

/** Apply a continuous camTrack AND analytically compute GPU velocity motion blur (100% deterministic across parallel workers) */
export const applyCamTrack = (
  cam: THREE.PerspectiveCamera,
  track: (t: number) => { shot: Shot; isCutFrame: boolean },
  t: number,
  fps = 25,
  opts: { shake?: V3; blurStrength?: number; focus?: THREE.Vector3 } = {}
): { focus: THREE.Vector3; blur: { vx: number; vy: number; zoom: number } } => {
  const { shot, isCutFrame } = track(t);
  const shake = opts.shake ?? [0, 0, 0];
  applyCamShot(cam, shot, shake);
  const focus = opts.focus ?? new THREE.Vector3(...shot.look);

  if (isCutFrame || t <= 0) {
    return { focus, blur: { vx: 0, vy: 0, zoom: 0 } };
  }

  const prev = track(Math.max(0, t - 1 / fps));
  _probeCam.aspect = cam.aspect;
  applyCamShot(_probeCam, prev.shot);
  _prevCamPos.copy(_probeCam.position);
  _prevCamQuat.copy(_probeCam.quaternion);
  const blur = computeCameraBlur(
    { pos: _prevCamPos, quat: _prevCamQuat, fov: _probeCam.fov },
    cam,
    focus,
    opts.blurStrength ?? 0.58
  );
  return { focus, blur };
};

/** Smooth Rack-Focus DoF pull between two 3D world points over [t0, t1] (blur foreground silhouette -> lock sharp on distant beat) */
export const rackFocus = (from: THREE.Vector3, to: THREE.Vector3, t: number, t0: number, t1: number, ease: EaseFn = easeSmoother): THREE.Vector3 => {
  const u = ease(clamp01((t - t0) / Math.max(1e-4, t1 - t0)));
  return from.clone().lerp(to, u);
};

/** Comedic 5-10% micro punch-in FOV snap on a stressed word or gag beat (fast 2-frame snap, smooth hold/release) */
export const microPunch = (base: Shot, t: number, hitTime: number, zoomPct = 0.08, holdSec = 0.65): Shot => {
  if (t < hitTime || t > hitTime + holdSec + 0.25) return base;
  const enter = easeSnapOut(6)(clamp01((t - hitTime) / 0.14));
  const exit = t > hitTime + holdSec ? easeSmoother(clamp01((t - (hitTime + holdSec)) / 0.22)) : 0;
  const k = enter * (1 - exit);
  return { ...base, fov: (base.fov ?? 40) * (1 - zoomPct * k) };
};

/** v4.0 Silky Cinematic Pan-Dolly with asymmetric ease-out settle + subtle organic handheld breathing */
export const cinematicPan = (
  a: Shot,
  b: Shot,
  t0: number,
  t1: number,
  opts: { breathAmp?: number; ease?: EaseFn } = {}
) => (t: number): Shot => {
  const u = (opts.ease ?? easeSmoother)(clamp01((t - t0) / Math.max(1e-4, t1 - t0)));
  const ba = opts.breathAmp ?? 0.025;
  const bx = Math.sin(t * 1.15) * ba;
  const by = Math.cos(t * 0.85) * ba * 0.7;
  const p = lerpV3(a.pos, b.pos, u);
  const l = lerpV3(a.look, b.look, u);
  return {
    pos: [p[0] + bx, p[1] + by, p[2]],
    look: l,
    fov: (a.fov ?? 40) + ((b.fov ?? 40) - (a.fov ?? 40)) * u,
    roll: (a.roll ?? 0) + ((b.roll ?? 0) - (a.roll ?? 0)) * u,
  };
};
