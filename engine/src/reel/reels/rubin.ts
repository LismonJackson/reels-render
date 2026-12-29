// The Vera C. Rubin Observatory: a 3,200 megapixel camera filming the southern sky for ten years (survey began 2026).
import * as THREE from "three";
import { ReelDef, makeEnv, room, cam, view, V, mat, glowMat, box, block, cyl, sph, torus, at, grp, noInk, pulse, hash, smooth, lerp, glowBall, Rings, spaceEnv, canvasTex, plane, rock, truck, table, globe, paintMoon, scatterMesh } from "../kit";

export const rubin: ReelDef = {
  id: "rubin", title: "The camera that films the whole sky", outfit: "keeper",
  build(R) {
    R.actor("vera", { outfit: "rival", glasses: true });
    // ---- Cerro Pachon
    const pk = R.set("peak", makeEnv({ sky: "night", ground: "dirt", groundColor: "#4a3c34", stars: true, hills: true }));
    for (let i = 0; i < 10; i++) pk.add(rock(1 + 2 * hash(i, 1), "#5a4a42", i), -8 + 16 * hash(i, 2), 0, -4 - 12 * hash(i, 3));
    const obs = pk.add(grp(block(7, 3.4, 5, mat("#c8ccd4")), at(block(4.4, 2.2, 4.4, mat("#dfe3ea")), 2.4, 0, -0.4), at(cyl(2.6, 2.6, 3.2, mat("#e8ecf2", { metal: 0.3, rough: 0.4 }), 10), -1.2, 3.4, 0), at(box(1.3, 3.3, 0.4, mat("#10121a")), -1.2, 5.0, 2.5)), 0.6, 0, -11);
    const beam = pk.add(noInk(cyl(2.4, 0.5, 30, new THREE.MeshBasicMaterial({ color: "#9fd0ff", transparent: true, opacity: 0.1, depthWrite: false, fog: false }), 16, )), -0.6, 21, -9.4); beam.rotation.x = 0.12;
    pk.reset = (T) => { beam.visible = false; beam.rotation.z = 0.25 * Math.sin(T * 0.4); void obs; };
    // ---- the camera
    const cm = R.set("camera", makeEnv({ sky: "indoor" })); room(cm, { w: 14, d: 13, h: 7, wall: "#d8dce4", windows: 0, floorColor: "#a8acb4" });
    const body = cm.add(grp(cyl(1.55, 1.55, 3.0, mat("#2a2c34", { metal: 0.5, rough: 0.4 }), 28), at(cyl(1.7, 1.7, 0.3, mat("#8a8e98", { metal: 0.7 }), 28), 0, 1.6, 0), at(noInk(cyl(1.4, 1.4, 0.1, new THREE.MeshPhysicalMaterial({ color: "#7ac8e8", metalness: 0.2, roughness: 0.05, transparent: true, opacity: 0.75 }), 28)), 0, 1.78, 0)), 0.9, 2.0, -5.4); body.rotation.x = Math.PI / 2; body.rotation.z = 0.5;
    const car = cm.add(truck("#d8302a", "car"), -1.3, 0, -3.2, 0.5, 0.9); const mirror = cm.add(grp(cyl(3.6, 3.6, 0.3, mat("#8a8e98", { metal: 0.6 }), 40), at(noInk(cyl(3.4, 3.4, 0.06, mat("#8aa8c8", { metal: 0.6, rough: 0.35 }), 40)), 0, 0.17, 0)), 0.6, 3.9, -6.5); mirror.rotation.x = Math.PI / 2 - 0.15;
    cm.reset = () => { body.visible = car.visible = true; mirror.visible = false; };
    // ---- the sky
    const sk = R.set("sky", spaceEnv()); const O = V(0.1, 6.7, -9), W = 4.6, H = 6.2, NX = 6, NY = 8;
    const tiles = Array.from({ length: NX * NY }, (_, i) => { const x = i % NX, y = Math.floor(i / NX), t = canvasTex(64, 64, (g) => { g.fillStyle = "#070a16"; g.fillRect(0, 0, 64, 64); for (let k = 0; k < 16; k++) { g.fillStyle = ["#ffffff", "#ffe9a8", "#bfd8ff"][k % 3]; g.beginPath(); g.arc(hash(i, k) * 64, hash(i, k + 20) * 64, 0.6 + 1.6 * hash(i, k + 40) ** 2, 0, 7); g.fill(); } }); const m = new THREE.MeshBasicMaterial({ map: t, fog: false, color: "#5a6078" }); return { p: sk.add(noInk(plane(W / NX - 0.04, H / NY - 0.04, m)), O.x - W / 2 + (x + 0.5) * W / NX, O.y + H / 2 - (y + 0.5) * H / NY, O.z), m, x, y }; });
    const foot = sk.add(noInk(grp(...[[0, 0.39, 0.82, 0.05], [0, -0.39, 0.82, 0.05], [-0.39, 0, 0.05, 0.78], [0.39, 0, 0.05, 0.78]].map(([x, y, w, h]) => at(box(w, h, 0.02, glowMat("#ffe14d", 2.4)), x, y, 0)))), 0, 0, O.z + 0.05);
    const order = (n: number) => { const y = Math.floor(n / NX) % NY, x = n % NX; return y * NX + (y % 2 ? NX - 1 - x : x); };
    const moons = Array.from({ length: 40 }, (_, i) => sk.add(globe(0.19, paintMoon), O.x - 1.4 + (i % 8) * 0.4, O.y + 0.8 - Math.floor(i / 8) * 0.4, O.z + 0.3)); const ring40 = sk.add(noInk(torus(1.85, 0.04, glowMat("#ffe14d", 2.2), 60)), O.x, O.y, O.z + 0.3);
    const tvs = sk.add(scatterMesh(new THREE.PlaneGeometry(0.2, 0.115), new THREE.MeshBasicMaterial({ color: "#3a7ad8", fog: false }), 384, (i) => [O.x - 2.2 + (i % 16) * 0.2933, O.y + 2.9 - Math.floor(i / 16) * 0.245, O.z + 0.4, 0, 1]));
    const flashes = Array.from({ length: 12 }, (_, i) => ({ g: sk.add(glowBall(["#fff6d8", "#ff9a7a", "#9fe0ff"][i % 3], 0.05, 0, 4, 1), O.x - 2 + 4 * hash(i, 4), O.y - 2.8 + 5.6 * hash(i, 5), O.z + 0.2), r: new Rings(sk.group, 1, "#ffe14d", 1.6, 0.02, true), i }));
    flashes.forEach((f) => f.r.g.position.copy(f.g.position)); const rocks = Array.from({ length: 9 }, (_, i) => sk.add(noInk(box(0.34, 0.03, 0.02, glowMat("#ffb060", 2))), 0, 0, O.z + 0.2));
    const gal = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(Array.from({ length: 6000 }, (_, i) => [(hash(i, 6) - 0.5) * 9, 2 + hash(i, 7) * 10, -10 - 12 * hash(i, 8)]).flat(), 3)), new THREE.PointsMaterial({ color: "#ffe9c8", size: 0.09, transparent: true, opacity: 0, fog: false, depthWrite: false })); sk.group.add(noInk(gal));
    const spin = sk.add(grp(noInk(new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(Array.from({ length: 1400 }, (_, i) => { const r = 0.15 + 2.3 * Math.sqrt(hash(i, 9)), a = r * 1.6 + (i % 2) * Math.PI + (hash(i, 10) - 0.5) * 0.8; return [r * Math.cos(a), (hash(i, 11) - 0.5) * 0.1, r * Math.sin(a)]; }).flat(), 3)), new THREE.PointsMaterial({ color: "#dfe8ff", size: 0.06, transparent: true, fog: false, depthWrite: false }))), glowBall("#ffe9c0", 0.2, 0, 8, 2.4)), O.x + 0.2, O.y + 0.6, O.z); spin.rotation.x = 1.0; const halo = sk.add(noInk(sph(2.9, new THREE.MeshBasicMaterial({ color: "#7a5ad8", transparent: true, opacity: 0.16, depthWrite: false, fog: false }), 28)), O.x + 0.2, O.y + 0.6, O.z);
    sk.reset = () => { tiles.forEach((t) => { t.p.visible = false; t.m.color.set("#5a6078"); }); [foot, ring40, tvs, spin, halo, ...moons, ...rocks].forEach((o) => (o.visible = false)); flashes.forEach((f) => { f.g.visible = false; f.r.set(-1); }); (gal.material as THREE.PointsMaterial).opacity = 0; };
    const grid = (n: number) => { tiles.forEach((t) => (t.p.visible = true)); for (let k = 0; k < Math.min(n, NX * NY); k++) tiles[order(k)].m.color.set("#ffffff"); const cur = tiles[order(Math.floor(n) % (NX * NY))]; foot.visible = true; foot.position.set(cur.p.position.x, cur.p.position.y, O.z + 0.05); };
    // ---- Vera Rubin's office
    const of = R.set("office", makeEnv({ sky: "indoor" })); room(of, { w: 12, d: 12, h: 5.6, wall: "#c8c0b0", windows: 2, floorColor: "#8a6a48" }); of.add(table(2.4, 1.1, 0.95, "#6a4630"), 1.6, 0, -3.6);

    R.label("hook", "3,200 MEGAPIXELS", undefined, { style: "big" });
    R.label("where", "CERRO PACHÓN, CHILE", "2,700 m up");
    R.label("camera", "THE LARGEST CAMERA EVER BUILT");
    R.label("mirror", "AN 8.4 m MIRROR");
    R.label("moons", "40 FULL MOONS", "in every picture", { style: "big" });
    R.label("screens", "ALMOST 400 4K SCREENS");
    R.label("scan", "THE WHOLE SKY, EVERY FEW NIGHTS");
    R.label("movie", "FOR 10 YEARS", undefined, { style: "big" });
    R.label("alerts", "10 MILLION ALERTS A NIGHT");
    R.label("first", "2,000+ NEW ASTEROIDS", "first images, June 2025");
    R.label("start", "THE SURVEY BEGAN", "30 June 2026");
    R.label("totals", "20 BILLION GALAXIES", undefined, { style: "big" });
    R.label("vera", "VERA RUBIN", "dark matter");

    const PEAK = view.low(4.6, 11, -11, 50), SKY = view.low(6.7, 5.0, -9, 50), H0 = { sx: -0.72, sd: 4.2, look: 0.5 };
    R.shot("hook", "peak", { cam: PEAK, hero: { sx: -0.64, sd: 6.2, look: 0.5, arm: 0.8, expr: "wow" }, act: () => { beam.visible = true; } });
    R.shot("where", "peak", { cam: cam.crane(3, 6, 2, 9, [0.6, 3, -11], 50), hero: null });
    R.shot("camera", "camera", { cam: view.two(1, 2.0, 9.5, -4.6), hero: { sx: -0.7, sd: 5.6, look: 0.6, expr: "shock", arm: 0.6 } });
    R.shot("mirror", "camera", { cam: view.low(3.6, 9.5, -6.5, 48), hero: { sx: -0.66, sd: 6, look: 0.5, expr: "wow" }, act: () => { body.visible = car.visible = false; mirror.visible = true; } });
    R.shot("moons", "sky", { cam: SKY, hero: { ...H0, expr: "idea", arm: 0.7 }, act: (c) => { ring40.visible = true; moons.forEach((m, i) => { m.visible = c.t > 0.4 + i * 0.05; }); } });
    R.shot("screens", "sky", { cam: SKY, hero: { ...H0, expr: "shock" }, act: (c) => { tvs.visible = true; (tvs.material as THREE.MeshBasicMaterial).color.setHSL(0.6, 0.6, 0.42 + 0.08 * Math.sin(c.T * 3)); } });
    R.shot("scan", "sky", { cam: SKY, hero: { ...H0, expr: "focus", arm: 0.6 }, act: (c) => grid(c.t * 5.2) });
    R.shot("movie", "sky", { cam: SKY, hero: { ...H0, expr: "smile" }, act: (c) => { grid((c.t * 22) % (NX * NY) + NX * NY); tiles.forEach((t, i) => t.m.color.setScalar(0.75 + 0.25 * Math.sin(c.T * 6 + i))); } });
    R.shot("alerts", "sky", { cam: SKY, hero: { ...H0, expr: "panic" }, act: (c) => { tiles.forEach((t) => { t.p.visible = true; t.m.color.set("#8088a0"); }); flashes.forEach((f) => { const ph = (c.t * 0.9 + f.i * 0.37) % 1.4; f.g.visible = ph < 0.7; f.g.halo.scale.setScalar(1 + 3 * Math.sin(Math.PI * Math.min(1, ph / 0.7))); f.r.set(ph, 0.5, 0.7, 1, 0.9); }); } });
    R.shot("first", "sky", { cam: SKY, hero: { ...H0, expr: "wow" }, act: (c) => { tiles.forEach((t) => { t.p.visible = true; t.m.color.set("#8088a0"); }); rocks.forEach((r, i) => { r.visible = c.t > 0.6 + i * 0.3; const u = ((c.t * 0.12 + hash(i, 12)) % 1); r.position.set(O.x - 2.1 + 4.2 * ((hash(i, 13) + u * 0.4) % 1), O.y - 2.6 + 5.2 * hash(i, 14) + 0.3 * u, O.z + 0.2); r.rotation.z = 0.4 + hash(i, 15); }); } });
    R.shot("start", "peak", { cam: PEAK, hero: { sx: -0.64, sd: 6.2, look: 0.5, expr: "grin" }, act: () => { beam.visible = true; } });
    R.shot("totals", "sky", { cam: view.low(7, 9, -14, 50), hero: { sx: -0.66, sd: 6, look: 0.5, expr: "wow", arm: 0.6 }, act: (c) => { (gal.material as THREE.PointsMaterial).opacity = smooth(c.t / 2); } });
    R.shot("vera", "sky", { cam: SKY, hero: null, cast: (c) => [{ who: "vera", sx: -0.7, sd: 5.2, look: 0.5, expr: c.u > 0.5 ? "idea" : "focus", arm: 0.7 }], act: (c) => { spin.visible = true; spin.rotation.y = c.T * 0.5; halo.visible = c.t > 4.5; } });
    R.shot("end", "peak", { cam: view.talk(1.6, -1), hero: (c) => ({ sx: 0, sd: 3.8, look: 0, expr: c.u > 0.6 ? "smile" : "proud", arm: 0.4 }), act: () => { beam.visible = true; } });
    void pulse; void lerp; void view; void of;
  },
};
