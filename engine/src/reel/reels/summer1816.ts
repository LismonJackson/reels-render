// 1816, the year without a summer: Tambora's ash, June snow, Frankenstein and the draisine.
import * as THREE from "three";
import { ReelDef, makeEnv, room, cam, view, avenue, V, mat, glowMat, box, block, cyl, sph, cone, torus, post3, bar, at, grp, noInk, pulse, hash, smooth, lerp, fx, tree, house, fence, glowBall, table, Bolt, spaceEnv, globe, paintEarth, horse, scatterMesh, bird } from "../kit";

export const summer1816: ReelDef = {
  id: "summer1816", title: "The year without a summer", outfit: "keeper",
  build(R) {
    R.actor("byron", { outfit: "pirate", scarf: ["#7a1c2c", "#4a1018", "#e8c050"] });
    R.actor("drais", { outfit: "mason", mustache: "#5a4030" });
    const crowd = R.extras(10);
    // ---- a New England farm in June
    const farm = R.set("farm", makeEnv({ sky: "storm", ground: "snow", groundColor: "#e8eef6", hills: true, clouds: 6 }));
    farm.add(house(6, 3.8, 5, { wall: "#b8402c", roof: "#4a3a34" }), -5, 0, -13); farm.add(fence(V(-14, 0, -7), V(14, 0, -7), 1.1));
    farm.group.add(scatterMesh(new THREE.BoxGeometry(0.06, 1.3, 0.06).translate(0, 0.65, 0), mat("#8a7a4a", { rough: 1 }), 260, (i) => [1 + 11 * hash(i, 1), 0, -9 - 12 * hash(i, 2), hash(i, 3) * 3, 0.7 + 0.5 * hash(i, 4)]));
    for (let i = 0; i < 7; i++) farm.add(tree(5 + 3 * hash(i, 5), i % 2 ? "bare" : "pine", "#3a6a52", i), -18 + i * 6, 0, -25 - 3 * hash(i, 6));
    fx.snow(farm, 1400);
    // ---- Tambora
    const tb = R.set("tambora", makeEnv({ sky: "dusk", ground: "water", waterY: -0.6, clouds: 6, fog: ["#5a4050", 30, 170], shadowBox: 30 }));
    tb.add(block(90, 2, 16, mat("#c8b488")), 0, -2, 6); for (let i = 0; i < 6; i++) tb.add(tree(6 + 2 * hash(i, 7), "palm", "#2f7a4a", i), (i % 2 ? 1 : -1) * (5 + 3 * hash(i, 8)), 0, 2 - i * 0.7);
    const peak = tb.add(cone(14, 13, mat("#4a3c38", { flat: true, rough: 1 }), 20), 0, 5.9, -34);
    const glow = tb.add(glowBall("#ff6a28", 1, 300, 80, 10), 0, 12.6, -34); fx.embers(tb, 0, 12, -34, 3.5, "#ff8a30", 300, 18);
    fx.smoke(tb, 0, 12, -34, { spread: 2.2, height: 30, rise: 1.8, count: 360, opacity: 0.32, color: "#3a3232" });
    tb.reset = (T) => { glow.light.intensity = 300 * (0.7 + 0.3 * Math.sin(T * 9) * Math.sin(T * 5.3)); peak.scale.set(1, 1, 1); };
    // ---- the veil around the planet
    const sp = R.set("space", spaceEnv());
    const E = V(0, 5, -11); const earth = sp.add(globe(4.2, paintEarth), E.x, E.y, E.z);
    const veil = noInk(new THREE.Mesh(new THREE.SphereGeometry(4.5, 40, 28), new THREE.MeshBasicMaterial({ color: "#8a8478", transparent: true, opacity: 0, depthWrite: false, fog: false }))); veil.position.copy(E); sp.group.add(veil);
    const sunG = sp.add(glowBall("#fff0c0", 1.2, 400, 200, 16), -16, 16, -40);
    sp.reset = (T) => { earth.rotation.y = T * 0.15; (veil.material as THREE.MeshBasicMaterial).opacity = 0; sunG.halo.scale.setScalar(1); };
    // ---- a European town in the rain
    const eu = R.set("europe", makeEnv({ sky: "storm", ground: "cobble", fog: ["#7a8690", 22, 140] }));
    avenue(eu, { seed: 9, minH: 5, maxH: 9, lit: 0.2 }); fx.rain(eu, 2400);
    eu.add(grp(block(2.6, 2.6, 0.2, mat("#6a4a30")), at(box(2.2, 0.5, 0.1, mat("#e8d8a8")), 0, 2.9, 0.1), at(sph(0.3, mat("#b8803c"), 12), 0, 2.9, 0.2)), 0, 0, -9);
    // ---- Villa Diodati
    const vi = R.set("villa", makeEnv({ sky: "indoorDark", exposure: 1.25 }));
    const rm = room(vi, { w: 14, d: 13, h: 6, wall: "#6a4a48", windows: 2, winGlow: "#5a6a9a", winK: 0.8, floorColor: "#9a7048", trim: "#3a2420" });
    vi.add(table(3, 1.4, 0.9, "#4a2e22"), 0, 0, -3.2); const fire = vi.add(glowBall("#ff8a30", 0.3, 40, 14, 2.4), -5.6, 0.7, -3); vi.add(block(2.2, 2.6, 1, mat("#4a3a38")), -6.2, 0, -3); fx.embers(vi, -5.6, 0.6, -3, 0.3, "#ffb050", 40, 1.6);
    const candle = vi.add(glowBall("#ffd27a", 0.05, 8, 6, 0.6), 0.3, 1.25, -3.2); vi.add(cyl(0.04, 0.04, 0.3, mat("#f2ecd8"), 8), 0.3, 1.07, -3.2);
    vi.tick((T) => { fire.light.intensity = 40 * (0.8 + 0.2 * Math.sin(T * 11) * Math.sin(T * 6.3)); const k = pulse(T % 5.3, 0.4, 0.04, 0.08, 0.3); rm.winLights.forEach((l) => (l.intensity = 8 + 160 * k)); void candle; });
    // ---- the creature
    const lb = R.set("lab", makeEnv({ sky: "indoorDark", exposure: 1.2 })); room(lb, { w: 14, d: 13, h: 7, wall: "#4a5058", windows: 1, winGlow: "#6a7ab0", winK: 0.8, floorColor: "#7a7a78", floor: "concrete", trim: "#2a2a30", brickWall: true });
    lb.add(block(3.6, 1.0, 1.5, mat("#5a4a3a")), 0, 0, -4);
    const skin = mat("#8aa878", { rough: 0.9 }); const cr = new THREE.Group(); cr.position.set(-1.5, 1.05, -4);
    const torso = grp(at(box(2.0, 0.7, 1.1, mat("#3a3a40")), 1.1, 0.35, 0), at(box(0.7, 0.7, 0.75, skin), 2.45, 0.4, 0), at(box(0.72, 0.18, 0.78, mat("#1a1a1a")), 2.45, 0.78, 0), ...[-1, 1].map((z) => at(cyl(0.05, 0.05, 0.3, mat("#9a9a9a", { metal: 0.8 }), 8), 2.3, 0.4, z * 0.45)), at(box(1.5, 0.3, 0.3, skin), 1.0, 0.5, 0.75), at(box(1.5, 0.3, 0.3, skin), 1.0, 0.5, -0.75));
    (torso.children[3] as THREE.Mesh).rotation.x = Math.PI / 2; (torso.children[4] as THREE.Mesh).rotation.x = Math.PI / 2;
    cr.add(torso, at(box(1.6, 0.5, 0.9, mat("#2a2a30")), -0.7, 0.25, 0)); lb.add(cr);
    const zap = [0, 1, 2].map(() => new Bolt(lb.group, 7, "#bcd4ff", 0.04, 6));
    lb.reset = () => { zap.forEach((z) => z.off()); torso.rotation.z = 0; };
    // ---- a crypt
    const cy = R.set("crypt", makeEnv({ sky: "night", ground: "grass", groundColor: "#3a5a4a", hills: true, fog: ["#101a2a", 12, 90] }));
    const lid = cy.add(block(1.1, 0.14, 2.4, mat("#3a2a22")), 0, 0.9, -5); cy.add(block(1.1, 0.9, 2.4, mat("#4a3428")), 0, 0, -5);
    for (let i = 0; i < 7; i++) cy.add(grp(block(0.7, 1.1, 0.18, mat("#8a8a88")), at(sph(0.35, mat("#8a8a88"), 10), 0, 1.1, 0)), (i % 2 ? 1 : -1) * (2.4 + (i >> 1) * 1.5), 0, -4 - (i >> 1) * 2.2);
    for (let i = 0; i < 5; i++) cy.add(tree(5 + 2 * hash(i, 9), "bare", undefined, i), -12 + i * 6, 0, -13 - 2 * hash(i, 10));
    const bats = [0, 1, 2].map(() => cy.add(bird("pigeon", "#1a1a22"), 0, 3, -5, 0, 2.2)); cy.add(glowBall("#cfe0ff", 1.6, 60, 120, 14), 5, 16, -50);
    // ---- Mannheim, 1817
    const de = R.set("germany", makeEnv({ sky: "day", ground: "dirt", groundColor: "#c8b080", hills: true, clouds: 5 }));
    avenue(de, { seed: 14, half: 9, minH: 4, maxH: 7, palette: ["#efe4cc", "#e8d8b8", "#d8c8a8"] });
    const nag = de.add(horse("#8a7a6a", 0.9), -3.6, 0, -6, 0.6); nag.scale.z *= 0.6;
    const dr = new THREE.Group(); const wm = mat("#6a4a30"); for (const x of [-0.75, 0.75]) { const w = torus(0.42, 0.045, wm, 22); w.position.set(x, 0.42, 0); dr.add(w); for (let k = 0; k < 4; k++) { const s = box(0.03, 0.8, 0.03, wm); s.position.set(x, 0.42, 0); s.rotation.z = k * Math.PI / 4; dr.add(s); } }
    dr.add(at(box(1.7, 0.1, 0.12, wm), 0, 0.82, 0), at(post3(0.03, 0.5, wm, 6), 0.75, 0.82, 0), at(box(0.06, 0.06, 0.6, wm), 0.75, 1.32, 0), at(box(0.4, 0.08, 0.22, mat("#3a2a1c")), -0.15, 0.9, 0)); de.add(dr, 0, 0, -3.4);

    R.label("hook", "NEW YORK STATE", "6 June 1816");
    R.label("why", "MOUNT TAMBORA", "April 1815");
    R.label("temp", "LESS THAN 1°C", undefined, { style: "big" });
    R.label("europe", "COLDEST SUMMER IN 200+ YEARS");
    R.label("geneva", "LAKE GENEVA", "June 1816");
    R.label("frank", "FRANKENSTEIN");
    R.label("vamp", "THE VAMPYRE");
    R.label("bike", "KARL DRAIS", "the draisine");

    R.shot("hook", "farm", { cam: view.two(1, 2.4, 10, -9), hero: { sx: -0.6, sd: 5.4, look: 0.5, expr: "confused", arm: 0.5 }, act: (c) => crowd.put({ x: 1.6, z: -4, outfit: 2, mode: "stand", expr: "pained", tilt: 4 * Math.sin(c.T * 14) }) });
    R.shot("why", "tambora", { cam: view.wide(8, 16, 2.4, -32, 50), hero: { sx: -0.55, sd: 6.4, look: 0.5, expr: "shock", arm: 0.8 }, shake: () => 0.04 });
    R.shot("big", "tambora", { cam: cam.push([0, 3, 6], [0, 6, -2], [0, 12, -34], undefined, 50), hero: null, shake: () => 0.07, focus: [0, 10, -34] });
    R.shot("veil", "space", { cam: view.low(5, 10, -11, 50), hero: { sx: -0.6, sd: 6.6, look: 0.5, expr: "stern", arm: 0.8 }, act: (c) => { (veil.material as THREE.MeshBasicMaterial).opacity = 0.55 * smooth(c.t / 4); sunG.halo.scale.setScalar(1 - 0.5 * smooth(c.t / 4)); } });
    R.shot("temp", "space", { cam: view.arc([E.x, E.y, E.z], 14, -14, 14, 3.4, 48), hero: null, act: () => { (veil.material as THREE.MeshBasicMaterial).opacity = 0.55; sunG.halo.scale.setScalar(0.5); } });
    R.shot("frost", "farm", { cam: view.on([6, 1, -12], 9, 1.9, -0.4, 44), hero: { sx: -0.62, sd: 5, look: 0.6, expr: "sad", arm: 0.6 } });
    R.shot("corn", "farm", { cam: view.wide(2, 14, 2.6, -8, 46), hero: null, act: (c) => { for (let i = 0; i < 4; i++) crowd.put({ x: -6 + c.t * 0.9 + i * 0.9, z: -3 - (i % 2) * 0.8, outfit: i, mode: "march", phase: c.T * 1 + i * 0.3, expr: "dazed", look: 1, scale: i === 3 ? 0.7 : 1 }); } });
    R.shot("europe", "europe", { cam: view.two(1, 2.2, 10, -8), hero: { sx: -0.62, sd: 5.2, look: 0.6, expr: "cringe" }, act: (c) => { for (let i = 0; i < 5; i++) crowd.put({ x: -1 + i * 0.9, z: -6 - (i % 2) * 0.8, outfit: i, mode: "stand", expr: "pained", wave: 0.7 + 0.3 * Math.sin(c.T * 6 + i), tilt: 6 * Math.sin(c.T * 4 + i) }); } });
    R.shot("geneva", "villa", { cam: view.wide(2, 12, 2, -4, 46), hero: { sx: -0.62, sd: 5.4, look: 0.6, expr: "whisper" },
      cast: () => [{ who: "byron", at: [1.6, 0, -4.1], look: -0.4, expr: "deadpan", pose: "crossedArms" }], act: () => { crowd.put({ x: -0.6, z: -4.2, outfit: 1, mode: "stand", expr: "neutral", look: 1 }); crowd.put({ x: 0.5, z: -4.6, outfit: 2, mode: "stand", expr: "dazed" }); } });
    R.shot("contest", "villa", { cam: view.on([1.6, 1.6, -4.1], 5, 1.7, 0.4), hero: null, cast: (c) => [{ who: "byron", at: [1.6, 0, -4.1], look: -0.5, expr: c.t > 1.5 ? "idea" : "smug", arm: 1, comicFx: c.t > 1.5 ? "spark" : "none" }], act: () => crowd.put({ x: -0.2, z: -4.2, outfit: 1, mode: "stand", expr: "smile", look: 1 }) });
    R.shot("frank", "lab", { cam: view.two(1, 1.8, 9, -4), hero: { sx: -0.64, sd: 4.8, look: 0.6, expr: "shock" },
      act: (c) => { const f = Math.floor(c.T * 12.5), on = c.t > 2.4 && c.t < 6.5; zap.forEach((z, i) => { if (on && hash(Math.floor(c.T * 6), i) < 0.7) z.strike(V(-3 + i * 3, 6.6, -5), V(0.9, 1.8, -4), f + i * 7, 0.6, 40); else z.off(); }); torso.rotation.z = 1.15 * smooth((c.t - 6.2) / 1.2); crowd.put({ x: 2.6, z: -3.2, outfit: 1, mode: "stand", expr: c.t > 6 ? "shock" : "smile", look: -1 }); }, shake: (c) => (c.t > 2.4 && c.t < 6.5 ? 0.03 : 0) });
    R.shot("vamp", "crypt", { cam: view.two(-1, 1.6, 9, -5), hero: { sx: 0.62, sd: 5, look: -0.6, expr: "panic" },
      act: (c) => { lid.rotation.z = 0.9 * smooth((c.t - 1) / 1.5); lid.position.set(-0.3 * smooth((c.t - 1) / 1.5), 0.9 + 0.3 * smooth((c.t - 1) / 1.5), -5); bats.forEach((b, i) => { const a = c.T * 2.2 + i * 2.1; b.position.set(Math.cos(a) * (1.5 + i), 3 + i * 0.8 + Math.sin(a * 1.7), -5 + Math.sin(a) * 2); b.rotation.y = -a; b.wings.forEach((w, j) => (w.rotation.x = (j ? -1 : 1) * 0.8 * Math.sin(c.T * 18 + i))); }); } });
    R.shot("bike", "germany", { cam: view.two(1, 1.4, 10, -4), hero: { sx: -0.72, sd: 6.6, look: 0.6, expr: "idea", arm: 0.7 },
      cast: (c) => [{ who: "drais", at: [lerp(-2.6, 2.6, (c.t * 0.12) % 1) - 0.15, 0.55, -3.4], look: 0.6, expr: "proud", walk: 1, scale: 0.9 }], act: (c) => { dr.position.x = lerp(-2.6, 2.6, (c.t * 0.12) % 1); dr.children.forEach((w, i) => { if (i < 10) w.rotation.z += 0; }); nag.rotation.z = 0.03 * Math.sin(c.T * 2); } });
    R.shot("end", "germany", { cam: view.talk(), hero: (c) => ({ sx: 0, sd: 3.8, look: 0, expr: c.u > 0.6 ? "smug" : "smile" }), cast: () => [], act: () => { dr.position.x = 4.2; } });
    void cyl; void bar; void glowMat; void house;
  },
};
