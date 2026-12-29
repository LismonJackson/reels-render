// 15 August 1977, Big Ear, Ohio: the Wow! signal.
import * as THREE from "three";
import { ReelDef, makeEnv, room, cam, view, V, mat, glowMat, box, block, cyl, sph, cone, torus, post3, at, grp, noInk, pulse, hash, smooth, lerp, glowBall, table, Rings, Laser, spaceEnv, canvasTex, plane, dish, fx, tree } from "../kit";

const CODE = ["6", "E", "Q", "U", "J", "5"], LEVEL = [6, 14, 26, 30, 19, 5];
export const wow: ReelDef = {
  id: "wow", title: "The 72 second signal nobody can explain", outfit: "jungle",
  build(R) {
    R.actor("ehman", { outfit: "rival", glasses: true });
    // ---- Big Ear at night: a flat aluminium field, a tilting flat reflector and a fixed curved one
    const ear = R.set("ear", makeEnv({ sky: "night", ground: "grass", groundColor: "#2a4a3a", stars: true, hills: true }));
    const metal = mat("#9aa6b4", { metal: 0.6, rough: 0.4, double: true });
    ear.add(noInk(at(box(13, 0.06, 20, mat("#7a8694", { metal: 0.5, rough: 0.5 })), 0, 0.03, -14)));
    const curve = new THREE.Group(); for (let i = -6; i <= 6; i++) { const a = i * 0.075; curve.add(at(box(1.02, 6.5, 0.12, metal), Math.sin(a) * 13.5, 3.25, -Math.cos(a) * 13.5 + 13.5)); (curve.children[curve.children.length - 1] as THREE.Mesh).rotation.y = -a; } ear.add(curve, 0, 0, -25);
    const flat = ear.add(grp(at(box(12.5, 5.4, 0.12, metal), 0, 2.7, 0)), 0, 0, -4.2); flat.rotation.x = 0.5; flat.visible = false;
    ear.add(grp(block(1.1, 0.9, 1.4, mat("#d8d8d0")), at(cone(0.45, 1.0, metal, 4), 0, 0.6, -1.1)), 0, 0, -12); (ear.group.children[ear.group.children.length - 1].children[1] as THREE.Mesh).rotation.x = -Math.PI / 2;
    for (let i = 0; i < 6; i++) ear.add(tree(4 + 2 * hash(i, 1), "pine", "#1f3a30", i), (i % 2 ? 1 : -1) * (9 + 2 * hash(i, 2)), 0, -6 - i * 4);
    const src = ear.add(glowBall("#ffe9a8", 0.22, 0, 60, 5), 3, 15, -34); const beam = new Laser(ear.group, "#ffe9a8", 0.09, 3);
    const dishes = [0, 1, 2].map((i) => { const d = ear.add(dish(1.7), -3.2 + i * 3.2, 0, -8 - (i % 2) * 2.5); d.visible = false; return d; });
    ear.reset = () => { beam.set(V(0, 0, 0), V(0, 0, 0), 0); src.visible = false; src.light.intensity = 0; dishes.forEach((d) => (d.visible = false)); curve.visible = true; flat.visible = false; };
    const signal = (k: number, x = 3) => { src.visible = k > 0.01; src.position.x = x; src.halo.scale.setScalar(1 + 5 * k); beam.set(V(x, 15, -34), V(0, 3.4, -24.6), k > 0.01 ? 1 : 0); beam.r = 0.03 + 0.1 * k; };
    // ---- the printout
    const off = R.set("office", makeEnv({ sky: "indoor" })); room(off, { w: 12, d: 12, h: 5.5, wall: "#b8b09a", windows: 1, floorColor: "#8a6a48" });
    const paper = canvasTex(512, 720, (g) => { g.fillStyle = "#d9d3bd"; g.fillRect(0, 0, 512, 720); for (let y = 0; y < 720; y += 48) { g.fillStyle = "rgba(90,160,120,0.22)"; g.fillRect(0, y, 512, 24); } g.font = "bold 26px monospace"; g.textAlign = "center";
      for (let r = 0; r < 24; r++) for (let c = 0; c < 14; c++) { const k = hash(r, c * 7); let ch = k < 0.5 ? "" : k < 0.8 ? "1" : k < 0.95 ? "2" : "3"; const hot = c === 6 && r >= 8 && r < 14; if (hot) ch = CODE[r - 8]; g.font = hot ? "900 30px monospace" : "bold 26px monospace"; g.fillStyle = hot ? "#000000" : "#3a3a38"; g.fillText(ch, 40 + c * 33, 40 + r * 29); } });
    const sheet = off.add(grp(at(box(3.5, 4.9, 0.06, mat("#6a4a30")), 0, 0, -0.05), noInk(plane(3.3, 4.64, new THREE.MeshBasicMaterial({ map: paper, color: "#c9c9c9" })))), 0, 2.9, -5.6);
    const cx = -1.65 + (40 + 6 * 33) / 512 * 3.3, cy = 2.32 - (40 + 10.3 * 29) / 720 * 4.64;
    const ring = noInk(torus(0.62, 0.035, glowMat("#e0261c", 1.6), 48)); ring.scale.set(0.42, 1, 1); ring.position.set(cx, cy, 0.03); sheet.add(ring);
    const wtex = canvasTex(256, 128, (g) => { g.clearRect(0, 0, 256, 128); g.font = "italic bold 84px Georgia, serif"; g.fillStyle = "#e0261c"; g.textAlign = "center"; g.fillText("Wow!", 128, 92); });
    const wowT = noInk(plane(1.3, 0.65, new THREE.MeshBasicMaterial({ map: wtex, transparent: true }))); wowT.position.set(cx - 0.95, cy + 0.15, 0.03); wowT.rotation.z = 0.12; sheet.add(wowT);
    off.add(table(2.4, 1.1, 0.95, "#6a4630"), 2.4, 0, -2.4); off.add(grp(block(1.5, 0.05, 1.0, mat("#f4f1e4"))), 2.4, 0.96, -2.4);
    off.reset = () => { ring.visible = false; wowT.visible = false; };
    // ---- out there
    const sp = R.set("space", spaceEnv());
    const bars = LEVEL.map((v, i) => { const b = sp.add(box(0.5, 1, 0.5, glowMat(i === 3 ? "#ffd24a" : "#58c8ff", 1.3)), -1.75 + i * 0.7, 4, -8); const t = canvasTex(64, 64, (g) => { g.clearRect(0, 0, 64, 64); g.font = "900 52px sans-serif"; g.fillStyle = "#ffffff"; g.textAlign = "center"; g.fillText(CODE[i], 32, 50); }); const l = noInk(plane(0.55, 0.55, new THREE.MeshBasicMaterial({ map: t, transparent: true, fog: false }))); sp.add(l, -1.75 + i * 0.7, 3.5, -8); return { b, l, v }; });
    const atom = sp.add(grp(noInk(sph(0.5, glowMat("#ff6a4a", 1.6), 20)), noInk(torus(2.0, 0.02, glowMat("#7ac8ff", 1.2), 64))), 0, 6.4, -9); const el = noInk(sph(0.17, glowMat("#7ac8ff", 2.4), 12)); atom.add(el); const hwave = new Rings(sp.group, 4, "#ffe9a8", 1.4, 0.03, true); hwave.g.position.set(0, 6.4, -9);
    const comet = sp.add(grp(noInk(sph(0.3, glowMat("#dff6ff", 2.2), 14)), at(noInk(cone(0.3, 3.4, glowMat("#9fdcff", 0.9), 12)), 1.9, 0, 0)), 0, 6, -10); (comet.children[1] as THREE.Mesh).rotation.z = Math.PI / 2; const target = sp.add(noInk(torus(0.7, 0.03, glowMat("#ffd24a", 2), 40)), 1.6, 7.6, -10);
    const star = sp.add(glowBall("#ffd9a0", 0.35, 0, 40, 4), -2.2, 8.4, -13); const gas = fx.smoke(sp, 1.2, 5.6, -11, { spread: 1.6, height: 2.4, rise: 0.05, count: 160, opacity: 0.25, color: "#6a8ab8" }); const gasGlow = sp.add(glowBall("#bfe0ff", 0.01, 0, 14, 9), 1.2, 6.6, -11);
    sp.reset = () => { bars.forEach((o) => { o.b.visible = false; o.l.visible = false; }); atom.visible = false; hwave.set(-1); comet.visible = false; target.visible = false; star.visible = false; star.light.intensity = 0; gas.mesh.visible = false; gasGlow.visible = false; gasGlow.light.intensity = 0; };

    R.label("hook", "15 AUGUST 1977", "Delaware, Ohio");
    R.label("ear", "BIG EAR");
    R.label("code", "6EQUJ5", undefined, { style: "big" });
    R.label("scale", "30× THE BACKGROUND");
    R.label("freq", "1420 MHz", "the hydrogen line", { style: "big" });
    R.label("seventy", "72 SECONDS", undefined, { style: "big" });
    R.label("again", "NEVER REPEATED");
    R.label("comet", "A COMET?", "2017");
    R.label("cloud", "A HYDROGEN CLOUD?", "unproven");

    const WIDE = cam.push([1.2, 1.9, 9.5], [0.4, 2.3, 8], [0.6, 6, -24], undefined, 50);
    R.shot("hook", "ear", { cam: WIDE, hero: (c) => ({ sx: -0.62, sd: 5.6, look: 0.6, arm: 0.9, expr: c.t > 4.5 ? "confused" : "wow" }), act: (c) => signal(pulse(c.t, 1.0, 0.5, 2.6, 0.5) * (0.7 + 0.3 * Math.sin(c.T * 22))) });
    R.shot("ear", "ear", { cam: cam.orbit([0, 3, -16], 26, -30, 20, 9, 46), hero: null, act: (c) => { flat.visible = true; flat.position.z = -5.5; flat.rotation.x = 0.55 + 0.06 * Math.sin(c.T * 0.6); } });
    R.shot("print", "office", { cam: cam.push([0.2, 2.9, 0.6], [-0.1, 3.3, -1.2], [0, 2.9, -5.6], undefined, 40), hero: null, focus: [0, 2.9, -5.6], cInf: 6 });
    R.shot("ehman", "office", { cam: view.two(1, 2.2, 9, -5), hero: null, cast: (c) => [{ who: "ehman", sx: -0.5, sd: 5.2, look: 0.6, expr: c.u > 0.6 ? "confused" : "focus", arm: 0.5 }] });
    R.shot("code", "office", { cam: cam.push([cx + 0.2, 2.9 + cy, -2.2], [cx, 2.9 + cy, -3.4], [cx, 2.9 + cy, -5.6], undefined, 36), hero: null, focus: [cx, 2.9 + cy, -5.6], cInf: 6 });
    R.shot("scale", "space", { cam: view.low(5, 9.5, -8, 46), hero: { sx: -0.64, sd: 6.2, look: 0.5, arm: 0.8, expr: "idea" }, act: (c) => bars.forEach((o, i) => { const k = smooth((c.t - 2.2 - i * 0.28) / 0.5); o.b.visible = o.l.visible = true; const h = 0.05 + (o.v / 30) * 4.2 * k; o.b.scale.y = h; o.b.position.y = 4 + h / 2; }) });
    R.shot("wow", "office", { cam: cam.push([cx - 0.5, 2.9 + cy, -2.6], [cx - 0.5, 2.9 + cy, -3.0], [cx - 0.4, 2.9 + cy, -5.6], undefined, 38), hero: null, cast: (c) => [{ who: "ehman", sx: 0.74, sd: 2.6, look: -0.8, expr: c.t > 2.6 ? "wow" : "focus" }], act: (c) => { ring.visible = c.t > 0.8; wowT.visible = c.t > 2.9; wowT.scale.setScalar(1 + 0.4 * pulse(c.t, 2.9, 0.08, 0.1, 0.3)); }, focus: [cx, 2.9 + cy, -5.6], cInf: 6 });
    R.shot("freq", "space", { cam: view.low(6.2, 10, -9, 46), hero: { sx: -0.64, sd: 6.4, look: 0.5, arm: 0.7, expr: "whisper" }, act: (c) => { atom.visible = true; el.position.set(2 * Math.cos(c.T * 2.4), 2 * Math.sin(c.T * 2.4), 0); hwave.set(c.t, 5, 2.4, 0.6, 0.6, true); } });
    R.shot("seventy", "ear", { cam: WIDE, hero: { sx: -0.62, sd: 5.6, look: 0.6, expr: "focus" }, act: (c) => { const u = c.u; signal(Math.sin(Math.PI * u) ** 2, lerp(-7, 7, u)); } });
    R.shot("again", "ear", { cam: view.wide(3.4, 15, 2.4, -9, 48), hero: (c) => ({ sx: -0.66, sd: 6.4, look: 0.4, expr: c.u > 0.6 ? "sad" : "focus" }), act: (c) => { curve.visible = false; dishes.forEach((d, i) => { d.visible = true; d.head.rotation.y = 0.4 * Math.sin(c.T * 0.5 + i * 2); }); } });
    R.shot("comet", "space", { cam: view.low(6.4, 10, -10, 46), hero: (c) => ({ sx: -0.64, sd: 6.4, look: 0.5, expr: c.u > 0.55 ? "skeptic" : "idea" }), act: (c) => { comet.visible = target.visible = true; comet.position.set(lerp(4, -3.4, c.u), lerp(4.6, 5.6, c.u), -10); target.scale.setScalar(1 + 0.08 * Math.sin(c.T * 5)); } });
    R.shot("cloud", "space", { cam: view.low(6.4, 11, -11, 46), hero: { sx: -0.64, sd: 6.6, look: 0.5, expr: "confused", arm: 0.5 }, act: (c) => { star.visible = gas.mesh.visible = gasGlow.visible = true; const k = pulse(c.t, 1.6, 0.3, 0.6, 1.6); star.light.intensity = 30 + 300 * k; star.halo.scale.setScalar(1 + 4 * k); gasGlow.light.intensity = 140 * pulse(c.t, 2.0, 0.4, 0.8, 1.8); gasGlow.halo.scale.setScalar(0.2 + 3 * pulse(c.t, 2.0, 0.4, 0.8, 1.8)); } });
    R.shot("end", "office", { cam: view.two(-1, 2.9, 7.5, -5.6, 40), hero: (c) => ({ sx: 0.56, sd: 4.2, look: -0.5, expr: c.u > 0.75 ? "smug" : "smile", arm: 0.6 }), act: () => { ring.visible = wowT.visible = true; } });
    void cyl; void post3;
  },
};
