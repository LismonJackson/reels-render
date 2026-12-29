// Venus: a day (243 Earth days) longer than its year (225), spinning backwards under 93 bar and 464 C.
import * as THREE from "three";
import { ReelDef, makeEnv, cam, view, V, mat, glowMat, box, block, cyl, sph, cone, torus, at, grp, noInk, pulse, hash, smooth, lerp, glowBall, spaceEnv, globe, paintEarth, paintBands, rock, fx, cloud } from "../kit";

export const venus: ReelDef = {
  id: "venus", title: "The planet where a day is longer than a year", outfit: "general",
  build(R) {
    // ---- the orbit
    const sy = R.set("sys", spaceEnv()); const C = V(0, 6.6, -11), RO = 3.3;
    const sun = sy.add(glowBall("#ffd24a", 0.75, 60, 40, 4.5), C.x, C.y, C.z); const ring = noInk(torus(RO, 0.014, glowMat("#ffffff", 0.7), 90)); ring.rotation.x = 1.15; sy.add(ring, C.x, C.y, C.z);
    const vn = sy.add(grp(globe(0.55, paintBands(["#e8c878", "#d8a858", "#f0d898", "#c89848", "#e8c070"], 14))), 0, 0, 0); const pin = at(noInk(cone(0.09, 0.5, glowMat("#ff3a2a", 2), 8)), 0.72, 0, 0); pin.rotation.z = Math.PI / 2; vn.add(pin);
    const rockA = sy.add(rock(0.7, "#6a6058", 4), 0, 0, 0); const bang = sy.add(glowBall("#fff2c0", 0.01, 0, 20, 6), 0, 0, 0);
    const place = (frac: number) => { const a = frac * Math.PI * 2; vn.position.set(C.x + RO * Math.cos(a), C.y + RO * Math.sin(a) * Math.cos(1.15) * -1, C.z + RO * Math.sin(a) * Math.sin(1.15)); };
    sy.reset = () => { place(0.12); vn.scale.setScalar(1); vn.rotation.y = 0; sun.visible = ring.visible = true; rockA.visible = false; bang.visible = false; bang.light.intensity = 0; };
    // ---- the two planets side by side
    const tw = R.set("twin", spaceEnv()); const e2 = tw.add(globe(1.5, paintEarth), -0.1, 8.6, -9), v2 = tw.add(globe(1.45, paintBands(["#e8c878", "#d8a858", "#f0d898", "#c89848", "#e8c070"], 14)), 0.5, 4.9, -9);
    const arrow = (col: string) => { const g = grp(noInk(torus(1.85, 0.04, glowMat(col, 1.8), 40)), at(noInk(cone(0.16, 0.4, glowMat(col, 1.8), 8)), 1.85, 0, 0)); g.rotation.x = Math.PI / 2 - 0.25; return g; };
    const aE = tw.add(arrow("#7ad8ff"), -0.1, 8.6, -9), aV = tw.add(arrow("#ffb060"), 0.5, 4.9, -9); (aV.children[1] as THREE.Mesh).rotation.x = Math.PI;
    tw.reset = (T) => { e2.rotation.y = T * 1.6; v2.rotation.y = -T * 0.25; aE.rotation.z = 0; aE.children[1].rotation.x = 0; aE.rotation.y = T * 1.6; aV.rotation.y = -T * 0.5; aE.visible = aV.visible = true; };
    // ---- the surface
    const su = R.set("surface", makeEnv({ sky: "dusk", ground: "dirt", groundColor: "#a85a2a", fog: ["#d88a3a", 6, 46], hills: true, dust: "#ffc890", exposure: 1.05 }));
    su.group.add(noInk(new THREE.Mesh(new THREE.SphereGeometry(280, 24, 16), new THREE.MeshBasicMaterial({ color: "#d9a25a", side: THREE.BackSide, fog: false })))); su.hemi.color.set("#ffb060"); su.hemi.groundColor.set("#7a3a1a"); su.sun.color.set("#ffa040");
    for (let i = 0; i < 16; i++) su.add(rock(0.8 + 1.6 * hash(i, 1), ["#8a4a2a", "#6a3a22", "#9a5a30"][i % 3], i), (i % 2 ? 1 : -1) * (2.6 + 6 * hash(i, 2)), 0, -3 - 14 * hash(i, 3));
    for (const [x, z, h] of [[-9, -24, 7], [8, -28, 9], [1, -34, 6]]) su.add(cone(h * 1.3, h, mat("#6a3418", { flat: true, rough: 1 }), 7), x, h / 2, z);
    const lid = Array.from({ length: 9 }, (_, i) => su.add(cloud(9 + 5 * hash(i, 4), "#d8a850"), -14 + i * 3.6, 15 + 2 * hash(i, 5), -14 - 10 * hash(i, 6)));
    const haze = fx.smoke(su, 0, 1, -12, { spread: 12, height: 9, rise: 0.08, count: 380, opacity: 0.16, color: "#e8b070" });
    const sunS = su.add(glowBall("#fff2c8", 0.7, 0, 60, 5), 0, 9, -21);
    const can = su.add(grp(cyl(0.5, 0.5, 1.4, mat("#b8c0c8", { metal: 0.8, rough: 0.3 }), 16), at(cyl(0.52, 0.52, 0.08, mat("#8a9098", { metal: 0.8 }), 16), 0, 0.7, 0)), 1.6, 0.7, -3.6);
    const ingot = su.add(box(1.3, 0.5, 0.7, mat("#9aa2ac", { metal: 0.85, rough: 0.3 })), 1.5, 0.25, -3.6), puddle = su.add(noInk(cyl(1.2, 1.2, 0.04, mat("#c8d0d8", { metal: 0.95, rough: 0.1 }), 28)), 1.5, 0.03, -3.6);
    const leg = (a: number) => { const b = cyl(0.04, 0.04, 1.0, mat("#8a8a90", { metal: 0.6 }), 6); b.position.set(Math.cos(a) * 0.85, 0.35, Math.sin(a) * 0.85); b.rotation.z = Math.cos(a) * 0.5; b.rotation.x = -Math.sin(a) * 0.5; return b; };
    const probe = su.add(grp(at(sph(0.8, mat("#c8c8cc", { metal: 0.6, rough: 0.4 }), 20), 0, 1.3, 0), at(torus(1.0, 0.12, mat("#8a8a90", { metal: 0.6 }), 28), 0, 0.5, 0), at(cyl(0.5, 0.7, 0.3, mat("#a8a8ac", { metal: 0.6 }), 16), 0, 2.15, 0), leg(0.5), leg(2.6), leg(4.7)), 1.5, 0, -4.4); (probe.children[1] as THREE.Mesh).rotation.x = Math.PI / 2;
    const smokeP = fx.smoke(su, 1.5, 1, -4.4, { spread: 0.7, height: 3.5, rise: 0.8, count: 140, opacity: 0.4, color: "#3a3030" });
    su.reset = () => { [can, ingot, puddle, probe, smokeP.mesh].forEach((o) => (o.visible = false)); can.scale.set(1, 1, 1); probe.scale.set(1, 1, 1); sunS.visible = false; sunS.light.intensity = 0; lid.forEach((c) => (c.visible = true)); void haze; };

    R.label("year", "ONE YEAR", "225 Earth days");
    R.label("spin", "ONE SPIN", "243 Earth days");
    R.label("walk", "6.5 km/h", undefined, { style: "big" });
    R.label("back", "IT SPINS BACKWARDS");
    R.label("solar", "SUNRISE TO SUNRISE", "117 Earth days");
    R.label("sun", "SULPHURIC ACID CLOUDS");
    R.label("press", "93× EARTH'S PRESSURE");
    R.label("hot", "464 °C", undefined, { style: "big" });
    R.label("probe", "ABOUT 2 HOURS");
    R.label("twin", "EARTH'S TWIN");
    R.label("end", "8 MONTHS", undefined, { style: "big", dt: 3.2 });

    const SYS = view.low(6.6, 10.5, -11, 46), SURF = view.two(1, 1.6, 9.5, -4);
    R.shot("hook", "sys", { cam: SYS, hero: { sx: -0.64, sd: 6.4, look: 0.5, arm: 0.8, expr: "wow" }, act: (c) => { place(0.12 + c.t * 0.05); vn.rotation.y = -c.T * 0.3; } });
    R.shot("year", "sys", { cam: SYS, hero: { sx: -0.64, sd: 6.4, look: 0.5, expr: "smile" }, act: (c) => { place(0.2 + c.u); vn.rotation.y = -c.u * 5.8; } });
    R.shot("spin", "sys", { cam: (c) => ({ pos: [vn.position.x + 0.4, vn.position.y + 0.3, vn.position.z + 3.0 - 0.3 * c.u], look: [vn.position.x, vn.position.y, vn.position.z], fov: 40 }), hero: null, act: (c) => { place(0.62); vn.rotation.y = -c.u * 1.6; sun.visible = false; } });
    R.shot("walk", "surface", { cam: view.two(-1, 1.6, 9, -3), hero: (c) => ({ sx: 0.3 + 0.2 * Math.sin(c.t * 0.5), sd: 5.2, look: -0.9, walk: c.T * 1.4, expr: "smug" }) });
    R.shot("back", "twin", { cam: view.low(6.7, 10, -9, 46), hero: { sx: -0.66, sd: 6.6, look: 0.5, expr: "confused", arm: 0.6 } });
    R.shot("solar", "surface", { cam: view.low(6.5, 10, -24, 52), hero: { sx: -0.62, sd: 6, look: 0.4, expr: "focus" }, act: (c) => { lid.forEach((cl) => (cl.visible = false)); sunS.visible = true; sunS.light.intensity = 40; sunS.position.set(lerp(-6, 6, c.u), 3.5 + 6 * Math.sin(Math.PI * c.u), -21); } });
    R.shot("why", "sys", { cam: SYS, hero: (c) => ({ sx: -0.64, sd: 6.4, look: 0.5, expr: c.t > 3 ? "confused" : "idea" }), act: (c) => { place(0.3); vn.scale.setScalar(1.7); const u = smooth((c.t - 2.2) / 1.6); rockA.visible = c.t > 2.2 && u < 1; rockA.position.set(lerp(vn.position.x + 5, vn.position.x + 0.7, u), lerp(vn.position.y + 2.4, vn.position.y + 0.3, u), vn.position.z + 0.3); bang.visible = true; bang.position.copy(vn.position); const f = pulse(c.t, 3.8, 0.08, 0.2, 0.9); bang.light.intensity = 200 * f; bang.halo.scale.setScalar(0.1 + 5 * f); vn.rotation.y = -c.T * 0.3 + (c.t > 3.8 ? (c.t - 3.8) * 1.2 : 0); } });
    R.shot("sun", "surface", { cam: view.low(9, 10, -14, 54), hero: { sx: -0.62, sd: 6, look: 0.3, expr: "sad" } });
    R.shot("press", "surface", { cam: SURF, hero: { sx: -0.64, sd: 5.2, look: 0.6, expr: "cringe", arm: 0.5 }, act: (c) => { can.visible = true; const k = smooth((c.t - 3.2) / 0.5); can.scale.set(1 + 0.25 * k, 1 - 0.78 * k, 1 + 0.25 * k); can.position.y = 0.7 * (1 - 0.78 * k); } });
    R.shot("hot", "surface", { cam: SURF, hero: { sx: -0.64, sd: 5.2, look: 0.6, expr: "exhausted" }, act: (c) => { const k = smooth((c.t - 2.6) / 2.4); ingot.visible = k < 0.97; puddle.visible = k > 0.02; ingot.scale.set(1 + 0.3 * k, 1 - 0.95 * k, 1 + 0.3 * k); ingot.position.y = 0.25 * (1 - 0.95 * k); puddle.scale.set(0.2 + 0.8 * k, 1, 0.2 + 0.8 * k); } });
    R.shot("probe", "surface", { cam: view.two(1, 1.8, 10, -4.4), hero: (c) => ({ sx: -0.66, sd: 5.4, look: 0.6, expr: c.t > 4 ? "shock" : "smile" }), act: (c) => { probe.visible = true; const k = smooth((c.t - 3.6) / 1.4); probe.scale.set(1 + 0.2 * k, 1 - 0.55 * k, 1 + 0.2 * k); probe.rotation.z = 0.25 * k; smokeP.mesh.visible = c.t > 3.6; }, shake: (c) => 0.05 * pulse(c.t, 3.6, 0.1, 0.3, 0.8) });
    R.shot("twin", "twin", { cam: view.low(6.7, 10, -9, 46), hero: { sx: -0.66, sd: 6.6, look: 0.5, expr: "sad", arm: 0.5 }, act: () => { aE.visible = aV.visible = false; } });
    R.shot("end", "surface", { cam: view.talk(1.6, -1), hero: (c) => ({ sx: 0, sd: 3.8, look: 0, expr: c.u > 0.6 ? "exhausted" : "deadpan", arm: 0.4 }) });
    void box; void block; void view;
  },
};
