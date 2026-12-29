// Lightning: about 30,000 C, 44 flashes a second worldwide, and how a bolt actually forms.
import * as THREE from "three";
import { ReelDef, Reel, makeEnv, avenue, cam, view, V, mat, glowMat, box, block, cyl, sph, cone, at, grp, noInk, pulse, hash, smooth, lerp, glowBall, Rings, Bolt, spaceEnv, canvasTex, plane, tree, cloud, fx, globe, paintEarth, house } from "../kit";

const sign = (ch: string, col: string, s = 0.6) => noInk(plane(s, s, new THREE.MeshBasicMaterial({ map: canvasTex(64, 64, (g) => { g.clearRect(0, 0, 64, 64); g.fillStyle = col; g.beginPath(); g.arc(32, 32, 30, 0, 7); g.fill(); g.fillStyle = "#ffffff"; g.fillRect(14, 27, 36, 10); if (ch === "+") g.fillRect(27, 14, 10, 36); }), transparent: true, fog: false, depthWrite: false })));
/** a storm set with a dark cloud deck; returns helpers to fire a bolt */
function storm(R: Reel, name: string, ground: "grass" | "asphalt" | "water") {
  const e = R.set(name, makeEnv({ sky: "storm", ground, hills: ground !== "asphalt", exposure: 1.0 }));
  for (let i = 0; i < 9; i++) e.add(cloud(9 + 6 * hash(i, 1), "#3a3e4c"), -14 + i * 3.6, 12 + 1.5 * hash(i, 2), -10 - 12 * hash(i, 3)); fx.rain(e);
  const bolts = [0, 1, 2].map(() => new Bolt(e.group, 11, "#dfe8ff", 0.06, 6)); const sky = e.add(glowBall("#bcd0ff", 0.01, 0, 90, 1), 0, 11, -10);
  /** fire bolt i from the cloud to p while k > 0 */
  const fire = (i: number, p: THREE.Vector3, k: number, T: number, x0 = p.x + 2 * (hash(i, 4) - 0.5)) => { if (k > 0.02) { bolts[i].strike(V(x0, 12, p.z), p, Math.floor(T * 12.5) + i * 9, 1.2, 160 * k); sky.light.intensity = Math.max(sky.light.intensity, 260 * k); } };
  const prev = e.reset; e.reset = (T) => { prev?.(T); bolts.forEach((b) => b.off()); sky.light.intensity = 0; };
  return Object.assign(e, { fire });
}

export const lightning: ReelDef = {
  id: "lightning", title: "Lightning is five times hotter than the Sun", outfit: "keeper",
  build(R) {
    R.actor("roy", { outfit: "general" });
    // ---- open country
    const st = storm(R, "storm", "grass"); for (let i = 0; i < 7; i++) st.add(tree(4 + 3 * hash(i, 5), i % 2 ? "round" : "pine", "#3a5a40", i), (i % 2 ? 1 : -1) * (5 + 4 * hash(i, 6)), 0, -8 - i * 3);
    const oak = st.add(tree(6.5, "round", "#3a5a40", 9), 1.4, 0, -9); const sunCmp = st.add(glowBall("#ffd24a", 0.9, 0, 30, 3), -1.2, 8.2, -9); const shock = new Rings(st.group, 4, "#ffffff", 1.4, 0.05, true); shock.g.position.set(1.4, 6, -9); void oak;
    const base = st.reset; st.reset = (T) => { base?.(T); sunCmp.visible = false; sunCmp.light.intensity = 0; shock.set(-1); };
    // ---- the whole planet
    const gl = R.set("globe", spaceEnv()); const EC = V(0, 6.5, -10), earth = gl.add(globe(2.6, paintEarth), EC.x, EC.y, EC.z); const sparks = Array.from({ length: 14 }, (_, i) => { const a = hash(i, 7) * 6.283, b = (hash(i, 8) - 0.5) * 1.4, s = glowBall("#fffbe0", 0.06, 0, 4, 1.2); s.position.set(2.62 * Math.cos(b) * Math.cos(a), 2.62 * Math.sin(b), 2.62 * Math.cos(b) * Math.sin(a)); earth.add(s); return s; });
    gl.reset = (T) => { earth.rotation.y = T * 0.25; sparks.forEach((s, i) => { const on = hash(Math.floor(T * 11 + i * 3.7), i) > 0.62; s.visible = on; s.halo.scale.setScalar(on ? 1.2 + 2 * hash(i, Math.floor(T * 11)) : 0.1); }); };
    // ---- inside the cloud
    const cl = R.set("inside", makeEnv({ sky: "indoorDark", ground: "none", dust: false, exposure: 1.15 })); cl.add(noInk(plane(60, 40, new THREE.MeshBasicMaterial({ color: "#1a2030", fog: false }))), 0, 8, -16);
    for (let i = 0; i < 12; i++) cl.add(cloud(4 + 2 * hash(i, 9), "#59607a"), -3.4 + (i % 4) * 2.2 + hash(i, 10), 6.6 + Math.floor(i / 4) * 1.6, -9.6 - hash(i, 11)); cl.add(noInk(at(box(40, 0.4, 6, new THREE.MeshBasicMaterial({ color: "#2a3a2a" })), 0, 0.6, -9)));
    const ice = Array.from({ length: 26 }, (_, i) => cl.add(noInk(i % 3 ? sph(0.07, glowMat("#dff6ff", 1.6), 6) : sph(0.14, glowMat("#9fb8d8", 1.2), 8)), 0, 0, -8.6));
    const plus = Array.from({ length: 7 }, (_, i) => cl.add(sign("+", "#e0483a"), -2.7 + i * 0.9, 10.3 + 0.3 * Math.sin(i * 2), -8.4)), minus = Array.from({ length: 7 }, (_, i) => cl.add(sign("-", "#3a7ae0"), -2.7 + i * 0.9, 6.5 + 0.3 * Math.cos(i * 2), -8.4)), gplus = Array.from({ length: 6 }, (_, i) => cl.add(sign("+", "#e0483a", 0.5), -2.5 + i, 1.2, -8.4));
    const lead = new Bolt(cl.group, 9, "#c8a8ff", 0.03, 3), ret = new Bolt(cl.group, 11, "#ffffff", 0.09, 7);
    cl.reset = (T) => { ice.forEach((p, i) => { p.visible = false; void T; void i; }); [...plus, ...minus, ...gplus].forEach((p) => (p.visible = false)); lead.off(); ret.off(); };
    const stir = (T: number) => ice.forEach((p, i) => { p.visible = true; const up = i % 3 ? 1 : -1, ph = (T * (0.25 + 0.2 * hash(i, 12)) + hash(i, 13)) % 1; p.position.set(-3 + 6 * hash(i, 14) + 0.3 * Math.sin(T * 3 + i), up > 0 ? lerp(6.4, 10.6, ph) : lerp(10.6, 6.4, ph), -8.6); });
    const charges = (k: number, g = 0) => { plus.forEach((p, i) => { p.visible = k > i / 7; }); minus.forEach((p, i) => { p.visible = k > i / 7; }); gplus.forEach((p, i) => { p.visible = g > i / 6; }); };
    // ---- the city, the lake
    const city = storm(R, "city", "asphalt"); avenue(city, { half: 7, maxH: 9, lit: 0.6, seed: 3 }); const tower = city.add(grp(block(3.4, 9, 3.4, mat("#4a4a56")), at(block(2.4, 5, 2.4, mat("#565662")), 0, 9, 0), at(block(1.4, 3, 1.4, mat("#62626e")), 0, 14, 0), at(cone(0.3, 3.5, mat("#c8c8d0", { metal: 0.6 }), 8), 0, 18.7, 0)), 0.6, 0, -16); void tower;
    const lake = storm(R, "lake", "water"); for (let i = 0; i < 4; i++) lake.add(grp(...[[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]].map(([x, z]) => at(cyl(0.07, 0.07, 1.6, mat("#5a4030"), 6), x, 0.8, z)), at(house(2.4, 1.6, 2.4, { wall: "#b88a5a", roof: "#7a4a36", lit: 1 }), 0, 1.6, 0)), -5 + i * 3.6, 0, -9 - (i % 2) * 5);

    R.label("hook", "5× HOTTER THAN THE SUN", undefined, { style: "big" });
    R.label("count", "44 EVERY SECOND", "1.4 billion a year");
    R.label("charge", "POSITIVE ON TOP · NEGATIVE BELOW");
    R.label("leader", "THE LEADER");
    R.label("return", "⅓ THE SPEED OF LIGHT");
    R.label("amps", "30,000 AMPS", undefined, { style: "big" });
    R.label("thunder", "30,000 °C", "the air explodes: thunder");
    R.label("count2", "SECONDS ÷ 3 = KILOMETRES");
    R.label("twice", "23 STRIKES A YEAR", "Empire State Building");
    R.label("lake", "LAKE MARACAIBO", "nearly 300 nights a year");
    R.label("sullivan", "ROY SULLIVAN", "struck 7 times");

    const OPEN = view.low(6.4, 11, -9, 52), IN = cam.push([0, 5.6, 4.4], [0, 5.8, 3.2], [0, 6.2, -9], undefined, 50), GND = V(1.4, 0.2, -9);
    R.shot("hook", "storm", { cam: OPEN, hero: (c) => ({ sx: -0.64, sd: 6.4, look: 0.5, arm: 0.8, expr: c.t < 1 ? "shock" : "wow" }), act: (c) => { st.fire(0, V(1.4, 6.3, -9), pulse(c.t, 0.25, 0.04, 0.5, 0.5), c.T, 1.4); sunCmp.visible = c.t > 1.6; sunCmp.light.intensity = c.t > 1.6 ? 30 : 0; } });
    R.shot("count", "globe", { cam: view.low(6.4, 10.5, -10, 46), hero: { sx: -0.64, sd: 6.4, look: 0.5, expr: "focus", arm: 0.6 } });
    R.shot("cloud", "inside", { cam: cam.push([0.4, 8.2, 0.6], [0, 8.4, -1.2], [0, 8.5, -9], undefined, 46), hero: null, act: (c) => stir(c.T) });
    R.shot("charge", "inside", { cam: IN, hero: null, act: (c) => { stir(c.T); charges(smooth(c.t / 3), smooth((c.t - 3.4) / 1.6)); } });
    R.shot("leader", "inside", { cam: IN, hero: null, act: (c) => { charges(1, 1); const k = Math.min(1, c.t / 3.6), steps = Math.floor(k * 8) / 8, tip = V(0.6 * Math.sin(steps * 9), lerp(6.2, 1.5, steps), -8.5); if (steps > 0) lead.strike(V(0, 6.2, -8.5), tip, 17, 0.5, 20); } });
    R.shot("return", "inside", { cam: IN, hero: null, act: (c) => { charges(1, 1); const k = pulse(c.t, 0.5, 0.05, 0.7, 0.9) + 0.6 * pulse(c.t, 3.2, 0.05, 0.4, 0.7); if (k > 0.03) ret.strike(V(0, 6.4, -8.5), V(0.3, 0.9, -8.5), Math.floor(c.T * 12.5), 0.7, 200 * k); }, shake: (c) => 0.06 * pulse(c.t, 0.5, 0.05, 0.2, 0.6) });
    R.shot("amps", "storm", { cam: OPEN, hero: { sx: -0.64, sd: 6.4, look: 0.5, expr: "shock" }, act: (c) => st.fire(0, GND, pulse(c.t, 0.3, 0.04, 0.6, 0.6) + pulse(c.t, 2.0, 0.04, 0.3, 0.4), c.T, 2.6) });
    R.shot("thunder", "storm", { cam: OPEN, hero: { sx: -0.64, sd: 6.4, look: 0.5, expr: "panic" }, act: (c) => { st.fire(1, GND, pulse(c.t, 2.6, 0.04, 0.5, 0.5), c.T, 0.4); shock.set(c.t - 2.9, 9, 1.6, 0.3, 0.9, true); }, shake: (c) => 0.1 * pulse(c.t, 3.0, 0.1, 0.4, 0.9) });
    R.shot("count2", "storm", { cam: view.two(1, 2.0, 9, -5), hero: (c) => ({ sx: -0.5, sd: 5, look: 0.4, expr: "idea", arm: 0.9, tap: Math.abs(Math.sin(c.T * 3.14)) }), act: (c) => st.fire(2, V(6, 0.2, -22), pulse(c.t, 0.3, 0.04, 0.3, 0.4), c.T) });
    R.shot("twice", "city", { cam: view.low(11, 13, -16, 56), hero: { sx: -0.64, sd: 6.4, look: 0.4, expr: "smug" }, act: (c) => { const top = V(0.6, 20.3, -16); for (let i = 0; i < 3; i++) city.fire(i, top, pulse((c.t + i * 1.3) % 2.2, 0.2, 0.04, 0.25, 0.4), c.T, 0.6 + (i - 1) * 5); } });
    R.shot("lake", "lake", { cam: view.wide(4, 15, 2.6, -10, 52), hero: null, act: (c) => { for (let i = 0; i < 3; i++) lake.fire(i, V(-6 + i * 5.5 + 2 * Math.sin(c.T + i), 0.1, -16 - i * 3), pulse((c.t + i * 0.7) % 1.6, 0.1, 0.04, 0.2, 0.35), c.T); } });
    R.shot("sullivan", "storm", { cam: view.two(1, 2.0, 9, -5), hero: null, cast: (c) => { const hit = pulse(c.t % 1.5, 0.3, 0.03, 0.25, 0.3); return [{ who: "roy", sx: 0.1, sd: 5.4, look: 0, expr: hit > 0.2 ? "shock" : c.t > 6 ? "deadpan" : "nervous" as never, comicFx: hit > 0.2 ? "spark" : "none", hatPopY: 0.5 * hit }]; }, act: (c) => { const hit = pulse(c.t % 1.5, 0.3, 0.03, 0.25, 0.3); if (c.t < 7) st.fire(0, V(0.25, 3.0, -0.2), hit, c.T, 0.25); } });
    R.shot("end", "storm", { cam: view.talk(1.6, -1), hero: (c) => ({ sx: 0, sd: 3.8, look: 0, expr: c.u > 0.75 ? "confused" : "whisper", arm: 0.4 }), act: (c) => st.fire(1, V(-5, 0.2, -20), pulse(c.t, 1.2, 0.04, 0.3, 0.4) + pulse(c.t, 5.5, 0.04, 0.3, 0.4), c.T) });
    void smooth; void view;
  },
};
