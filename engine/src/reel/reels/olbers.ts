// Olbers's paradox: why the night sky is dark, and why that means the universe had a beginning.
import * as THREE from "three";
import { ReelDef, makeEnv, room, cam, view, V, mat, glowMat, box, block, cyl, sph, torus, at, grp, noInk, pulse, hash, smooth, lerp, glowBall, Rings, spaceEnv, canvasTex, plane, tree, table, bird, fx, globe, paintEarth, scatterMesh } from "../kit";

export const olbers: ReelDef = {
  id: "olbers", title: "Why is the night sky dark?", outfit: "jungle",
  build(R) {
    R.actor("kepler", { outfit: "pirate", mustache: "#5a4030" }); R.actor("olb", { outfit: "general", glasses: true }); R.actor("poe", { outfit: "noir", mustache: "#1a1a1a" });
    // ---- a dark hill
    const ni = R.set("night", makeEnv({ sky: "night", ground: "grass", groundColor: "#22382e", stars: true, hills: true }));
    for (let i = 0; i < 6; i++) ni.add(tree(4 + 2 * hash(i, 1), "pine", "#16302a", i), (i % 2 ? 1 : -1) * (6 + 3 * hash(i, 2)), 0, -8 - i * 3.5);
    const scope = ni.add(grp(...[0, 2.1, 4.2].map((a) => { const l = cyl(0.04, 0.04, 1.7, mat("#5a4030"), 6); l.position.set(0.4 * Math.cos(a), 0.8, 0.4 * Math.sin(a)); l.rotation.z = 0.25 * Math.cos(a); l.rotation.x = -0.25 * Math.sin(a); return l; }), at(cyl(0.16, 0.2, 1.6, mat("#c8a050", { metal: 0.7, rough: 0.3 }), 14), 0, 1.95, -0.3)), 1.9, 0, -3.2); (scope.children[3] as THREE.Mesh).rotation.x = -0.9;
    const dusk = ni.add(glowBall("#ffb060", 0.9, 0, 80, 6), 0, 3, -60);
    ni.reset = () => { dusk.visible = false; dusk.light.intensity = 0; };
    // ---- the endless forest
    const fo = R.set("forest", makeEnv({ sky: "golden", ground: "grass", fog: ["#e8d8a8", 4, 46], dust: "#fff0c0" }));
    fo.group.add(scatterMesh(new THREE.CylinderGeometry(0.34, 0.42, 16, 8), mat("#6a4a30", { rough: 1 }), 260, (i) => { const a = hash(i, 3) * 6.283, r = 5 + 44 * Math.sqrt(hash(i, 4)); return [Math.cos(a) * r, 8, -6 + Math.sin(a) * r, 0, 0.8 + 0.7 * hash(i, 5)]; }));
    // ---- every line of sight ends on a star
    const bl = R.set("blaze", spaceEnv());
    const many = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(Array.from({ length: 9000 * 3 }, (_, i) => (i % 3 === 2 ? -14 - 40 * hash(i, 6) : (hash(i, 7) - 0.5) * (i % 3 ? 60 : 44) + (i % 3 ? 8 : 0))), 3)), new THREE.PointsMaterial({ color: "#fff6d8", size: 0.22, transparent: true, opacity: 0, fog: false, depthWrite: false })); many.layers.set(1); bl.group.add(noInk(many));
    const white = bl.add(noInk(plane(140, 100, new THREE.MeshBasicMaterial({ color: "#fff2c8", transparent: true, opacity: 0, fog: false, depthWrite: false }))), 0, 8, -60);
    bl.reset = () => { (many.material as THREE.PointsMaterial).opacity = 0; (white.material as THREE.MeshBasicMaterial).opacity = 0; };
    // ---- a study
    const sd = R.set("study", makeEnv({ sky: "indoorDark" })); room(sd, { w: 12, d: 12, h: 5.6, wall: "#5a4638", windows: 1, floorColor: "#5a3e28" }); sd.add(table(2.4, 1.1, 0.95, "#4a2e1c"), 1.2, 0, -3.6); const candle = sd.add(glowBall("#ffb060", 0.07, 18, 10, 2.4), 1.2, 1.45, -3.6); sd.add(cyl(0.05, 0.05, 0.4, mat("#f0e8d0"), 8), 1.2, 1.15, -3.6);
    const raven = sd.add(bird("vulture", "#16161c"), 2.0, 0.97, -3.5, -0.6, 0.8); sd.reset = (T) => { candle.light.intensity = 16 + 4 * Math.sin(T * 11); raven.visible = false; raven.neck.rotation.z = -0.2 + 0.15 * Math.sin(T * 1.5); };
    // ---- the real universe
    const co = R.set("cosmos", spaceEnv()); const C = V(0, 6.6, -10);
    const gas = fx.smoke(co, 0, 5.2, -10, { spread: 2.2, height: 3, rise: 0.04, count: 200, opacity: 0.3, color: "#5a6a8a" }), gasGlow = co.add(glowBall("#ffb060", 0.01, 0, 16, 9), C.x, C.y, C.z);
    const bang = co.add(glowBall("#fff6e0", 0.1, 0, 60, 6), C.x, C.y, C.z), shell = new Rings(co.group, 4, "#ffe9a8", 1.4, 0.03, true); shell.g.position.copy(C);
    const earth = co.add(globe(0.5, paintEarth), C.x, C.y, C.z), horizon = co.add(noInk(torus(2.9, 0.035, glowMat("#7ad8ff", 1.8), 80)), C.x, C.y, C.z);
    const lit = Array.from({ length: 40 }, (_, i) => { const a = hash(i, 8) * 6.283, r = 0.9 + 4.4 * hash(i, 9); return { s: co.add(noInk(sph(0.06 + 0.04 * hash(i, 10), glowMat("#fff6d8", 2.4), 6)), C.x + r * Math.cos(a) * 0.72, C.y + r * Math.sin(a), C.z - 0.2), r }; });
    const wt = (c0: string) => { const t = canvasTex(512, 96, (g) => { g.clearRect(0, 0, 512, 96); g.strokeStyle = c0; g.lineWidth = 8; g.beginPath(); for (let x = 0; x <= 512; x += 2) g.lineTo(x, 48 + 30 * Math.sin((x / 512) * Math.PI * 2 * 8)); g.stroke(); }); t.wrapS = THREE.RepeatWrapping; return t; };
    const wB = wt("#7ab8ff"), wR = wt("#ff5a3a"); const waveB = co.add(noInk(plane(4.2, 0.8, new THREE.MeshBasicMaterial({ map: wB, transparent: true, fog: false }))), 0.1, 8.4, -9), waveR = co.add(noInk(plane(4.2, 0.8, new THREE.MeshBasicMaterial({ map: wR, transparent: true, fog: false }))), 0.1, 5.2, -9);
    const cmbT = canvasTex(512, 256, (g) => { g.clearRect(0, 0, 512, 256); g.save(); g.beginPath(); g.ellipse(256, 128, 250, 124, 0, 0, 7); g.clip(); g.fillStyle = "#2a4aa8"; g.fillRect(0, 0, 512, 256); for (let i = 0; i < 900; i++) { g.fillStyle = ["#e86a2a", "#f0c040", "#3a8ad8", "#1a2a8a", "#58b8d8"][Math.floor(hash(i, 11) * 5)]; g.globalAlpha = 0.55; g.beginPath(); g.arc(hash(i, 12) * 512, hash(i, 13) * 256, 3 + 9 * hash(i, 14), 0, 7); g.fill(); } g.restore(); });
    const cmb = co.add(noInk(plane(5.2, 2.6, new THREE.MeshBasicMaterial({ map: cmbT, transparent: true, fog: false }))), 0.1, 6.8, -9.5);
    co.reset = () => { [gas.mesh, gasGlow, bang, earth, horizon, waveB, waveR, cmb].forEach((o) => (o.visible = false)); gasGlow.light.intensity = bang.light.intensity = 0; shell.set(-1); lit.forEach((o) => (o.s.visible = false)); wR.repeat.x = 1; };

    R.label("forest", "AN ENDLESS FOREST");
    R.label("blaze", "A SKY OF SOLID LIGHT", undefined, { style: "big" });
    R.label("kepler", "KEPLER, 1610 · OLBERS, 1823");
    R.label("dust", "THE GAS WOULD GLOW TOO");
    R.label("poe", "EDGAR ALLAN POE");
    R.label("poe2", "“EUREKA”", "1848");
    R.label("age", "ABOUT 14 BILLION YEARS");
    R.label("horizon", "A HORIZON IN TIME");
    R.label("expand", "STRETCHED LIGHT");
    R.label("cmb", "MICROWAVES", "invisible to our eyes");

    const SKY = cam.push([0.6, 1.7, 8.5], [0.2, 1.9, 7.4], [0, 6.5, -14], undefined, 50), COS = view.low(6.6, 10.5, -10, 46);
    R.shot("hook", "night", { cam: SKY, hero: (c) => ({ sx: -0.6, sd: 5.2, look: 0.4, arm: 0.7, expr: c.t > 4 ? "idea" : "confused", facing: c.t < 2 ? "back" : "front" }) });
    R.shot("obvious", "night", { cam: view.wide(3, 14, 2.4, -10, 50), hero: { sx: -0.62, sd: 6, look: 0.4, expr: "skeptic", arm: 0.5 }, act: (c) => { dusk.visible = true; dusk.position.y = lerp(5, -2, smooth(c.t / 3)); dusk.light.intensity = 30 * (1 - smooth(c.t / 3)); } });
    R.shot("forest", "forest", { cam: cam.orbit([0, 2.4, -6], 5, -70, 60, 1.9, 52), hero: { at: [0, 0, -6], look: 0.6, expr: "wow", arm: 0.6 } });
    R.shot("blaze", "blaze", { cam: view.low(7, 10, -14, 50), hero: (c) => ({ sx: -0.6, sd: 6, look: 0.4, expr: c.t > 3 ? "panic" : "wow" }), act: (c) => { (many.material as THREE.PointsMaterial).opacity = smooth(c.t / 2); (white.material as THREE.MeshBasicMaterial).opacity = 0.92 * smooth((c.t - 2.2) / 2.2); } });
    R.shot("kepler", "study", { cam: view.two(1, 2.0, 9.4, -4), hero: null, cast: (c) => [{ who: "kepler", sx: -0.58, sd: 5.4, look: 0.6, expr: "confused", arm: 0.5 }, { who: "olb", sx: 0.5, sd: 5.8, look: -0.6, expr: c.u > 0.5 ? "idea" : "focus" }] });
    R.shot("dust", "cosmos", { cam: COS, hero: (c) => ({ sx: -0.64, sd: 6.4, look: 0.5, expr: c.t > 2.4 ? "deadpan" : "idea" }), act: (c) => { gas.mesh.visible = gasGlow.visible = true; const k = smooth((c.t - 2.4) / 3); gasGlow.light.intensity = 220 * k; gasGlow.halo.scale.setScalar(0.2 + 4.2 * k); } });
    R.shot("poe", "study", { cam: view.two(-1, 2.0, 9, -4), hero: null, cast: (c) => [{ who: "poe", sx: 0.1, sd: 5.2, look: -0.3, expr: c.u > 0.5 ? "smug" : "stern" }], act: () => { raven.visible = true; } });
    R.shot("poe2", "night", { cam: SKY, hero: null, cast: (c) => [{ who: "poe", sx: -0.56, sd: 5.2, look: 0.5, expr: "whisper", arm: 0.9 }] });
    R.shot("age", "cosmos", { cam: COS, hero: { sx: -0.64, sd: 6.4, look: 0.5, expr: "wow", arm: 0.7 }, act: (c) => { bang.visible = true; const f = pulse(c.t, 1.6, 0.15, 0.5, 2.4); bang.light.intensity = 300 * f; bang.halo.scale.setScalar(0.2 + 7 * f); shell.set(c.t - 1.6, 8, 2.6, 0.6, 0.8, true); } });
    R.shot("horizon", "cosmos", { cam: COS, hero: { sx: -0.64, sd: 6.4, look: 0.5, expr: "focus", arm: 0.6 }, act: (c) => { earth.visible = horizon.visible = true; earth.rotation.y = c.T * 0.4; const R0 = 0.4 + 2.5 * smooth(c.t / 4); horizon.scale.setScalar(R0 / 2.9); lit.forEach((o) => { o.s.visible = true; o.s.scale.setScalar(o.r < R0 ? 1 : 0.22); }); } });
    R.shot("expand", "cosmos", { cam: COS, hero: { sx: -0.64, sd: 6.4, look: 0.5, expr: "idea" }, act: (c) => { waveB.visible = waveR.visible = true; wB.offset.x = -c.T * 0.4; const k = smooth(c.t / 3.5); wR.repeat.x = 1 - 0.72 * k; wR.offset.x = -c.T * 0.4 * (1 - 0.72 * k); } });
    R.shot("cmb", "cosmos", { cam: COS, hero: { sx: -0.64, sd: 6.4, look: 0.5, expr: "whisper" }, act: (c) => { cmb.visible = true; cmb.scale.setScalar(0.4 + 0.6 * smooth(c.t / 1.6)); } });
    R.shot("end", "night", { cam: view.talk(1.6, 1), hero: (c) => ({ sx: 0, sd: 3.9, look: 0, expr: c.u > 0.6 ? "smile" : "whisper", arm: 0.4 }) });
    void box; void block; void view;
  },
};
