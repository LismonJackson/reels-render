// Real Game-Engine 3D Rigid-Body Physics (cannon-es) with 100% deterministic 120 Hz pre-baking for Remotion.
// Because Remotion renders frames in parallel and out-of-order, live per-frame stepping causes drift.
// PhysicsWorld steps a real CANNON.World once at world setup, records exact { pos, quat } keyframes at 50 Hz
// (interpolated via lerp + slerp at any t), and logs real collision impact timestamps for frame-accurate SFX!
import * as THREE from "three";
import * as CANNON from "cannon-es";

export type V3 = [number, number, number];

export type BodySpec = {
  id: string;
  mesh?: THREE.Object3D;
  mass: number;                     // 0 = static collider, >0 = dynamic rigid body
  shape: "box" | "sphere" | "cylinder";
  size: V3;                         // box: full [w, h, d]; sphere: [r, r, r]; cylinder: [rTop, rBot, h]
  pos: V3;
  rot?: V3;                         // Euler XYZ in radians
  vel?: V3;
  angVel?: V3;
  linearDamping?: number;
  angularDamping?: number;
  sleepUntil?: number;              // freeze body until time (s) (e.g. hold arch until keystone pulled)
  material?: "stone" | "wood" | "metal" | "bouncy";
};

export type ScheduledImpulse = {
  time: number;
  bodyId: string;
  impulse: V3;
  worldPoint?: V3;
  wakeAll?: boolean;
};

export type PhysicsImpact = {
  time: number;
  bodyA: string;
  bodyB: string;
  speed: number;
  pos: V3;
};

type FrameSample = { px: number; py: number; pz: number; qx: number; qy: number; qz: number; qw: number };

const _q0 = new THREE.Quaternion();
const _q1 = new THREE.Quaternion();

export class PhysicsWorld {
  readonly world: CANNON.World;
  readonly bodies = new Map<string, CANNON.Body>();
  readonly meshes = new Map<string, THREE.Object3D>();
  private readonly sleepUntil = new Map<string, { t: number; mass: number }>();
  private readonly impulses: ScheduledImpulse[] = [];
  private readonly mats: Record<string, CANNON.Material> = {};
  private readonly tracks = new Map<string, FrameSample[]>();
  private readonly impacts: PhysicsImpact[] = [];
  private sampleFps = 50;
  private baked = false;

  constructor(opts: { gravity?: number; iterations?: number } = {}) {
    this.world = new CANNON.World({
      gravity: new CANNON.Vec3(0, opts.gravity ?? -9.81, 0),
    });
    this.world.broadphase = new CANNON.SAPBroadphase(this.world);
    this.world.allowSleep = false;
    (this.world.solver as CANNON.GSSolver).iterations = opts.iterations ?? 14;

    const stone = new CANNON.Material("stone");
    const wood = new CANNON.Material("wood");
    const metal = new CANNON.Material("metal");
    const bouncy = new CANNON.Material("bouncy");
    this.mats = { stone, wood, metal, bouncy };

    const addCM = (a: CANNON.Material, b: CANNON.Material, friction: number, restitution: number) =>
      this.world.addContactMaterial(new CANNON.ContactMaterial(a, b, { friction, restitution }));

    addCM(stone, stone, 0.62, 0.14);
    addCM(stone, wood, 0.52, 0.24);
    addCM(wood, wood, 0.48, 0.28);
    addCM(metal, stone, 0.35, 0.32);
    addCM(metal, wood, 0.35, 0.30);
    addCM(metal, metal, 0.28, 0.40);
    addCM(bouncy, stone, 0.4, 0.72);
    addCM(bouncy, wood, 0.4, 0.72);
    addCM(bouncy, bouncy, 0.35, 0.82);
  }

  /** Add an infinite static ground plane at y = groundY */
  addGround(groundY = 0, matName: "stone" | "wood" | "metal" = "stone") {
    const body = new CANNON.Body({ mass: 0, material: this.mats[matName] });
    body.addShape(new CANNON.Plane());
    body.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    body.position.set(0, groundY, 0);
    (body as unknown as { userId?: string }).userId = "__ground";
    this.world.addBody(body);
    return body;
  }

  /** Add a static or dynamic rigid body and optionally bind a Three.js mesh to it */
  addBody(spec: BodySpec): CANNON.Body {
    let shape: CANNON.Shape;
    if (spec.shape === "sphere") {
      shape = new CANNON.Sphere(spec.size[0]);
    } else if (spec.shape === "cylinder") {
      shape = new CANNON.Cylinder(spec.size[0], spec.size[1], spec.size[2], 14);
    } else {
      shape = new CANNON.Box(new CANNON.Vec3(spec.size[0] / 2, spec.size[1] / 2, spec.size[2] / 2));
    }

    const initiallyStatic = spec.sleepUntil !== undefined && spec.sleepUntil > 0 && spec.mass > 0;
    const body = new CANNON.Body({
      mass: initiallyStatic ? 0 : spec.mass,
      type: initiallyStatic ? CANNON.Body.STATIC : spec.mass === 0 ? CANNON.Body.STATIC : CANNON.Body.DYNAMIC,
      shape,
      material: this.mats[spec.material ?? "stone"],
      linearDamping: spec.linearDamping ?? 0.04,
      angularDamping: spec.angularDamping ?? 0.06,
    });
    body.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
    if (spec.rot) body.quaternion.setFromEuler(spec.rot[0], spec.rot[1], spec.rot[2], "XYZ");
    if (spec.vel && !initiallyStatic) body.velocity.set(spec.vel[0], spec.vel[1], spec.vel[2]);
    if (spec.angVel && !initiallyStatic) body.angularVelocity.set(spec.angVel[0], spec.angVel[1], spec.angVel[2]);
    (body as unknown as { userId?: string }).userId = spec.id;

    this.world.addBody(body);
    this.bodies.set(spec.id, body);
    if (spec.mesh) this.meshes.set(spec.id, spec.mesh);
    if (initiallyStatic && spec.sleepUntil !== undefined) {
      this.sleepUntil.set(spec.id, { t: spec.sleepUntil, mass: spec.mass });
    }
    return body;
  }

  /** Add a hinge constraint (swinging doors, levers, hanging signs, pendulums) */
  addHinge(bodyAId: string, bodyBId: string, pivotA: V3, axisA: V3, pivotB: V3, axisB: V3) {
    const a = this.bodies.get(bodyAId);
    const b = this.bodies.get(bodyBId);
    if (!a || !b) throw new Error(`Missing bodies for hinge: ${bodyAId}, ${bodyBId}`);
    const c = new CANNON.HingeConstraint(a, b, {
      pivotA: new CANNON.Vec3(...pivotA),
      axisA: new CANNON.Vec3(...axisA),
      pivotB: new CANNON.Vec3(...pivotB),
      axisB: new CANNON.Vec3(...axisB),
    });
    this.world.addConstraint(c);
    return c;
  }

  /** Schedule a real physical impulse at exact time t (e.g., yanking a keystone, kicking a barrel, firing a projectile) */
  scheduleImpulse(ev: ScheduledImpulse) {
    this.impulses.push(ev);
  }

  /** Deterministically step the CANNON.World at 120 Hz and bake pose keyframes at sampleFps (default 50 Hz) */
  bake(durationSec: number, sampleFps = 50, simHz = 120) {
    this.sampleFps = sampleFps;
    this.tracks.clear();
    this.impulses.sort((a, b) => a.time - b.time);
    this.impacts.length = 0;

    for (const id of this.bodies.keys()) this.tracks.set(id, []);

    let curTime = 0;
    const lastImpactByPair = new Map<string, number>();
    this.world.addEventListener("beginContact", (ev: { bodyA: CANNON.Body; bodyB: CANNON.Body }) => {
      const a = ev.bodyA, b = ev.bodyB;
      const rv = a.velocity.vsub(b.velocity);
      const speed = rv.length();
      if (speed < 1.4) return;
      const idA = (a as unknown as { userId?: string }).userId ?? "a";
      const idB = (b as unknown as { userId?: string }).userId ?? "b";
      const key = idA < idB ? `${idA}|${idB}` : `${idB}|${idA}`;
      if (curTime - (lastImpactByPair.get(key) ?? -1) < 0.14) return;
      lastImpactByPair.set(key, curTime);
      const pos: V3 = a.mass > 0 ? [a.position.x, a.position.y, a.position.z] : [b.position.x, b.position.y, b.position.z];
      this.impacts.push({ time: Number(curTime.toFixed(3)), bodyA: idA, bodyB: idB, speed: Number(speed.toFixed(2)), pos });
    });

    const dt = 1 / simHz;
    const totalSamples = Math.ceil(durationSec * sampleFps) + 2;
    let impIdx = 0;

    const record = () => {
      for (const [id, b] of this.bodies.entries()) {
        this.tracks.get(id)!.push({
          px: b.position.x, py: b.position.y, pz: b.position.z,
          qx: b.quaternion.x, qy: b.quaternion.y, qz: b.quaternion.z, qw: b.quaternion.w,
        });
      }
    };

    const wakeBody = (id: string) => {
      const info = this.sleepUntil.get(id);
      if (!info) return;
      const b = this.bodies.get(id)!;
      b.type = CANNON.Body.DYNAMIC;
      b.mass = info.mass;
      b.updateMassProperties();
      b.wakeUp();
      this.sleepUntil.delete(id);
    };

    record();
    let stepCount = 0;
    for (let s = 1; s < totalSamples; s++) {
      const targetT = s / sampleFps;
      while (stepCount * dt < targetT) {
        curTime = stepCount * dt;
        // Wake bodies scheduled for this timestamp
        for (const [id, info] of Array.from(this.sleepUntil.entries())) {
          if (curTime >= info.t) wakeBody(id);
        }
        // Apply scheduled impulses
        while (impIdx < this.impulses.length && curTime >= this.impulses[impIdx].time) {
          const ev = this.impulses[impIdx++];
          if (ev.wakeAll) {
            for (const id of Array.from(this.sleepUntil.keys())) wakeBody(id);
          } else {
            wakeBody(ev.bodyId);
          }
          const b = this.bodies.get(ev.bodyId);
          if (b) {
            const imp = new CANNON.Vec3(...ev.impulse);
            if (ev.worldPoint) b.applyImpulse(imp, new CANNON.Vec3(...ev.worldPoint).vsub(b.position));
            else b.applyImpulse(imp);
          }
        }
        this.world.step(dt);
        stepCount++;
      }
      record();
    }
    this.baked = true;
    return this;
  }

  /** Sample exact interpolated world position of a baked body at time t (useful for camera follow() tracking!) */
  poseAt(id: string, t: number): { pos: V3; quat: THREE.Quaternion } {
    const tr = this.tracks.get(id);
    if (!tr || tr.length === 0) return { pos: [0, 0, 0], quat: new THREE.Quaternion() };
    const x = Math.max(0, Math.min(tr.length - 1, t * this.sampleFps));
    const i0 = Math.floor(x);
    const i1 = Math.min(tr.length - 1, i0 + 1);
    const u = x - i0;
    const a = tr[i0], b = tr[i1];
    _q0.set(a.qx, a.qy, a.qz, a.qw);
    _q1.set(b.qx, b.qy, b.qz, b.qw);
    const quat = _q0.clone().slerp(_q1, u);
    return {
      pos: [a.px + (b.px - a.px) * u, a.py + (b.py - a.py) * u, a.pz + (b.pz - a.pz) * u],
      quat,
    };
  }

  /** Update all bound Three.js meshes to their exact deterministic physics transforms at time t */
  sync(t: number) {
    if (!this.baked) throw new Error("PhysicsWorld.sync(t) called before bake()");
    for (const [id, mesh] of this.meshes.entries()) {
      const { pos, quat } = this.poseAt(id, t);
      mesh.position.set(pos[0], pos[1], pos[2]);
      mesh.quaternion.copy(quat);
    }
  }

  /** Return logged collision impacts (for syncing frame-accurate crash/bounce SFX) */
  getImpacts(minSpeed = 2.0): PhysicsImpact[] {
    return this.impacts.filter((e) => e.speed >= minSpeed);
  }
}

/**
 * Deterministic Bullet-Time Time-Remapper for PhysicsWorld.sync(simT)!
 * Runs physics at 1.0x until `freezeStart`, eases smoothly into `slowScale` (default 0.03x) during
 * `[freezeStart, freezeEnd]` so the camera can orbit through frozen mid-air debris, then snaps back to 1.0x!
 */
export function bulletTime(t: number, freezeStart: number, freezeEnd: number, slowScale = 0.03, ramp = 0.16): number {
  if (t <= freezeStart) return t;
  const speedAt = (x: number) => {
    const enter = Math.max(0, Math.min(1, (x - freezeStart) / Math.max(1e-4, ramp)));
    const exit = Math.max(0, Math.min(1, (x - freezeEnd) / Math.max(1e-4, ramp)));
    const se = enter * enter * (3 - 2 * enter);
    const sx = exit * exit * (3 - 2 * exit);
    return 1 - (1 - slowScale) * se + (1 - slowScale) * sx;
  };
  // Deterministic 48-step Simpson/midpoint integration from freezeStart -> t (microsecond cost)
  const N = 48;
  const dt = (t - freezeStart) / N;
  let acc = freezeStart;
  for (let i = 0; i < N; i++) acc += speedAt(freezeStart + (i + 0.5) * dt) * dt;
  return acc;
}
