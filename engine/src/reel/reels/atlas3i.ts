// 3I/ATLAS: the third interstellar object, found 1 July 2025, perihelion 29 October 2025, possibly older than the Sun.
import * as THREE from "three";
import { ReelDef, makeEnv, cam, view, V, mat, glowMat, box, block, cyl, sph, cone, torus, at, grp, noInk, pulse, hash, smooth, lerp, glowBall, Laser, spaceEnv, globe, paintEarth, paintBands, tree, dish, satellite, fx, rock } from "../kit";

export const atlas3i: ReelDef = {
  id: "atlas3i", title: "A visitor older than the Sun", outfit: "jungle",
  build(R) {
    // ---- the survey telescope in Chile
    const ch = R.set("chile", makeEnv({ sky: "night", ground: "dirt", groundColor: "#4a3a30", stars: true, hills: true }));
    const dome = ch.add(grp(at(cyl(2.2, 2.2, 2.2, mat("#d8d8dc"), 24), 0, 1.1, 0), at(new THREE.Mesh(new THREE.SphereGeometry(2.2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat("#eeeef2", { metal: 0.3, rough: 0.4 })), 0, 2.2, 0), at(box(0.9, 2.4, 0.3, mat("#1a1a22")), 0, 3.4, 1.8)), 0.8, 0, -9); (dome.children[2] as THREE.Mesh).rotation.x = -0.5; for (let i = 0; i < 6; i++) ch.add(rock(1 + hash(i, 1), "#5a4a40", i), -6 + 12 * hash(i, 2), 0, -6 - 8 * hash(i, 3));
    const speck = ch.add(glowBall("#bfe8ff", 0.08, 0, 20, 2.2), 2, 13, -30), box0 = ch.add(noInk(grp(...[[0, 0.5, 1.06, 0.05], [0, -0.5, 1.06, 0.05], [-0.5, 0, 0.05, 1], [0.5, 0, 0.05, 1]].map(([x, y, w, h]) => at(box(w, h, 0.02, glowMat("#ffe14d", 2.2)), x, y, 0)))), 2, 13, -29.5);
    ch.reset = (T) => { speck.position.set(2 + 0.2 * Math.sin(T * 0.4), 13, -30); box0.position.set(speck.position.x, 13, -29.5); box0.visible = false; };
    // ---- the solar system from above
    const so = R.set("solar", spaceEnv()); const S = V(0, 6.4, -11), TILT = 1.05;
    const sun = so.add(glowBall("#ffd24a", 0.4, 30, 40, 2), S.x, S.y, S.z); const orb = (r: number, col: string) => { const t = noInk(torus(r, 0.012, glowMat(col, 0.7), 90)); t.rotation.x = TILT; so.add(t, S.x, S.y, S.z); }; orb(1.3, "#7ab8ff"); orb(1.95, "#ff8a6a"); orb(3.6, "#e8c890");
    const on = (r: number, a: number) => V(S.x + r * Math.cos(a), S.y - r * Math.sin(a) * Math.cos(TILT), S.z + r * Math.sin(a) * Math.sin(TILT));
    const earth = so.add(globe(0.16, paintEarth), 0, 0, 0), mars = so.add(sph(0.12, mat("#d8603a"), 14), 0, 0, 0), jup = so.add(globe(0.3, paintBands(["#e8c890", "#c89a68", "#f0dcb0", "#b8845a"], 8)), 0, 0, 0);
    // the hyperbola: comes in from upper right, swings past the Sun between Earth and Mars, leaves to the upper left
    const hyp = (u: number) => { const th = lerp(-1.25, 1.25, u), r = 1.55 * 2.2 / (1 + 1.2 * Math.cos(th)); return on(r, th + 1.9); };
    const track = grp(...Array.from({ length: 70 }, (_, i) => { const p = hyp(i / 69); return at(noInk(sph(0.03, glowMat("#9fe0ff", 1.3), 5)), p.x, p.y, p.z); })); so.group.add(track);
    const comet = so.add(grp(noInk(sph(0.11, glowMat("#dff6ff", 2.4), 12)), at(noInk(cone(0.12, 1.3, glowMat("#9fdcff", 0.8), 10)), 0, 0.72, 0)), 0, 0, 0); const loopC = so.add(noInk(torus(1.0, 0.02, glowMat("#ffb060", 1.4), 60)), S.x - 1.2, S.y + 2.6, S.z); loopC.scale.set(1, 0.5, 1);
    const go = (u: number) => { const p = hyp(u); comet.position.copy(p); const away = p.clone().sub(S).normalize(); comet.quaternion.setFromUnitVectors(V(0, 1, 0), away); (track.children as THREE.Mesh[]).forEach((d, i) => (d.visible = i / 69 <= u)); };
    so.reset = (T) => { earth.position.copy(on(1.3, 2.9 + T * 0.02)); mars.position.copy(on(1.95, 1.2 + T * 0.012)); jup.position.copy(on(3.6, 4.5)); go(0); loopC.visible = false; comet.visible = true; track.visible = true; };
    // ---- close up on the comet
    const cu = R.set("comet", spaceEnv()); const nuc = cu.add(grp(rock(2.2, "#3a3a44", 7), at(rock(1.4, "#44444e", 9), 0.9, 0.3, 0.2)), 0.4, 6.4, -9); const coma = cu.add(glowBall("#bfe8ff", 0.01, 10, 16, 3), 0.4, 6.4, -9.5); const jets = [0, 1, 2].map((i) => fx.smoke(cu, 0.4 + (i - 1) * 0.5, 6.6, -9, { spread: 0.5, height: 4.5, rise: 1.3, count: 150, opacity: 0.32, color: i === 1 ? "#dff6ff" : "#a8d8ff" }));
    const drops = Array.from({ length: 24 }, (_, i) => cu.add(noInk(sph(0.07, glowMat("#58c8ff", 1.8), 8)), 0, 0, 0)); const farSun = cu.add(glowBall("#ffd24a", 0.3, 0, 30, 4), -2.6, 9.4, -20);
    const scopes = [cu.add(satellite(0.5), -1.6, 9.2, -8), cu.add(grp(cyl(0.3, 0.3, 1.1, mat("#d8d8dc", { metal: 0.5 }), 14), at(box(1.6, 0.04, 0.5, mat("#2a4a9a")), 0, 0, 0)), 1.7, 9.4, -8), cu.add(dish(0.5), 1.9, 3.5, -8)]; const beams = scopes.map(() => new Laser(cu.group, "#ffe14d", 0.012, 2));
    cu.reset = (T) => { nuc.rotation.set(T * 0.1, T * 0.2, 0); drops.forEach((d) => (d.visible = false)); scopes.forEach((s) => (s.visible = false)); beams.forEach((b) => b.set(V(0, 0, 0), V(0, 0, 0), 0)); farSun.visible = false; coma.halo.scale.setScalar(3); };
    // ---- age: the galaxy
    const ga = R.set("galaxy", spaceEnv()); const G = V(0.2, 6.6, -11);
    const disk = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(Array.from({ length: 2600 }, (_, i) => { const arm = i % 2, r = 0.2 + 3.6 * Math.sqrt(hash(i, 4)), a = r * 1.5 + arm * Math.PI + (hash(i, 5) - 0.5) * 0.7; return [r * Math.cos(a), (hash(i, 6) - 0.5) * 0.18, r * Math.sin(a)]; }).flat(), 3)), new THREE.PointsMaterial({ color: "#dfe8ff", size: 0.07, transparent: true, opacity: 0.9, fog: false, depthWrite: false })); const gal = grp(noInk(disk), glowBall("#ffe9c0", 0.3, 0, 10, 4)); gal.rotation.x = 0.95; ga.add(gal, G.x, G.y, G.z);
    const young = ga.add(glowBall("#ffd24a", 0.09, 0, 6, 1.6), 0, 0, 0), wander = ga.add(glowBall("#9fe0ff", 0.07, 0, 6, 1.6), 0, 0, 0);
    ga.reset = (T) => { gal.rotation.y = T * 0.06; };

    R.label("hook", "1 JULY 2025", "ATLAS survey, Chile");
    R.label("name", "3I/ATLAS", "the third interstellar object", { style: "big" });
    R.label("speed", "58 km EVERY SECOND", undefined, { style: "big" });
    R.label("comet", "A COMET", "under 1 km across");
    R.label("old", "7 TO 14 BILLION YEARS OLD?", "the Sun: 4.6 billion");
    R.label("look", "HUBBLE · WEBB · MARS ORBITERS");
    R.label("mars", "29 MILLION km FROM MARS", "3 October 2025");
    R.label("made", "RICH IN CARBON DIOXIDE");
    R.label("water", "70 OLYMPIC POOLS A DAY");
    R.label("safe", "NEVER CLOSE TO EARTH");
    R.label("leave", "PAST JUPITER", "March 2026");

    const SO = view.low(6.7, 6.6, -11, 48), CU = view.low(6.4, 9.6, -9, 46);
    R.shot("hook", "chile", { cam: cam.push([0.4, 1.8, 7], [0, 2.2, 5.6], [1.2, 6.5, -12], undefined, 50), hero: (c) => ({ sx: -0.62, sd: 5.4, look: 0.5, arm: 0.8, expr: c.t > 3 ? "wow" : "focus" }), act: (c) => { box0.visible = c.t > 2.6; box0.scale.setScalar(1 + 0.5 * pulse(c.t, 2.6, 0.1, 0.1, 0.4)); } });
    R.shot("name", "solar", { cam: SO, hero: { sx: -0.7, sd: 5.2, look: 0.5, expr: "idea", arm: 0.7 }, act: (c) => go(0.06 + 0.18 * smooth(c.u)) });
    R.shot("how", "solar", { cam: SO, hero: { sx: -0.7, sd: 5.2, look: 0.5, expr: "skeptic" }, act: (c) => go(0.24 + 0.04 * c.u) });
    R.shot("speed", "solar", { cam: SO, hero: { sx: -0.7, sd: 5.2, look: 0.5, expr: "wow" }, act: (c) => { go(0.28 + 0.5 * smooth(c.t / 7)); loopC.visible = c.t > 5.4 && c.t < 8.2; } });
    R.shot("comet", "comet", { cam: CU, hero: { sx: -0.66, sd: 6.4, look: 0.5, expr: "smile", arm: 0.6 } });
    R.shot("old", "galaxy", { cam: view.low(6.8, 10.5, -11, 46), hero: { sx: -0.66, sd: 6.6, look: 0.5, expr: "whisper", arm: 0.7 }, act: (c) => { const a = 1.2 + c.T * 0.06; young.position.set(G.x + 2.3 * Math.cos(a), G.y - 2.3 * Math.sin(a) * Math.cos(0.95), G.z + 2.3 * Math.sin(a) * Math.sin(0.95)); const b = 3.6 + c.T * 0.09; wander.position.set(G.x + 3.0 * Math.cos(b), G.y + 0.9 * Math.sin(c.T * 0.5) - 3.0 * Math.sin(b) * Math.cos(0.95), G.z + 3.0 * Math.sin(b) * Math.sin(0.95)); } });
    R.shot("older", "galaxy", { cam: cam.push([0.4, 3.6, 1], [0.2, 4.2, -2], [G.x, G.y, G.z], undefined, 44), hero: null, act: (c) => { const b = 3.6 + c.T * 0.09; wander.position.set(G.x + 3.0 * Math.cos(b), G.y + 0.9 * Math.sin(c.T * 0.5) - 3.0 * Math.sin(b) * Math.cos(0.95), G.z + 3.0 * Math.sin(b) * Math.sin(0.95)); young.position.set(0, -50, 0); } });
    R.shot("look", "comet", { cam: CU, hero: null, act: (c) => { scopes.forEach((s, i) => { s.visible = c.t > 0.4 + i * 1.1; if (s.visible) beams[i].set(s.position.clone(), V(0.4, 6.4, -9), smooth((c.t - 0.6 - i * 1.1) / 0.6)); }); } });
    R.shot("mars", "solar", { cam: cam.push([0.6, 5.2, -4], [0.8, 5.6, -6], [S.x + 0.9, S.y + 0.2, S.z], undefined, 42), hero: null, act: (c) => { go(0.5 + 0.06 * c.u); mars.position.copy(hyp(0.56)).add(V(0.32, 0.1, 0)); } });
    R.shot("made", "comet", { cam: cam.orbit([0.4, 6.4, -9], 7, -30, 20, 0.6, 44), hero: null });
    R.shot("water", "comet", { cam: CU, hero: { sx: -0.66, sd: 6.4, look: 0.5, expr: "wow" }, act: (c) => drops.forEach((d, i) => { const ph = (c.t * 0.7 + hash(i, 7) * 2) % 2; d.visible = ph < 1.6; const a = hash(i, 8) * 6.283; d.position.set(0.4 + (0.6 + 1.6 * ph) * Math.cos(a) * 0.8 - 0.5 * ph, 6.6 + (0.6 + 1.9 * ph) * Math.abs(Math.sin(a)) + 0.4 * ph, -8.6); }) });
    R.shot("safe", "solar", { cam: SO, hero: { sx: -0.7, sd: 5.2, look: 0.5, expr: "smile", arm: 0.5 }, act: () => go(0.62) });
    R.shot("leave", "solar", { cam: SO, hero: { sx: -0.7, sd: 5.2, look: 0.5, expr: "focus" }, act: (c) => { go(0.7 + 0.3 * smooth(c.u)); jup.position.copy(hyp(0.93)).add(V(-0.4, 0.3, 0)); } });
    R.shot("end", "comet", { cam: view.talk(1.6, 3), hero: (c) => ({ sx: 0, sd: 3.9, look: 0, expr: c.u > 0.6 ? "sad" : "whisper", arm: 0.4 }), act: (c) => { nuc.position.set(1.6, 6.8 + c.u, -11 - 5 * c.u); coma.position.set(1.6, 6.8 + c.u, -11.5 - 5 * c.u); coma.halo.scale.setScalar(2); jets.forEach((j) => (j.mesh.visible = false)); } });
    void block; void tree; void makeEnv; void view;
  },
};
