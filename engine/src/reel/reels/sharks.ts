// Sharks (about 450 million years) are older than trees (about 385 million years).
import * as THREE from "three";
import { ReelDef, makeEnv, cam, view, V, mat, glowMat, box, block, cyl, sph, cone, torus, at, grp, noInk, pulse, hash, smooth, lerp, glowBall, Rings, spaceEnv, canvasTex, plane, rock, tree, underwater, fish } from "../kit";

const pic = (w: number, h: number, size: number, draw: (g: CanvasRenderingContext2D) => void) => noInk(plane(size, size * h / w, new THREE.MeshBasicMaterial({ map: canvasTex(w, h, (g) => { g.clearRect(0, 0, w, h); g.lineJoin = "round"; draw(g); }), transparent: true, fog: false, depthWrite: false })));
const sharkPic = (c: string, s = 1.5) => pic(256, 128, s, (g) => { g.fillStyle = c; g.beginPath(); g.ellipse(120, 70, 100, 26, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(110, 48); g.lineTo(140, 8); g.lineTo(150, 50); g.fill(); g.beginPath(); g.moveTo(20, 70); g.lineTo(2, 30); g.lineTo(40, 66); g.lineTo(6, 110); g.fill(); g.fillStyle = "#0a0a0a"; g.beginPath(); g.arc(196, 62, 4, 0, 7); g.fill(); });

export const sharks: ReelDef = {
  id: "sharks", title: "Sharks are older than trees", outfit: "pirate",
  build(R) {
    R.actor("newton", { outfit: "noir", glasses: false });
    // ---- the sea
    const sea = R.set("sea", underwater({ far: 36 }));
    for (let i = 0; i < 9; i++) sea.add(rock(1 + 1.6 * hash(i, 1), "#4a7a80", i), -7 + 14 * hash(i, 2), 0, -8 - 10 * hash(i, 3)); for (let i = 0; i < 12; i++) { const w = cone(0.12, 1.4 + hash(i, 4), mat("#3a9a6a", { rough: 0.8 }), 5); sea.add(w, -6 + 12 * hash(i, 5), 0.7, -5 - 9 * hash(i, 6)); sea.tick((T) => { w.rotation.z = 0.2 * Math.sin(T * 1.2 + i); }); }
    const sk = sea.add(fish(3.6, "#6a7c8a", true), 0, 0, 0), tiny = sea.add(fish(0.45, "#8a98a4", true), 0, 0, 0), whale = sea.add(fish(9, "#4a6a88", true), 0, 0, 0); const prey = sea.add(fish(0.5, "#f0a040"), 2.2, 1.0, -5.4), zap = new Rings(sea.group, 3, "#ffe14d", 1.6, 0.025, true); zap.g.position.set(2.2, 1.0, -5.4);
    const jaw = sea.add(new THREE.Group(), 0.3, 4.6, -5.5); const gum = mat("#c86a6a", { rough: 0.6 }); for (const s of [1, -1]) { const arc = torus(1.5, 0.22, gum, 30); arc.scale.set(1, 0.55, 1); arc.position.y = s * 0.15; jaw.add(arc); }
    const teeth = Array.from({ length: 22 }, (_, i) => { const up = i < 11, a = ((i % 11) / 10 - 0.5) * 2.6, t = cone(0.13, 0.42, mat("#f8f8f0", { rough: 0.3 }), 4); const home = V(Math.sin(a) * 1.45, (up ? 1 : -1) * (0.15 + 0.5 * Math.cos(a)) + (up ? -0.28 : 0.28), 0.1); if (up) t.rotation.z = Math.PI; t.position.copy(home); jaw.add(t); return { t, home, i }; });
    const swim = (f: ReturnType<typeof fish>, T: number, x: number, y: number, z: number, dir = 1, wag = 5) => { f.visible = true; f.position.set(x, y, z); f.rotation.y = dir > 0 ? 0 : Math.PI; f.tail.rotation.y = 0.45 * Math.sin(T * wag); };
    sea.reset = () => { [sk, tiny, whale, prey, jaw].forEach((o) => (o.visible = false)); zap.set(-1); };
    // ---- a world with no forests
    const old = R.set("old", makeEnv({ sky: "day", ground: "water", clouds: 4, hills: true }));
    old.add(at(block(60, 1.2, 30, mat("#9a8468", { rough: 1 })), 0, -0.5, -30)); for (let i = 0; i < 12; i++) old.add(rock(1 + 1.5 * hash(i, 7), "#8a7a68", i), -9 + 18 * hash(i, 8), 0.7, -17 - 8 * hash(i, 9));
    const fin = old.add(cone(0.5, 1.1, mat("#5a6a78"), 4), 0, 0.5, -7); fin.scale.z = 0.25; const grove = Array.from({ length: 6 }, (_, i) => old.add(tree(3 + 2 * hash(i, 10), "palm", "#4a8a4a", i), -6 + i * 2.5, 0.7, -17 - 2 * hash(i, 11)));
    old.reset = () => { grove.forEach((t) => (t.visible = false)); };
    // ---- deep time
    const tl = R.set("time", spaceEnv()); const Y = (mya: number) => 3.4 + (mya / 450) * 6.8, X0 = 0;
    tl.add(noInk(box(0.08, 7.3, 0.02, glowMat("#ffffff", 1.2))), X0, 6.8, -9);
    const row = (mya: number, col: string, icon: THREE.Object3D, text: string) => { const y = Y(mya), g = grp(at(noInk(sph(0.13, glowMat(col, 2.2), 12)), X0, y, -9), at(icon, X0 + 1.05, y, -9), at(pic(384, 96, 1.9, (c) => { c.font = "900 54px sans-serif"; c.fillStyle = col; c.textAlign = "right"; c.fillText(text, 376, 66); }), X0 - 1.15, y, -9)); tl.group.add(g); return g; };
    const rows = [row(450, "#7ad8ff", sharkPic("#7ad8ff", 1.8), "450"), row(385, "#8ae07a", pic(128, 128, 1.2, (g) => { g.fillStyle = "#8a5a30"; g.fillRect(56, 60, 16, 64); g.fillStyle = "#8ae07a"; g.beginPath(); g.arc(64, 46, 42, 0, 7); g.fill(); }), "385"),
      row(230, "#ffb060", pic(256, 128, 1.8, (g) => { g.fillStyle = "#ffb060"; g.beginPath(); g.ellipse(120, 80, 70, 28, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(170, 70); g.lineTo(226, 18); g.lineTo(246, 26); g.lineTo(196, 88); g.fill(); g.beginPath(); g.moveTo(60, 80); g.lineTo(4, 60); g.lineTo(60, 96); g.fill(); g.fillRect(90, 98, 12, 28); g.fillRect(140, 98, 12, 28); }), "230"),
      row(66, "#ff6a4a", pic(128, 128, 1.1, (g) => { g.fillStyle = "#ff6a4a"; g.beginPath(); g.arc(44, 84, 26, 0, 7); g.fill(); g.strokeStyle = "#ffb060"; g.lineWidth = 10; g.beginPath(); g.moveTo(66, 62); g.lineTo(120, 10); g.stroke(); }), "66"), row(0, "#ffe14d", pic(128, 128, 0.9, (g) => { g.fillStyle = "#ffe14d"; g.beginPath(); g.arc(64, 30, 20, 0, 7); g.fill(); g.fillRect(48, 54, 32, 44); g.fillRect(48, 98, 12, 28); g.fillRect(68, 98, 12, 28); }), "NOW")];
    const runner = tl.add(sharkPic("#ffffff", 1.1), 0, 0, -8.8);
    tl.reset = () => { rows.forEach((r) => (r.visible = false)); runner.visible = false; };
    // ---- under the Arctic ice
    const ar = R.set("arctic", underwater({ deep: true, far: 26, floor: "#3a5a68" })); for (let i = 0; i < 10; i++) ar.add(block(4 + 3 * hash(i, 12), 1.2 + hash(i, 13), 4 + 3 * hash(i, 14), mat("#dff0f8", { rough: 0.3 })), -9 + 20 * hash(i, 15), 10.5, -4 - 14 * hash(i, 16));
    const gs = ar.add(fish(5.2, "#5a6460", true), 0, 0, 0); const apple = ar.add(grp(sph(0.22, mat("#d8302a"), 12), at(cyl(0.02, 0.02, 0.14, mat("#5a3a20"), 5), 0, 0.26, 0)), 0, 0, 0);
    ar.reset = (T) => { gs.position.set(0.8 + 1.2 * Math.sin(T * 0.12), 5.4 + 0.3 * Math.sin(T * 0.3), -8); gs.rotation.y = 0.25; gs.tail.rotation.y = 0.3 * Math.sin(T * 1.2); apple.visible = false; };

    R.label("when", "450 MILLION YEARS AGO");
    R.label("trees", "THE FIRST TREES", "about 385 million years ago");
    R.label("world", "NO FORESTS. ANYWHERE.");
    R.label("bone", "NO BONES", "all cartilage");
    R.label("teeth", "30,000 TEETH", "in a lifetime", { style: "big" });
    R.label("sense", "AN ELECTRIC SENSE");
    R.label("species", "500+ SPECIES");
    R.label("greenland", "GREENLAND SHARK", "about 400 years old");
    R.label("record", "THE LONGEST LIVED VERTEBRATE");
    R.label("end", "450,000,000 YEARS", undefined, { style: "big" });

    const SEA = view.wide(3.2, 12, 2.4, -7, 48), TIME = view.low(6.7, 8.2, -9, 48);
    R.shot("hook", "sea", { cam: SEA, hero: (c) => ({ sx: -0.66, sd: 5.8, look: 0.5, arm: 0.8, expr: c.t > 3 ? "smug" : "wow" }), act: (c) => swim(sk, c.T, lerp(-7, 6, c.u), 4.6 + 0.3 * Math.sin(c.T), -8) });
    R.shot("when", "time", { cam: TIME, hero: { sx: -0.72, sd: 5.6, look: 0.5, expr: "idea", arm: 0.7 }, act: () => { rows[0].visible = rows[4].visible = true; } });
    R.shot("trees", "time", { cam: TIME, hero: { sx: -0.72, sd: 5.6, look: 0.5, expr: "smile" }, act: (c) => { rows[0].visible = rows[4].visible = true; rows[1].visible = c.t > 0.8; rows[1].scale.setScalar(1 + 0.15 * pulse(c.t, 0.8, 0.1, 0.1, 0.3)); } });
    R.shot("world", "old", { cam: view.wide(2.0, 14, 2.6, -12, 48), hero: null, act: (c) => { fin.position.set(lerp(-5, 5, (c.t * 0.16) % 1), 0.45, -7 + Math.sin(c.T * 0.5)); } });
    R.shot("dino", "time", { cam: TIME, hero: (c) => ({ sx: -0.72, sd: 5.6, look: 0.5, expr: c.t > 4 ? "laugh" : "focus" }), act: (c) => { rows.forEach((r, i) => (r.visible = i < 2 || i === 4 || (i === 2 && c.t > 0.6) || (i === 3 && c.t > 3.4))); runner.visible = true; runner.position.set(X0 + 1.9, lerp(Y(450), Y(0), smooth(c.t / 7)), -8.8); runner.rotation.z = -Math.PI / 2; } });
    R.shot("bone", "sea", { cam: view.on([0.4, 4.4, -7], 7.5, 1.2, 0.2, 44), hero: null, act: (c) => { swim(sk, c.T, 0.4 + 0.5 * Math.sin(c.T * 0.6), 4.4, -7, 1, 4); sk.rotation.z = 0.1 * Math.sin(c.T * 2); sk.rotation.y = 0.3 * Math.sin(c.T * 0.8); } });
    R.shot("teeth", "sea", { cam: view.on([0.3, 4.6, -5.5], 5.6, 0.4, 0, 42), hero: null, act: (c) => { jaw.visible = true; teeth.forEach((o) => { const ph = (c.t * 0.5 + hash(o.i, 17) * 3) % 3, fall = ph > 2.2 ? (ph - 2.2) / 0.8 : 0; o.t.position.set(o.home.x, o.home.y - 3.4 * fall * fall, o.home.z + 0.4 * fall); o.t.scale.setScalar(ph < 0.3 ? ph / 0.3 : 1); }); } });
    R.shot("sense", "sea", { cam: SEA, hero: { sx: -0.66, sd: 5.8, look: 0.5, expr: "whisper" }, act: (c) => { prey.visible = true; prey.tail.rotation.y = 0.5 * Math.sin(c.T * 12); zap.set(c.t, 2.2, 1.4, 0.45, 0.8, true); swim(sk, c.T, lerp(-6, 0.2, smooth(c.t / 5)), lerp(4.6, 1.6, smooth(c.t / 5)), -6.2); sk.rotation.z = -0.3 * smooth(c.t / 5); } });
    R.shot("species", "sea", { cam: SEA, hero: { sx: -0.66, sd: 5.8, look: 0.5, expr: "wow" }, act: (c) => { swim(tiny, c.T, 1.2 + 0.4 * Math.sin(c.T), 2.2, -4.2, 1, 12); swim(whale, c.T, lerp(12, -6, c.u), 6.4, -13, -1, 2); } });
    R.shot("greenland", "arctic", { cam: view.wide(4.6, 12, 2.4, -8, 48), hero: { sx: -0.66, sd: 5.8, look: 0.5, expr: "whisper", arm: 0.5 } });
    R.shot("newton", "arctic", { cam: view.two(1, 3.4, 10, -6, 46), hero: null, cast: (c) => [{ who: "newton", sx: -0.5, sd: 5.4, look: 0.6, expr: c.t > 1.6 ? "shock" : "focus" }], act: (c) => { apple.visible = true; const f = Math.min(1, c.t / 1.6); apple.position.set(-1.2, lerp(7, 3.6, f * f), -1.6); } });
    R.shot("record", "arctic", { cam: cam.orbit([0.8, 5.4, -8], 9, -20, 16, 0.4, 44), hero: null });
    R.shot("end", "sea", { cam: SEA, hero: (c) => ({ sx: -0.66, sd: 5.8, look: 0.5, expr: c.u > 0.6 ? "proud" : "smile", arm: 0.6 }), act: (c) => swim(sk, c.T, lerp(7, -5, c.u), 4.8, -8, -1) });
    void glowBall; void cyl; void view; void box;
  },
};
