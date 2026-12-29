// Wojtek, the Syrian brown bear who served with the Polish 22nd Artillery Supply Company.
import * as THREE from "three";
import { ReelDef, makeEnv, cam, view, V, mat, glowMat, box, block, cyl, sph, cone, post3, at, grp, noInk, pulse, hash, smooth, lerp, fx, tree, rock, house, truck, crate, glowBall, fence, canvasTex, plane } from "../kit";

/** toy bear standing upright; s = scale (cub 0.45, adult 1.25). arms / head returned for animation */
function bear(s = 1) {
  const fur = mat("#7a5232", { rough: 1 }), dark = mat("#4a3020", { rough: 1 }), g = new THREE.Group();
  const body = sph(0.55, fur, 18); body.scale.set(1, 1.25, 0.9); body.position.y = 1.0; g.add(body);
  const belly = sph(0.4, mat("#b8905a", { rough: 1 }), 14); belly.scale.set(0.9, 1.1, 0.5); belly.position.set(0, 0.95, 0.32); g.add(belly);
  const head = grp(sph(0.36, fur, 16), at(sph(0.17, mat("#b8905a", { rough: 1 }), 12), 0, -0.06, 0.3), at(noInk(sph(0.06, mat("#1a1010"), 8)), 0, -0.02, 0.46), ...[-1, 1].map((x) => at(sph(0.12, dark, 10), x * 0.27, 0.3, 0)), ...[-1, 1].map((x) => at(noInk(sph(0.04, mat("#101010"), 6)), x * 0.14, 0.1, 0.32))); head.position.y = 1.95; g.add(head);
  const arms = [-1, 1].map((x) => { const p = new THREE.Group(); p.position.set(x * 0.52, 1.45, 0.05); const a = cyl(0.15, 0.13, 0.75, fur, 10); a.position.y = -0.36; p.add(a, at(sph(0.15, dark, 10), 0, -0.76, 0)); p.rotation.z = x * 0.35; g.add(p); return p; });
  for (const x of [-1, 1]) g.add(at(cyl(0.2, 0.22, 0.55, fur, 10), x * 0.28, 0.28, 0), at(sph(0.22, dark, 10), x * 0.28, 0.08, 0.12));
  g.scale.setScalar(s); g.traverse((m) => { const mm = m as THREE.Mesh; if (mm.isMesh) { mm.castShadow = true; mm.receiveShadow = true; } });
  return Object.assign(g, { arms, head });
}
const shell = () => { const g = grp(cyl(0.11, 0.11, 0.6, mat("#b8862c", { metal: 0.8, rough: 0.3 }), 12), at(cone(0.11, 0.26, mat("#5a5a58", { metal: 0.5 }), 12), 0, 0.43, 0)); return g; };

export const wojtek: ReelDef = {
  id: "wojtek", title: "Wojtek, the soldier bear", outfit: "general",
  build(R) {
    const crowd = R.extras(8);
    // ---- Iran, 1942: dry hills, a road, an army lorry
    const iran = R.set("iran", makeEnv({ sky: "golden", ground: "sand", groundColor: "#d8b880", hills: true, clouds: 3 }));
    for (let i = 0; i < 9; i++) iran.add(rock(0.8 + 1.4 * hash(i, 1), "#b89a78", i), (i % 2 ? 1 : -1) * (4.5 + 6 * hash(i, 2)), 0, -4 - i * 2.6);
    iran.add(truck("#5a6a4a"), 3.6, 0, -7, 0.5);
    const cub = iran.add(bear(0.45), 0.6, 0, -3.4); const bottle = iran.add(grp(cyl(0.07, 0.07, 0.3, mat("#dfeee6", { rough: 0.15, opacity: 0.85 }), 10), at(cyl(0.03, 0.03, 0.14, mat("#dfeee6", { rough: 0.15 }), 8), 0, 0.22, 0)), 0, 0, 0); bottle.visible = false;
    iran.reset = (T) => { cub.position.set(0.6, 0, -3.4); cub.rotation.set(0, 0.2 * Math.sin(T), 0); cub.arms.forEach((a, i) => (a.rotation.z = (i ? 1 : -1) * 0.35)); bottle.visible = false; };
    // ---- the camp
    const camp = R.set("camp", makeEnv({ sky: "day", ground: "dirt", groundColor: "#b8a070", hills: true, clouds: 5 }));
    for (const [x, z] of [[-6.5, -8], [6.5, -9], [-7, -16], [7, -17]]) camp.add(grp(at(block(4, 1.6, 5, mat("#8a9a6a")), 0, 0, 0), at(cone(3.4, 1.6, mat("#7a8a5a"), 4), 0, 2.4, 0)), x, 0, z, Math.PI / 4);
    for (let i = 0; i < 7; i++) camp.add(tree(5 + 2 * hash(i, 3), "round", "#6a9a5a", i), -18 + i * 6, 0, -24 - 3 * hash(i, 4));
    camp.add(truck("#5a6a4a"), -4.4, 0, -3.6, 0.7); for (let i = 0; i < 5; i++) camp.add(crate(0.7, "#6a7a4a"), 3.2 + (i % 3) * 0.8, i > 2 ? 0.7 : 0, -2.4 - (i % 2) * 0.8, i * 0.3);
    const big = camp.add(bear(1.25), 0.4, 0, -4.2); const mug = grp(cyl(0.12, 0.1, 0.26, glowMat("#e8a030", 1.0), 12), at(cyl(0.125, 0.125, 0.07, mat("#fffbe8"), 12), 0, 0.16, 0)); big.arms[1].add(mug); mug.position.set(0, -0.86, 0.1); mug.visible = false;
    const cig = noInk(grp(cyl(0.015, 0.015, 0.16, mat("#f4f0e4"), 6), at(sph(0.02, glowMat("#ff5a20", 3), 6), 0, 0.09, 0))); cig.rotation.x = Math.PI / 2; cig.position.set(0.1, -0.1, 0.52); big.head.add(cig); cig.visible = false;
    const paybook = camp.add(grp(block(0.9, 1.2, 0.06, mat("#7a2a2a")), at(plane(0.5, 0.5, mat("#ffffff", { map: canvasTex(64, 64, (g) => { g.fillStyle = "#e8d8b0"; g.fillRect(0, 0, 64, 64); g.fillStyle = "#7a5232"; g.beginPath(); g.arc(32, 36, 16, 0, 7); g.arc(20, 20, 7, 0, 7); g.arc(44, 20, 7, 0, 7); g.fill(); }) })), 0, 0.7, 0.04)), 2.6, 0.9, -2.6, -0.3); paybook.visible = false;
    camp.reset = (T) => { big.position.set(0.4, 0, -4.2); big.rotation.set(0, 0.15 * Math.sin(T * 0.8), 0); big.arms.forEach((a, i) => { a.rotation.set(0, 0, (i ? 1 : -1) * 0.35); }); mug.visible = cig.visible = paybook.visible = false; big.scale.setScalar(1.25); };
    // ---- Monte Cassino
    const mc = R.set("cassino", makeEnv({ sky: "storm", ground: "dirt", groundColor: "#8a7a62", hills: true, fog: ["#8a8a88", 24, 140], clouds: 6 }));
    mc.add(cone(26, 22, mat("#6a6458", { flat: true }), 9), 0, 0, -60); mc.add(house(9, 5, 6, { wall: "#c8c0b0", roof: "#7a5a4a", flat: true }), 0, 21.5, -60);
    for (let i = 0; i < 10; i++) mc.add(rock(1 + 1.5 * hash(i, 5), "#7a7468", i), (i % 2 ? 1 : -1) * (5 + 6 * hash(i, 6)), 0, -3 - i * 2.4);
    const gunG = mc.add(grp(at(cyl(0.16, 0.2, 3.4, mat("#4a5240", { metal: 0.5 }), 12), 0, 1.5, -1.2), at(block(1.6, 0.9, 1.2, mat("#4a5240")), 0, 0.5, 0.2), ...[-1, 1].map((x) => at(noInk(cyl(0.6, 0.6, 0.2, mat("#2a2a2a"), 14)), x * 0.95, 0.6, 0.2))), -3.4, 0, -9, 0.5); (gunG.children[0] as THREE.Mesh).rotation.x = -1.0; gunG.children.slice(2).forEach((w) => (w.rotation.z = Math.PI / 2));
    mc.add(truck("#5a6a4a"), 4.2, 0, -4, 2.4); const flash = mc.add(glowBall("#ffd080", 0.3, 0, 30, 4), -4.6, 3.2, -11.2);
    const hauler = mc.add(bear(1.25), 2.4, 0, -4); const load = crate(0.75, "#6a7a4a"); hauler.add(load); load.position.set(0, 0.75, 0.55); load.scale.setScalar(0.8);
    fx.smoke(mc, -6, 0, -22, { spread: 2, height: 10, opacity: 0.2, color: "#4a4642" });
    mc.reset = () => { flash.light.intensity = 0; flash.visible = false; };
    // ---- Scotland
    const sc = R.set("zoo", makeEnv({ sky: "day", ground: "grass", hills: true, clouds: 6 }));
    sc.add(fence(V(-9, 0, -3), V(9, 0, -3), 1.3, "#5a5a5a")); for (let i = 0; i < 7; i++) sc.add(rock(1.2 + 1.4 * hash(i, 7), "#8a8a84", i), -8 + i * 2.7, 0, -9 - 2 * hash(i, 8));
    for (let i = 0; i < 6; i++) sc.add(tree(6 + 2 * hash(i, 9), "round", undefined, i), -16 + i * 6.4, 0, -15 - 3 * hash(i, 10));
    const old = sc.add(bear(1.5), 0.3, 0, -6.4); const statue = sc.add(grp(block(1.8, 0.9, 1.4, mat("#8a8a88")), at(bear(1.0), 0, 0.9, 0)), 0.3, 0, -6.4); statue.traverse((m) => { const mm = m as THREE.Mesh; if (mm.isMesh && !(mm.material as THREE.MeshBasicMaterial).isMeshBasicMaterial) mm.material = mat("#6a5a48", { metal: 0.7, rough: 0.4 }); });
    sc.reset = (T) => { statue.visible = false; old.visible = true; old.rotation.y = 0.2 * Math.sin(T * 0.6); old.arms[1].rotation.z = 0.35; };

    R.label("found", "IRAN, 1942");
    R.label("bought", "WOJTEK", undefined, { style: "big" });
    R.label("grow", "22nd ARTILLERY SUPPLY COMPANY");
    R.label("enlist", "PRIVATE WOJTEK");
    R.label("cassino", "MONTE CASSINO", "1944");
    R.label("carry", "45 kg CRATES");
    R.label("emblem", "CORPORAL WOJTEK");
    R.label("scot", "EDINBURGH ZOO", "1947");
    R.label("zoo", "500 kg", "died 1963, aged 21", { style: "big" });

    const sol = (c: { T: number }, n: number, x0: number, z0: number, expr: "grin" | "laugh" | "neutral" | "shock" | "stern" = "grin", mode: "stand" | "march" = "stand") => { for (let i = 0; i < n; i++) crowd.put({ x: x0 + i * 1.0, z: z0 - (i % 2) * 0.7, kind: "soldier", outfit: i, mode, phase: c.T * 1.2 + i * 0.3, expr, look: -1 }); };
    R.shot("hook", "camp", { cam: view.two(1, 1.8, 9.5, -4.2), hero: { sx: -0.6, sd: 5, look: 0.6, arm: 0.9, expr: "proud" }, act: (c) => { big.arms[1].rotation.z = 0.35 + 2.3 * smooth((c.t - 2) / 0.5); big.arms[1].rotation.x = -0.3; paybook.visible = c.t > 4.4; } });
    R.shot("found", "iran", { cam: view.two(-1, 1.2, 9, -3.4), hero: { sx: 0.6, sd: 5, look: -0.6, expr: "sad" }, act: (c) => { crowd.put({ x: -0.5, z: -3.6, outfit: 4, mode: "stand", expr: "nervous", look: 1, scale: 0.75 }); sol(c, 2, -3.4, -4.4, "neutral"); } });
    R.shot("bought", "iran", { cam: view.on([0.6, 0.7, -3.4], 4, 1.1, 0.4, 36), hero: null, act: (c) => { cub.arms.forEach((a, i) => (a.rotation.z = (i ? 1 : -1) * (0.6 + 0.5 * Math.sin(c.T * 4)))); cub.position.y = 0.06 * Math.abs(Math.sin(c.T * 4)); }, cInf: 9 });
    R.shot("milk", "iran", { cam: view.on([0.6, 0.8, -3.4], 4.4, 1.2, -0.4, 38), hero: { sx: 0.66, sd: 3.6, look: -0.7, expr: "smile", arm: 0.8 }, act: (c) => { bottle.visible = true; bottle.position.set(0.6, 1.05 + 0.03 * Math.sin(c.T * 6), -3.05); bottle.rotation.x = 2.2; cub.arms.forEach((a) => { a.rotation.x = -1.6; a.rotation.z = 0; }); } });
    R.shot("grow", "camp", { cam: view.arc([0.4, 1.4, -4.2], 9.5, -20, 16, 1.9), hero: { sx: -0.62, sd: 5, look: 0.6, expr: "laugh" },
      act: (c) => { const k = Math.sin(c.T * 3); big.rotation.z = 0.12 * k; big.arms.forEach((a, i) => (a.rotation.z = (i ? 1 : -1) * (1.2 + 0.4 * k))); big.scale.setScalar(lerp(0.7, 1.25, smooth(c.u * 1.6))); crowd.put({ x: 1.7, z: -4.2, kind: "soldier", outfit: 1, mode: "stand", expr: "laugh", tilt: -10 * k, look: -1, wave: 0.8 }); sol(c, 2, 3.2, -6, "laugh"); } });
    R.shot("beer", "camp", { cam: view.on([0.4, 1.9, -4.2], 5.4, 1.8, 0.4), hero: null, act: (c) => { mug.visible = true; cig.visible = c.t > 3.6; big.arms[1].rotation.set(-1.9 - 0.5 * pulse(c.t, 1.4, 0.4, 0.8, 0.5), 0, 0.2); big.head.rotation.x = -0.3 * pulse(c.t, 1.4, 0.4, 0.8, 0.5); }, cInf: 8 });
    R.shot("ship", "camp", { cam: view.two(1, 1.8, 9.5, -4.2), hero: { sx: -0.62, sd: 5, look: 0.6, expr: "stern", arm: 0.5 }, act: (c) => { sol(c, 3, 2.2, -5.4, "stern"); big.head.rotation.z = 0.2 * Math.sin(c.T * 2); } });
    R.shot("enlist", "camp", { cam: view.on([0.4, 1.8, -4.2], 5.8, 1.8, -0.3), hero: { sx: 0.66, sd: 4.4, look: -0.6, expr: "proud", arm: 0.7 }, act: (c) => { paybook.visible = true; big.arms[1].rotation.z = 0.35 + 2.3 * smooth((c.t - 1.2) / 0.5); big.arms[1].rotation.x = -0.3; } });
    R.shot("cassino", "cassino", { cam: view.low(12, 11, -50, 52), hero: { sx: -0.55, sd: 6.6, look: 0.5, expr: "stern", arm: 0.7 },
      act: (c) => { const k = pulse(c.t % 2.6, 0.3, 0.05, 0.08, 0.4); flash.visible = k > 0.02; flash.light.intensity = 160 * k; hauler.visible = false; sol(c, 3, 1.4, -6, "stern", "march"); }, shake: (c) => 0.06 * pulse(c.t % 2.6, 0.3, 0.05, 0.2, 0.5) });
    R.shot("carry", "cassino", { cam: cam.push([4.5, 1.6, 6], [3.6, 1.8, 4], [0, 1.4, -6], undefined, 44), hero: { sx: 0.66, sd: 4.6, look: -0.7, expr: "wow" },
      act: (c) => { hauler.visible = true; const u = (c.t / 9) % 1; hauler.position.set(lerp(3.2, -2.2, u), 0.05 * Math.abs(Math.sin(c.T * 5)), lerp(-4, -8, u)); hauler.rotation.y = -1.0; hauler.rotation.z = 0.05 * Math.sin(c.T * 5); hauler.arms.forEach((a) => { a.rotation.x = -1.3; a.rotation.z = 0; }); const k = pulse(c.t % 3.1, 0.3, 0.05, 0.08, 0.4); flash.visible = k > 0.02; flash.light.intensity = 160 * k; } });
    R.shot("emblem", "camp", { cam: view.two(-1, 1.8, 9.5, -4.2), hero: { sx: 0.62, sd: 5, look: -0.6, expr: "proud", pose: "crossedArms" }, act: (c) => { big.arms[1].rotation.z = 2.65; big.arms[1].rotation.x = -0.3; sol(c, 3, -4.2, -5.6, "grin"); } });
    R.shot("scot", "zoo", { cam: view.two(1, 1.8, 10, -6.4), hero: { sx: -0.62, sd: 5.2, look: 0.6, expr: "smile", arm: 0.6 } });
    R.shot("zoo", "zoo", { cam: view.on([0.3, 3.05, -6.4], 7, 1.9, 0.3), hero: null, act: (c) => { old.arms[1].rotation.z = 0.35 + 2.2 * pulse(c.t, 1.5, 0.5, 2, 0.6); for (let i = 0; i < 3; i++) crowd.put({ x: -2.6 + i * 1.1, z: -1.6, outfit: i + 1, mode: "stand", expr: "grin", wave: 0.6 + 0.4 * Math.sin(c.T * 5 + i) }); } });
    R.shot("end", "zoo", { cam: view.arc([0.3, 1.8, -6.4], 9, 18, -14, 2), hero: { sx: 0.62, sd: 5, look: -0.6, expr: "proud" }, act: () => { statue.visible = true; old.visible = false; } });
    void shell; void box; void post3; void house;
  },
};
