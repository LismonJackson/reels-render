// The Nancy Grace Roman Space Telescope (launched 30 August 2026): a donated 2.4 m spy-satellite mirror with a field of view 100x Hubble's.
import * as THREE from "three";
import { ReelDef, makeEnv, room, cam, view, V, mat, glowMat, box, block, cyl, sph, cone, torus, at, grp, noInk, pulse, hash, smooth, lerp, glowBall, spaceEnv, canvasTex, plane, globe, paintEarth, rocket, fx, table } from "../kit";

/** a space telescope: tube pointing +x, sunshade, solar deck */
function scope(color = "#e8e8ec", gold = true) {
  const tube = cyl(0.8, 0.8, 2.6, mat(color, { metal: 0.5, rough: 0.35 }), 24); tube.rotation.z = Math.PI / 2; const hood = cyl(0.86, 0.86, 0.5, mat("#2a2a30", { rough: 0.6, double: true }), 24, ); hood.rotation.z = Math.PI / 2; hood.position.x = 1.5;
  const mirror = noInk(new THREE.Mesh(new THREE.CircleGeometry(0.72, 28), mat("#bfe4ff", { metal: 1, rough: 0.08 }))); mirror.rotation.y = Math.PI / 2; mirror.position.x = 1.2;
  const g = grp(tube, hood, mirror, at(box(1.0, 1.0, 1.0, mat(gold ? "#d8b050" : "#6a6a70", { metal: 0.7, rough: 0.35 })), -1.7, 0, 0));
  const deck = box(2.6, 0.06, 2.6, mat("#2a4a9a", { metal: 0.5, rough: 0.3 })); deck.position.set(-0.2, -1.0, 0); g.add(deck); return g;
}
const field = (n: number, seed: number) => canvasTex(256, 256, (g) => { g.fillStyle = "#05060e"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < n; i++) { const x = hash(i, seed) * 256, y = hash(i, seed + 1) * 256, r = 0.6 + 2.6 * hash(i, seed + 2) ** 3; g.fillStyle = ["#ffffff", "#ffe9a8", "#bfd8ff", "#ffb8a0"][i % 4]; g.beginPath(); if (i % 9 === 0) g.ellipse(x, y, r * 3, r * 1.2, hash(i, seed + 3) * 3, 0, 7); else g.arc(x, y, r, 0, 7); g.fill(); } });

export const roman: ReelDef = {
  id: "roman", title: "The spy telescope that will map the dark universe", outfit: "jungle",
  build(R) {
    R.actor("spy", { outfit: "noir", glasses: true }); R.actor("nancy", { outfit: "keeper", glasses: true });
    // ---- a warehouse with a spare telescope
    const wh = R.set("warehouse", makeEnv({ sky: "indoorDark" })); room(wh, { w: 14, d: 13, h: 7, wall: "#4a4e58", windows: 0, floorColor: "#5a5e66" });
    const spare = wh.add(scope("#8a8e98", false), 1.0, 2.2, -5); const crate = wh.add(grp(block(4.6, 3.6, 3.2, mat("#8a6a44")), at(box(4.7, 0.2, 3.3, mat("#5a4028")), 0, 1.8, 0)), 1.0, 0, -5); const lampW = wh.add(glowBall("#fff0c8", 0.12, 40, 14, 2), 1, 6, -4);
    wh.reset = () => { crate.visible = false; spare.rotation.set(0, 0, -0.5); spare.position.set(1.0, 2.2, -5); void lampW; };
    // ---- space
    const sp = R.set("space", spaceEnv()); const tel = sp.add(scope(), 0.4, 6.4, -9); const sun = sp.add(glowBall("#fff2c0", 0.3, 20, 40, 4), -3, 10, -30), earth = sp.add(globe(0.9, paintEarth), -1.6, 3.4, -16);
    const planets = Array.from({ length: 7 }, (_, i) => sp.add(grp(sph(0.16 + 0.12 * hash(i, 1), mat(["#c86a4a", "#6a9ad8", "#d8b070", "#8a6ac8"][i % 4], { rough: 0.6 }), 14)), 0, 0, 0)); const lone = sp.add(sph(0.5, mat("#5a4a6a", { rough: 0.7 }), 20), 0, 0, 0);
    const star = sp.add(glowBall("#fff6d8", 0.5, 0, 30, 7), 0.4, 6.8, -11), mask = sp.add(noInk(new THREE.Mesh(new THREE.CircleGeometry(0.75, 32), new THREE.MeshBasicMaterial({ color: "#000000", fog: false }))), 0.4, 6.8, -10.2), hidden = sp.add(noInk(sph(0.12, glowMat("#ffb080", 2.2), 12)), 1.7, 7.3, -11);
    const darkE = Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * 6.283; return { m: sp.add(noInk(sph(0.09, glowMat(i % 2 ? "#bfd8ff" : "#ffe9a8", 2), 8)), 0, 0, -11), a, r0: 0.6 + 0.7 * hash(i, 2) }; });
    sp.reset = (T) => { tel.visible = true; tel.position.set(0.4, 6.4, -9); tel.rotation.set(0.25, -0.9 + 0.1 * Math.sin(T * 0.3), 0.3); tel.scale.setScalar(1); [...planets, lone, star, mask, hidden, earth, sun].forEach((o) => (o.visible = false)); star.light.intensity = 0; darkE.forEach((o) => (o.m.visible = false)); };
    // ---- the view: one Hubble tile against Roman's field
    const vw = R.set("view", spaceEnv());
    const wide = vw.add(noInk(plane(5.0, 2.6, new THREE.MeshBasicMaterial({ map: field(900, 5), fog: false }))), 0.1, 6.6, -9); const frame = vw.add(noInk(grp(...[[0, 1.3, 5.06, 0.05], [0, -1.3, 5.06, 0.05], [-2.5, 0, 0.05, 2.6], [2.5, 0, 0.05, 2.6]].map(([x, y, w, h]) => at(box(w, h, 0.02, glowMat("#ffe14d", 2)), x, y, 0)))), 0.1, 6.6, -8.95);
    const key = vw.add(noInk(grp(...[[0, 0.13, 0.3, 0.03], [0, -0.13, 0.3, 0.03], [-0.13, 0, 0.03, 0.26], [0.13, 0, 0.03, 0.26]].map(([x, y, w, h]) => at(box(w, h, 0.02, glowMat("#58c8ff", 2.4)), x, y, 0)))), 0.1, 6.6, -8.9);
    const chips = Array.from({ length: 18 }, (_, i) => vw.add(noInk(plane(0.5, 0.5, new THREE.MeshBasicMaterial({ color: "#3a5a9a", fog: false }))), 0, 0, -8.9));
    vw.reset = () => { wide.visible = frame.visible = key.visible = false; chips.forEach((c) => (c.visible = false)); wide.scale.setScalar(1); };
    // ---- launch
    const pad = R.set("pad", makeEnv({ sky: "day", ground: "concrete", hills: true, clouds: 6 })); const rk = pad.add(rocket(11), 0, 0.4, -14); for (const s of [-1, 1]) { const b = rocket(9.4); b.position.x = s * 1.5; rk.add(b); }
    const smoke = fx.smoke(pad, 0, 0.3, -14, { spread: 5, height: 5, rise: 0.5, count: 420, opacity: 0.42, color: "#f2efe8" }); pad.reset = () => { rk.position.y = 0.4; smoke.mesh.visible = false; rk.traverse((o) => { if ((o as THREE.PointLight).isPointLight) (o as THREE.PointLight).intensity = 0; }); rk.flame.visible = false; rk.children.forEach((c) => { const f = (c as ReturnType<typeof rocket>).flame; if (f) f.visible = false; }); };
    // ---- NASA office
    const of = R.set("office", makeEnv({ sky: "indoor" })); room(of, { w: 12, d: 12, h: 5.6, wall: "#c8ccd4", windows: 2, floorColor: "#8a8478" }); of.add(table(2.4, 1.1, 0.95, "#6a4630"), 1.4, 0, -3.6); const model = of.add(scope(), 1.4, 1.5, -3.6, 0, 0.42);
    of.reset = (T) => { model.rotation.y = T * 0.5; };

    R.label("gift", "2011", "a gift from the spy satellite agency");
    R.label("mirror", "2.4 m", "the same size as Hubble's", { style: "big" });
    R.label("name", "NANCY GRACE ROMAN", "“the mother of Hubble”");
    R.label("launch", "30 AUGUST 2026", "Falcon Heavy");
    R.label("wide", "100× HUBBLE'S VIEW", undefined, { style: "big" });
    R.label("camera", "300 MEGAPIXELS");
    R.label("dark", "DARK ENERGY");
    R.label("planets", "ROGUE PLANETS");
    R.label("corona", "THE CORONAGRAPH");
    R.label("first", "FIRST TEST IMAGES", "7 December 2026");

    const SP = view.low(6.4, 9.6, -9, 46), VW = view.low(6.6, 5.6, -9, 48);
    R.shot("hook", "space", { cam: SP, hero: { sx: -0.66, sd: 6.4, look: 0.5, arm: 0.8, expr: "wow" } });
    R.shot("gift", "warehouse", { cam: view.two(1, 2.4, 10, -5), hero: null, cast: (c) => [{ who: "spy", sx: -0.56, sd: 5.4, look: 0.6, expr: c.u > 0.5 ? "smug" : "whisper", arm: 0.6 }], act: (c) => { crate.visible = c.t < 2.2; crate.position.y = c.t < 1.6 ? 0 : (c.t - 1.6) * 14; } });
    R.shot("mirror", "warehouse", { cam: cam.push([4.6, 3.6, -1.0], [4.0, 3.2, -2.0], [1.6, 2.5, -5], undefined, 40), hero: null, act: () => { spare.rotation.set(0, -0.9, -0.2); } });
    R.shot("turn", "warehouse", { cam: view.low(2.6, 9, -5, 46), hero: { sx: -0.66, sd: 6, look: 0.5, expr: "idea", arm: 0.7 }, act: (c) => { spare.rotation.set(0, 0, lerp(-1.3, 1.2, smooth(c.t / 2.4))); } });
    R.shot("name", "office", { cam: view.two(1, 2.0, 9, -3.6), hero: null, cast: (c) => [{ who: "nancy", sx: -0.56, sd: 5.2, look: 0.6, expr: c.u > 0.5 ? "proud" : "smile", arm: 0.6 }] });
    R.shot("launch", "pad", { cam: view.low(7, 13, -14, 50), hero: { sx: -0.62, sd: 6.6, look: 0.4, expr: "grin" }, act: (c) => { const on = c.t > 0.8, k = Math.max(0, c.t - 1.2); smoke.mesh.visible = on; rk.flame.visible = on; rk.light.intensity = on ? 90 : 0; rk.children.forEach((ch) => { const f = (ch as ReturnType<typeof rocket>).flame; if (f) { f.visible = on; f.scale.y = 0.8 + 0.3 * Math.sin(c.T * 40); } }); rk.flame.scale.y = 0.8 + 0.3 * Math.sin(c.T * 37); rk.position.y = 0.4 + 0.3 * k * k; }, shake: (c) => (c.t > 0.8 ? 0.05 : 0) });
    R.shot("wide", "view", { cam: VW, hero: { sx: -0.68, sd: 4.4, look: 0.5, expr: "wow", arm: 0.7 }, act: (c) => { key.visible = true; const k = smooth((c.t - 3.2) / 1.4); wide.visible = frame.visible = k > 0.01; wide.scale.setScalar(0.08 + 0.92 * k); frame.scale.setScalar(0.08 + 0.92 * k); } });
    R.shot("camera", "view", { cam: VW, hero: { sx: -0.68, sd: 4.4, look: 0.5, expr: "focus" }, act: (c) => { chips.forEach((ch, i) => { ch.visible = c.t > 0.3 + i * 0.12; ch.position.set(0.1 - 1.375 + (i % 6) * 0.55, 6.6 + 0.6 - Math.floor(i / 6) * 0.6, -8.9); }); frame.visible = true; } });
    R.shot("dark", "space", { cam: SP, hero: { sx: -0.66, sd: 6.4, look: 0.5, expr: "whisper", arm: 0.6 }, act: (c) => { tel.visible = false; darkE.forEach((o) => { o.m.visible = true; const r = o.r0 * (1 + 0.5 * c.t + 0.09 * c.t * c.t); o.m.position.set(0.3 + r * Math.cos(o.a) * 0.75, 6.6 + r * Math.sin(o.a), -11); }); } });
    R.shot("planets", "space", { cam: SP, hero: { sx: -0.66, sd: 6.4, look: 0.5, expr: "idea" }, act: (c) => { tel.position.set(-0.9, 4.6, -8); tel.scale.setScalar(0.5); planets.forEach((p, i) => { p.visible = c.t > 0.4 + i * 0.3; p.position.set(-0.6 + 2.2 * hash(i, 3), 6.2 + 3.6 * hash(i, 4), -11); }); lone.visible = c.t > 4.2; lone.position.set(lerp(3, -0.2, smooth((c.t - 4.2) / 3)), 7.4, -9.5); } });
    R.shot("corona", "space", { cam: view.low(6.8, 8.5, -11, 44), hero: null, act: (c) => { tel.visible = false; star.visible = true; star.light.intensity = 40; const k = smooth((c.t - 2) / 1.2); mask.visible = k > 0.5; star.halo.scale.setScalar(7 - 5.6 * k); hidden.visible = k > 0.9; hidden.scale.setScalar(1 + 0.3 * Math.sin(c.T * 5)); } });
    R.shot("first", "space", { cam: cam.push([0.6, 3.6, 2], [0.4, 4.4, -1], [0.3, 6.2, -9], undefined, 44), hero: null, act: (c) => { earth.visible = sun.visible = true; tel.rotation.y = -0.9 + 0.5 * c.u; } });
    R.shot("end", "space", { cam: view.talk(1.6, 3), hero: (c) => ({ sx: 0, sd: 3.9, look: 0, expr: c.u > 0.6 ? "smile" : "proud", arm: 0.4 }), act: () => { tel.position.set(1.6, 6.4, -11); tel.scale.setScalar(0.6); } });
    void cone; void torus; void pulse; void view;
  },
};
