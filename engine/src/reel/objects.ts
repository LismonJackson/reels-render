// Objects built for one story each (plain three.js shapes, no downloaded models). Sizes are in metres, measured against the 1.85 m figure.
// Every maker returns a group standing on y = 0 at its own origin, plus the moving parts by name, so a shot can animate them.
// Look at them before use:   node tools/reel_render.mjs objsheet --stills 0.5,1.5,2.5,... --q draft      (worlds/objsheet.ts)
import * as THREE from "three";
import { mat, glowMat, box, cyl, sph, cone, torus, block, grp, at, bar, V, sh } from "./kit";

const IRON = () => mat("#3a3f46", { metal: 0.7, rough: 0.45 }), COPPER = () => mat("#c47a3a", { metal: 0.9, rough: 0.3 }), WOOD = (c = "#8a6240") => mat(c, { rough: 0.85 });

/** A big knife switch on a slate panel, on a timber post: `arm` swings on its hinge. open(0) = lifted, open(1)... use setSwitch(). */
export function knifeSwitch() {
  const g = new THREE.Group(), dark = mat("#2a2a30");
  g.add(block(0.22, 1.0, 0.22, WOOD("#6a4c34")));                                                    // post
  const panel = box(0.62, 0.9, 0.07, mat("#4a4f58", { rough: 0.6 })); panel.position.set(0, 0.98, 0.12); g.add(panel);
  for (const y of [0.64, 1.2]) for (const x of [-0.14, 0.14]) g.add(at(box(0.07, 0.13, 0.1, COPPER()), x, y, 0.2));   // hinge blocks (bottom) and jaws (top)
  const arm = new THREE.Group(); arm.position.set(0, 0.64, 0.22);                                     // hinge at the bottom: the lever is thrown up into the jaws
  for (const x of [-0.14, 0.14]) arm.add(at(box(0.035, 0.6, 0.05, COPPER()), x, 0.28, 0.03));          // two blades
  arm.add(at(box(0.4, 0.05, 0.05, dark), 0, 0.5, 0.05));                                              // cross bar
  const handle = cyl(0.04, 0.04, 0.3, WOOD("#3a2618"), 10); handle.rotation.z = Math.PI / 2; handle.position.set(0.33, 0.5, 0.05); arm.add(handle);   // grip out to the side
  arm.add(at(sph(0.05, WOOD("#3a2618"), 10), 0.48, 0.5, 0.05));
  g.add(arm);
  for (const x of [-0.14, 0.14]) g.add(bar(V(x, 0.58, 0.16), V(x * 2.2, 0.03, 0.05), 0.022, mat("#1c1c20")));   // cables down to the floor
  return Object.assign(sh(g), { arm });
}
/** Throw angle of the open switch, and where the middle of its grip is in the switch's own frame for k = 0 (open) .. 1 (closed). */
export const SWITCH_OPEN = 0.9;
export const switchGrip = (k: number): [number, number, number] => { const th = SWITCH_OPEN * (1 - Math.max(0, Math.min(1, k))); return [0.34, 0.64 + 0.5 * Math.cos(th) - 0.05 * Math.sin(th), 0.22 + 0.5 * Math.sin(th) + 0.05 * Math.cos(th)]; };
/** k = 0 open (lever tilted out toward the operator), k = 1 closed (blades up in the jaws) */
export const setSwitch = (s: { arm: THREE.Group }, k: number) => { s.arm.rotation.x = SWITCH_OPEN * (1 - Math.max(0, Math.min(1, k))); };

/** A cast-iron hand pump on a plank platform with a bucket under the spout: `lever` is the handle. */
export function waterPump(color = "#2f5a4a") {
  const g = new THREE.Group(), m = mat(color, { metal: 0.5, rough: 0.5 });
  g.add(block(1.3, 0.1, 1.0, WOOD("#9a7a52")));
  const body = cyl(0.1, 0.13, 1.05, m, 14); body.position.y = 0.62; g.add(body);
  const head = cyl(0.15, 0.11, 0.3, m, 14); head.position.y = 1.28; g.add(head);
  g.add(at(sph(0.15, m, 14), 0, 1.44, 0));
  const spout = cyl(0.05, 0.065, 0.42, m, 10); spout.rotation.z = Math.PI / 2 - 0.35; spout.position.set(0.26, 1.12, 0); g.add(spout);
  const lever = new THREE.Group(); lever.position.set(-0.08, 1.36, 0);
  const rod = cyl(0.028, 0.034, 0.95, m, 8); rod.rotation.z = Math.PI / 2; rod.position.set(-0.42, 0, 0); lever.add(rod);
  lever.add(at(sph(0.05, m, 10), -0.9, 0, 0));
  g.add(lever);
  const bucket = cyl(0.2, 0.15, 0.3, mat("#8f8f96", { metal: 0.6, rough: 0.5 }), 14); bucket.position.set(0.46, 0.25, 0); g.add(bucket);
  g.add(at(torus(0.2, 0.012, IRON(), 20), 0.46, 0.4, 0));
  return Object.assign(sh(g), { lever });
}
/** k = 0 handle up, 1 handle down */
export const setPump = (p: { lever: THREE.Group }, k: number) => { p.lever.rotation.z = 0.55 - 1.0 * Math.max(0, Math.min(1, k)); };

/** A belt-driven dynamo of the 1890s on a brick plinth, the "two tall coils" kind: a copper-wound armature turning between two pole
 *  pieces, each carrying an upright field coil, joined by an iron yoke on top; commutator with brushes at one end, belt pulley at the
 *  other. `rotor` spins; `smoke` and `spark` stay hidden until the machine burns out (setDynamo). */
export function dynamo() {
  const g = new THREE.Group(), iron = IRON(), steel = mat("#c9ced6", { metal: 1, rough: 0.25 });
  g.add(block(2.9, 0.32, 1.7, mat("#9a4a36", { rough: 0.9 })));                                       // brick plinth
  g.add(at(box(2.6, 0.1, 1.4, iron), 0, 0.37, 0));                                                    // bed plate
  for (const x of [-1.0, 1.0]) g.add(at(box(0.16, 0.62, 0.34, iron), x, 0.72, 0));                    // bearing pedestals
  for (const z of [-0.47, 0.47]) {
    g.add(at(box(0.9, 0.5, 0.2, iron), 0, 0.82, z));                                                  // pole pieces beside the armature
    const coil = cyl(0.24, 0.24, 1.15, COPPER(), 20); coil.position.set(0, 1.64, z); g.add(coil);     // upright field coils
    for (const y of [1.1, 2.2]) g.add(at(cyl(0.29, 0.29, 0.07, iron, 20), 0, y, z));                  // coil cheeks
  }
  g.add(at(box(0.7, 0.2, 1.5, iron), 0, 2.33, 0));                                                    // yoke across the top
  const rotor = new THREE.Group(); rotor.position.set(0, 0.92, 0);
  const drum = cyl(0.3, 0.3, 0.86, COPPER(), 24); drum.rotation.z = Math.PI / 2; rotor.add(drum);
  for (let i = 0; i < 12; i++) { const w = box(0.86, 0.03, 0.03, mat("#7a4a22")); const a = (i * Math.PI) / 6; w.position.set(0, 0.3 * Math.cos(a), 0.3 * Math.sin(a)); rotor.add(w); }   // winding bars: they show the spin
  const shaft = cyl(0.05, 0.05, 2.7, steel, 10); shaft.rotation.z = Math.PI / 2; rotor.add(shaft);
  const comm = cyl(0.16, 0.16, 0.3, mat("#d9a25a", { metal: 1, rough: 0.3 }), 18); comm.rotation.z = Math.PI / 2; comm.position.x = -0.68; rotor.add(comm);   // commutator
  const pulley = cyl(0.36, 0.36, 0.18, iron, 22); pulley.rotation.z = Math.PI / 2; pulley.position.x = 1.25; rotor.add(pulley);
  for (let i = 0; i < 3; i++) { const sp = box(0.04, 0.64, 0.06, steel); sp.position.x = 1.25; sp.rotation.x = (i * Math.PI) / 3; rotor.add(sp); }
  g.add(rotor);
  for (const z of [-0.2, 0.2]) g.add(at(box(0.06, 0.05, 0.16, mat("#1c1c20")), -0.68, 0.92, z * 1.3));   // brushes on the commutator
  g.add(bar(V(1.25, 1.28, 0), V(1.25, 3.3, -1.9), 0.035, mat("#4a3a2c")), bar(V(1.25, 0.56, 0), V(1.25, 2.7, -2.2), 0.035, mat("#4a3a2c")));   // belt up to the line shaft
  const smoke = new THREE.Group(); smoke.position.set(-0.3, 1.2, 0.1); smoke.visible = false;
  for (let i = 0; i < 7; i++) { const s = sph(0.16 + 0.03 * i, mat("#34343a", { rough: 1 }), 10); s.castShadow = false; smoke.add(s); }
  g.add(smoke);
  const spark = at(sph(0.12, glowMat("#ffd27a", 3), 8), -0.68, 1.02, 0.22); spark.visible = false; g.add(spark);
  return Object.assign(sh(g), { rotor, smoke, spark });
}
/** k = 0 healthy, k > 0 burned out: rotor stops, smoke rises (T animates the puffs) */
export const setDynamo = (d: { rotor: THREE.Group; smoke: THREE.Group; spark: THREE.Object3D }, T: number, k: number) => {
  d.rotor.rotation.x = k > 0 ? 0.6 : T * 9;
  d.smoke.visible = k > 0.02; d.spark.visible = k > 0.02 && Math.sin(T * 31) > 0.4;
  d.smoke.children.forEach((s, i) => { const u = (T * 0.3 + i / 7) % 1; s.position.set(0.3 * Math.sin(i * 2.3 + T) * u, u * 1.9 * k, 0.25 * Math.cos(i * 1.7) * u); s.scale.setScalar(0.5 + 1.2 * u); });
};

/** A butterfly drawn large for the screen (about 18 cm across): two outlined wings that flap, a body, and the "blue fire": a faint glow (halo.visible) and a bright point on each wing tip (tips). */
export function butterfly(color = "#e8a23a") {
  const g = new THREE.Group(), wm = mat(color, { double: true, rough: 0.7 }), em = mat("#2a1a24", { double: true, rough: 0.8 });
  const wings: THREE.Group[] = [], tips: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const piv = new THREE.Group();
    const wing = (r: number, sy: number, x: number, y: number) => {
      const edge = new THREE.Mesh(new THREE.CircleGeometry(r + 0.009, 16), em); edge.scale.set(1, sy, 1); edge.position.set(s * x, y, 0); piv.add(edge);
      for (const z of [0.002, -0.002]) { const c = new THREE.Mesh(new THREE.CircleGeometry(r, 16), wm); c.scale.set(1, sy, 1); c.position.set(s * x, y, z); piv.add(c); }
    };
    wing(0.06, 1.25, 0.06, 0.025); wing(0.042, 1, 0.046, -0.05);
    const tip = sph(0.022, glowMat("#7fd0ff", 3, 1), 8); tip.position.set(s * 0.112, 0.075, 0); tip.visible = false; piv.add(tip); tips.push(tip);
    wings.push(piv); g.add(piv);
  }
  g.add(cyl(0.011, 0.011, 0.11, mat("#241726"), 6));
  const halo = sph(0.1, glowMat("#4aa8ff", 1.2, 0.2), 12); halo.visible = false; g.add(halo);
  g.scale.setScalar(1.5);
  return Object.assign(g, { wings, halo, tips });
}
export const flap = (b: { wings: THREE.Group[] }, T: number, phase = 0) => { const a = 0.95 * Math.sin(T * 22 + phase); b.wings[0].rotation.y = a; b.wings[1].rotation.y = -a; };

/** A horse with iron shoes that catch the light (the kit horse, reshod): `legs` gallop with gallop() from the kit. */
export function shodHorse(base: THREE.Group & { legs: THREE.Group[] }) {
  base.legs.forEach((l) => l.add(at(torus(0.085, 0.022, mat("#c9ced6", { metal: 1, rough: 0.2 }), 12), 0, -1.06, 0)));
  base.legs.forEach((l) => { const t = l.children[l.children.length - 1]; t.rotation.x = Math.PI / 2; });
  return base;
}
/** Three shipping crates, stacked and askew, with rope handles and a stencilled stripe. */
export function crateStack() {
  const g = new THREE.Group();
  const one = (w: number, h: number, d: number, c: string) => { const k = grp(block(w, h, d, WOOD(c))); for (const y of [0.08, h - 0.08]) k.add(at(box(w * 1.03, 0.07, d * 1.03, WOOD("#6a4c34")), 0, y, 0)); k.add(at(box(w * 0.5, 0.09, 0.01, mat("#2a2a30")), 0, h * 0.55, d / 2 + 0.006)); return k; };
  g.add(at(one(1.1, 0.8, 0.8, "#b98a54"), 0, 0, 0), at(one(0.9, 0.7, 0.7, "#c79a62"), 1.15, 0, 0.1, 0.25), at(one(0.8, 0.6, 0.65, "#a9793f"), 0.1, 0.8, 0, -0.3));
  return sh(g);
}
// keep the unused primitive imports available to reels that extend this file
void cone;
