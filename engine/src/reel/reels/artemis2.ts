// Artemis II, 1-11 April 2026: four astronauts fly around the Moon and set a new distance record (406,771 km).
import * as THREE from "three";
import { ReelDef, makeEnv, cam, view, V, mat, glowMat, box, block, cyl, sph, cone, torus, at, grp, noInk, pulse, hash, smooth, lerp, glowBall, Laser, spaceEnv, globe, paintEarth, paintMoon, rocket, fx, cloud } from "../kit";
import { townsfolk } from "../../kit/toon";

/** the Orion capsule + service module, nose toward +x */
function orion(s = 1, full = true) {
  const white = mat("#f0f0ee", { rough: 0.5 }), g = grp();
  const cap = cone(0.55, 0.75, white, 20); cap.rotation.z = -Math.PI / 2; cap.position.x = 0.62; const sm = cyl(0.5, 0.5, 0.9, mat("#d8d8dc", { metal: 0.3, rough: 0.5 }), 20); sm.rotation.z = Math.PI / 2; sm.position.x = -0.2; const noz = cone(0.3, 0.4, mat("#3a3a40", { metal: 0.6 }), 14); noz.rotation.z = Math.PI / 2; noz.position.x = -0.82;
  g.add(cap, sm, noz, at(noInk(torus(0.56, 0.03, mat("#2a2a30"), 24)), 0.26, 0, 0)); (g.children[3] as THREE.Mesh).rotation.y = Math.PI / 2;
  for (let i = 0; i < 4; i++) { const w = box(0.34, 0.03, 1.7, mat("#2a4a9a", { metal: 0.5, rough: 0.3 })); const h = grp(at(w, 0, 0, 1.3)); h.rotation.x = (i * Math.PI) / 2 + 0.4; h.position.x = -0.4; g.add(h); }
  if (!full) { g.children.slice(4).forEach((c) => (c.visible = false)); sm.visible = noz.visible = false; }
  g.scale.setScalar(s); return g;
}
const SUIT = (i: number) => ({ ...townsfolk(i * 2 + 1), jacket: "#e8782a", pants: "#e8782a", boots: "#2a2a30", hat: null as string | null, dress: undefined });

export const artemis2: ReelDef = {
  id: "artemis2", title: "The farthest humans have ever been", outfit: "jungle",
  build(R) {
    const crowd = R.extras(4);
    // ---- Florida
    const pad = R.set("pad", makeEnv({ sky: "golden", ground: "concrete", hills: true, clouds: 5 }));
    const rk = pad.add(rocket(13, "#e8782a", "#f2f2f0"), 0, 0.4, -15); for (const s of [-1, 1]) { const b = grp(at(cyl(0.34, 0.34, 7.6, mat("#f2f2f0"), 14), 0, 4.2, 0), at(cone(0.34, 1.0, mat("#f2f2f0"), 14), 0, 8.5, 0)); b.position.x = s * 1.3; rk.add(b); }
    pad.add(grp(block(6, 0.4, 6, mat("#8a8a88")), at(block(1.2, 14, 1.2, mat("#6a6a70", { metal: 0.4 })), -3.4, 0, 0), ...[4, 8, 12].map((y) => at(box(2.6, 0.25, 0.5, mat("#6a6a70")), -2.0, y, 0))), 0, 0, -15); const smoke = fx.smoke(pad, 0, 0.3, -15, { spread: 5.5, height: 6, rise: 0.6, count: 480, opacity: 0.45, color: "#f6efe4" });
    pad.reset = () => { rk.position.y = 0.4; rk.flame.visible = false; rk.light.intensity = 0; smoke.mesh.visible = false; };
    // ---- the trip: Earth at the bottom, Moon at the top
    const sp = R.set("trip", spaceEnv()); const E = V(-0.6, 3.6, -11), M = V(0.6, 9.6, -11);
    const earth = sp.add(globe(1.25, paintEarth), E.x, E.y, E.z), moon = sp.add(globe(0.62, paintMoon), M.x, M.y, M.z); const ship = sp.add(orion(0.36), 0, 0, 0); const trail = new Laser(sp.group, "#ffe14d", 0.02, 2);
    const path = (u: number) => { // figure of eight, out on the right, around the far side, back on the left
      const a = u * Math.PI * 2, out = u < 0.5; const y = lerp(E.y + 1.2, M.y + 1.05, Math.sin(Math.min(u, 1 - u) * Math.PI)); const x = out ? lerp(E.x + 1.1, M.x + 1.1, u * 2) - 0.5 * Math.sin(u * 2 * Math.PI) : lerp(M.x - 1.1, E.x - 1.1, (u - 0.5) * 2) + 0.5 * Math.sin((u - 0.5) * 2 * Math.PI); void a;
      const k = smooth((Math.abs(u - 0.5) < 0.09 ? 1 - Math.abs(u - 0.5) / 0.09 : 0)); return V(lerp(x, M.x + 1.1 * Math.cos(Math.PI * (0.5 - (u - 0.41) / 0.18 + 0.5)), k), lerp(y, M.y + 1.05 * Math.sin(Math.PI * ((u - 0.41) / 0.18)), k), M.z); };
    const dotsG = grp(...Array.from({ length: 60 }, (_, i) => { const p = path(i / 59); return at(noInk(sph(0.035, glowMat("#ffe14d", 1.2), 6)), p.x, p.y, p.z); })); sp.group.add(dotsG);
    const fly = (u: number) => { const p = path(u), q = path(Math.min(1, u + 0.01)); ship.position.copy(p); ship.rotation.z = Math.atan2(q.y - p.y, q.x - p.x); (dotsG.children as THREE.Mesh[]).forEach((d, i) => (d.visible = i / 59 <= u)); };
    sp.reset = (T) => { earth.rotation.y = T * 0.2; moon.rotation.y = 1; fly(0); trail.set(V(0, 0, 0), V(0, 0, 0), 0); ship.visible = true; dotsG.visible = true; };
    // ---- close to the Moon
    const lu = R.set("lunar", spaceEnv({ platform: false })); const bigMoon = lu.add(globe(7, paintMoon), 0, -1.5, -14), cap2 = lu.add(orion(0.9), 0, 0, 0), farEarth = lu.add(globe(0.5, paintEarth), 0, 0, 0), sunL = lu.add(glowBall("#fff2c0", 0.5, 0, 60, 6), 0, 0, 0), ice = fx.snow(lu, 0);
    const corona = lu.add(noInk(torus(7.06, 0.05, glowMat("#fff6e0", 3), 120)), 0, -1.5, -14);
    lu.reset = (T) => { bigMoon.position.set(0, -1.5, -14); bigMoon.rotation.y = T * 0.02; cap2.position.set(0.3, 7.4, -7); cap2.rotation.set(0.2, -0.5, 0.1); cap2.scale.setScalar(0.9); cap2.visible = true; farEarth.visible = sunL.visible = corona.visible = false; sunL.light.intensity = 0; void ice; };
    // ---- home
    const oc = R.set("ocean", makeEnv({ sky: "day", ground: "water", clouds: 7 })); const cap3 = oc.add(orion(1.6, false), 0, 0, 0), fire = oc.add(glowBall("#ffb060", 0.9, 0, 30, 5), 0, 0, 0), chutes = [-1, 0, 1].map((i) => { const c = new THREE.Mesh(new THREE.SphereGeometry(1.5, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(i ? "#e8782a" : "#f2f2f0", { double: true })); oc.add(c, 0, 0, 0); return c; });
    const splash = fx.smoke(oc, 0.6, 0.2, -9, { spread: 2, height: 3, rise: 1.4, count: 160, opacity: 0.6, color: "#ffffff" }); for (let i = 0; i < 4; i++) oc.add(cloud(7, "#ffffff"), -8 + i * 6, 12 + i, -24);
    oc.reset = () => { fire.visible = false; fire.light.intensity = 0; chutes.forEach((c) => (c.visible = false)); splash.mesh.visible = false; cap3.rotation.set(0, 0, Math.PI / 2); };

    R.label("hook", "ARTEMIS II", "April 2026");
    R.label("gap", "LAST TIME: 1972", "Apollo 17");
    R.label("launch", "1 APRIL 2026", "Kennedy Space Center");
    R.label("crew", "WISEMAN · GLOVER · KOCH · HANSEN");
    R.label("loop", "A FREE RETURN");
    R.label("far", "406,771 km", "a new record", { style: "big" });
    R.label("moon", "6,545 km ABOVE THE MOON");
    R.label("eclipse", "A 57 MINUTE ECLIPSE");
    R.label("reentry", "39,700 km/h", undefined, { style: "big" });
    R.label("splash", "SPLASHDOWN", "10 April, off San Diego");

    const TRIP = view.low(6.6, 11, -11, 46);
    R.shot("hook", "trip", { cam: TRIP, hero: { sx: -0.66, sd: 6.6, look: 0.5, arm: 0.8, expr: "wow" }, act: (c) => fly(0.12 + 0.36 * smooth(c.u)) });
    R.shot("gap", "lunar", { cam: cam.push([0, 6.2, 2], [0, 6.6, 4], [0, 5.6, -14], undefined, 46), hero: null, act: (c) => { cap2.visible = false; void c; } });
    R.shot("launch", "pad", { cam: view.low(8, 14, -15, 52), hero: { sx: -0.62, sd: 6.6, look: 0.4, expr: "grin" }, act: (c) => { const k = Math.max(0, c.t - 1.4); rk.flame.visible = smoke.mesh.visible = c.t > 0.9; rk.light.intensity = c.t > 0.9 ? 110 : 0; rk.flame.scale.set(1.4, 0.9 + 0.3 * Math.sin(c.T * 40), 1.4); rk.position.y = 0.4 + 0.8 * k * k; }, shake: (c) => (c.t > 0.9 ? 0.06 : 0) });
    R.shot("crew", "pad", { cam: view.two(1, 1.5, 8.5, -3.4), hero: null, act: (c) => { for (let i = 0; i < 4; i++) crowd.put({ x: -1.5 + i * 1.0, z: -3.4 - (i % 2) * 0.4, outfit: SUIT(i), mode: "stand", expr: i % 2 ? "grin" : "smile", wave: Math.sin(c.T * 3 + i) > 0.4 ? 0.8 : undefined, look: 0 }); } });
    R.shot("firsts", "pad", { cam: view.on([0, 1.5, -3.6], 4.6, 1.5, 0.3, 40), hero: null, act: (c) => { for (let i = 0; i < 4; i++) crowd.put({ x: -1.5 + i * 1.0, z: -3.4 - (i % 2) * 0.4, outfit: SUIT(i), mode: "stand", expr: "grin", look: 0, lift: 6 * Math.abs(Math.sin(c.T * 2 + i)) }); }, cInf: 8 });
    R.shot("loop", "trip", { cam: TRIP, hero: { sx: -0.66, sd: 6.6, look: 0.5, expr: "idea", arm: 0.7 }, act: (c) => fly(0.3 + 0.5 * smooth(c.u)) });
    R.shot("far", "trip", { cam: cam.push([0.4, 7, 0.5], [0.5, 8.4, -3], [M.x, M.y + 0.6, M.z], undefined, 44), hero: null, act: (c) => { fly(0.5); trail.set(E, ship.position.clone(), smooth(c.t / 1.6)); } });
    R.shot("moon", "lunar", { cam: view.low(6.4, 9, -8, 48), hero: null, act: (c) => { cap2.position.set(lerp(-2.2, 2.2, c.u), 7.6, -7); cap2.rotation.y = -0.5 + 0.3 * c.u; } });
    R.shot("eclipse", "lunar", { cam: cam.push([0, 2.8, 4], [0, 2.6, 5], [0, 5.4, -14], undefined, 50), hero: null, act: (c) => { cap2.position.set(1.8, 7.4, -5); cap2.scale.setScalar(0.5); sunL.visible = corona.visible = true; const k = smooth(c.t / 4); sunL.position.set(lerp(-3, -0.6, k), lerp(8, 5.0, k), -22); sunL.light.intensity = 60 * (1 - k); } });
    R.shot("toilet", "lunar", { cam: view.on([0.3, 7.4, -7], 5.4, 0.4, 0.3, 42), hero: null, act: (c) => { cap2.rotation.z = 0.1 * Math.sin(c.T * 2); const s = cap2.children[1] as THREE.Mesh; s.scale.setScalar(1); void s; farEarth.visible = true; farEarth.position.set(-1.8, 9.2, -16); } });
    R.shot("reentry", "ocean", { cam: view.low(8, 12, -12, 52), hero: null, act: (c) => { const u = smooth(c.u); cap3.position.set(lerp(-5, 3, u), lerp(15, 7, u), -12); cap3.rotation.z = Math.PI / 2 + 0.5; fire.visible = true; fire.position.copy(cap3.position).add(V(0.5, -1.2, 0)); fire.light.intensity = 120; fire.halo.scale.setScalar(4 + Math.sin(c.T * 30)); }, shake: () => 0.05 });
    R.shot("splash", "ocean", { cam: view.wide(3.4, 14, 2.6, -9, 50), hero: (c) => ({ sx: -0.66, sd: 6, look: 0.5, expr: c.t > 2.6 ? "laugh" : "focus" }), act: (c) => { const k = Math.min(1, c.t / 2.6), y = lerp(11, 0.9, k) + (k >= 1 ? 0.15 * Math.sin(c.T * 2) : 0); cap3.position.set(0.6, y, -9); chutes.forEach((ch, i) => { ch.visible = k < 1.0 || c.t < 4; ch.position.set(0.6 + (i - 1) * 2.2, y + 5.2 - (k >= 1 ? (c.t - 2.6) * 2.4 : 0), -9); }); splash.mesh.visible = c.t > 2.5 && c.t < 5; } });
    R.shot("end", "lunar", { cam: cam.push([0, 5.8, 3], [0, 6.2, 5], [0, 5.6, -14], undefined, 46), hero: (c) => ({ sx: -0.56, sd: 4.6, look: 0.4, gy: 3.4, expr: c.u > 0.6 ? "proud" : "smile", arm: 0.6 }), act: () => { cap2.visible = true; cap2.position.set(1.4, 8.6, -8); cap2.scale.setScalar(0.5); } });
    void pulse; void hash;
  },
};
