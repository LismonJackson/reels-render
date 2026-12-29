// LIGO and GW150914: how a laser interferometer hears two black holes merge.
import * as THREE from "three";
import { ReelDef, makeEnv, cam, view, V, mat, glowMat, box, block, cyl, sph, torus, at, grp, noInk, pulse, hash, smooth, lerp, glowBall, Rings, Laser, spaceEnv, canvasTex, plane } from "../kit";

const flatTag = (t: string, w = 1.8, col = "#ffffff") => { const p = noInk(plane(w, w / 4, new THREE.MeshBasicMaterial({ map: canvasTex(384, 96, (g) => { g.clearRect(0, 0, 384, 96); g.font = "900 52px sans-serif"; g.fillStyle = col; g.textAlign = "center"; g.fillText(t, 192, 66); }), transparent: true, fog: false }))); p.rotation.x = -Math.PI / 2; return p; };

export const ligo: ReelDef = {
  id: "ligo", title: "How to hear two black holes collide", outfit: "jungle",
  build(R) {
    R.actor("einstein", { outfit: "rival", mustache: "#e8e8e8" });
    // ---- far away: two black holes
    const sp = R.set("space", spaceEnv()); const C = V(0, 6.6, -11);
    const hole = (r: number) => grp(noInk(sph(r, new THREE.MeshBasicMaterial({ color: "#000000", fog: false }), 24)), noInk(sph(r * 1.06, new THREE.MeshBasicMaterial({ color: "#3a2a4a", fog: false, side: THREE.BackSide }), 24)), noInk(torus(r * 1.5, r * 0.12, glowMat("#ffb060", 2.2), 48)), noInk(torus(r * 1.08, r * 0.04, glowMat("#fff2c0", 2.6), 48)));
    const b1 = sp.add(hole(0.62), 0, 0, 0), b2 = sp.add(hole(0.52), 0, 0, 0), big = sp.add(hole(0.95), C.x, C.y, C.z); [b1, b2, big].forEach((h) => { h.children[2].rotation.x = 1.25; });
    const gw = new Rings(sp.group, 5, "#9fd0ff", 1.5, 0.035, true); gw.g.position.copy(C); const flash = sp.add(glowBall("#ffffff", 0.01, 0, 60, 10), C.x, C.y, C.z + 0.5);
    const proton = sp.add(grp(noInk(sph(2.2, glowMat("#ff5a4a", 1.2), 32))), 0, 6.4, -9); const tickM = sp.add(noInk(box(0.05, 0.5, 0.05, glowMat("#ffe14d", 3))), 2.26, 6.4, -8.9);
    /** k: 0 wide orbit -> 1 touching */
    const orbit = (T: number, k: number) => { const r = lerp(2.3, 0.55, k), a = T * lerp(1.6, 16, k * k); b1.position.set(C.x + r * Math.cos(a), C.y + 0.25 * r * Math.sin(a), C.z + r * Math.sin(a) * 0.5); b2.position.set(C.x - r * Math.cos(a), C.y - 0.25 * r * Math.sin(a), C.z - r * Math.sin(a) * 0.5); };
    sp.reset = () => { b1.visible = b2.visible = true; big.visible = false; gw.set(-1); flash.visible = false; flash.light.intensity = 0; proton.visible = tickM.visible = false; };
    // ---- the observatory
    const site = R.set("site", makeEnv({ sky: "day", ground: "dirt", groundColor: "#9a8a68", hills: true, clouds: 5 }));
    const conc = mat("#e8e8e4", { rough: 0.9 }); site.add(grp(block(4.4, 2.8, 4.4, mat("#e4e4e0")), at(block(2.4, 1.6, 2.4, mat("#3a6a9a")), 0, 2.8, 0)), 2, 0, -9);
    site.add(at(box(1.0, 1.0, 60, conc), 2, 0.5, -41)); site.add(at(box(60, 1.0, 1.0, conc), 34, 0.5, -9)); site.add(block(2.4, 2, 2.4, mat("#e4e4e0")), 2, 0, -70); site.add(block(2.4, 2, 2.4, mat("#e4e4e0")), 63, 0, -9);
    const medal = site.add(grp(noInk(cyl(0.34, 0.34, 0.05, glowMat("#ffd24a", 2), 24)), at(box(0.14, 0.55, 0.02, mat("#2a4a9a")), 0, 0.45, 0)), 0, 2.5, -2.4); (medal.children[0] as THREE.Mesh).rotation.x = Math.PI / 2; site.reset = () => { medal.visible = false; };
    // ---- the idea, seen from above
    const be = R.set("bench", makeEnv({ sky: "indoorDark", ground: "none", dust: false, exposure: 1.15 }));
    be.add(noInk(at(box(9, 0.1, 13, new THREE.MeshBasicMaterial({ color: "#10182a" })), 0, -0.2, -7)));
    const B = V(0, 0.2, -5), d1 = V(-0.6, 0, -0.8), d2 = V(0.6, 0, -0.8), L = 4.6, S = B.clone().addScaledVector(d2, -2.7), D = B.clone().addScaledVector(d1, -2.7);
    const yaw = (d: THREE.Vector3) => Math.atan2(d.x, d.z);
    const lasBox = be.add(block(0.7, 0.5, 1.1, mat("#c8302a")), S.x, 0, S.z, yaw(d2)); const det = be.add(block(0.8, 0.5, 0.8, mat("#3a3a44")), D.x, 0, D.z, yaw(d1)); const detGlow = be.add(glowBall("#ff5a4a", 0.2, 0, 8, 3), D.x, 0.7, D.z);
    const bs = be.add(noInk(box(1.5, 0.6, 0.06, new THREE.MeshPhysicalMaterial({ color: "#9fe0ff", transparent: true, opacity: 0.45, roughness: 0.1 }))), B.x, 0.3, B.z);
    const tubes = [d1, d2].map((d) => { const t = noInk(box(0.5, 0.08, 1, new THREE.MeshBasicMaterial({ color: "#2a3a5a" }))); t.rotation.y = yaw(d); be.group.add(t); return t; });
    const mirrors = [d1, d2].map((d) => be.add(block(1.1, 0.7, 0.18, mat("#7ac8ff", { metal: 0.8, rough: 0.15 })), 0, 0, 0, yaw(d)));
    const beams = [0, 1, 2, 3].map(() => new Laser(be.group, "#ff4a3a", 0.05, 4));
    const wave = new Rings(be.group, 4, "#9fd0ff", 1.5, 0.05); wave.g.position.set(0, 0.25, -13);
    const tags = [be.add(flatTag("LASER"), S.x - 0.2, 0.3, S.z + 1.1), be.add(flatTag("DETECTOR", 2.2), D.x + 0.2, 0.3, D.z + 1.1), be.add(flatTag("MIRROR", 1.8, "#9fd8ff"), -2.0, 0.3, -9.6), be.add(flatTag("MIRROR", 1.8, "#9fd8ff"), 2.0, 0.3, -9.6), be.add(flatTag("4 km", 1.6, "#ffe14d"), -2.3, 0.3, -6.4)];
    void tags; void lasBox; void det;
    /** s: stretch of arm 1 (and squeeze of arm 2); k: how far the light has travelled 0..3; light: brightness at the detector */
    const optics = (s: number, k: number, light: number) => { const m1 = B.clone().addScaledVector(d1, L + s), m2 = B.clone().addScaledVector(d2, L - s); [m1, m2].forEach((m, i) => { mirrors[i].position.set(m.x, 0, m.z); const len = L + (i ? -s : s); tubes[i].scale.z = len; tubes[i].position.set(B.x + (i ? d2 : d1).x * len / 2, 0.05, B.z + (i ? d2 : d1).z * len / 2); });
      beams[0].set(S, B, k); beams[1].set(B, m1, k - 1); beams[2].set(B, m2, k - 1); beams[3].set(B, D, k > 2 ? (k - 2) * light : 0); detGlow.visible = k > 2.5 && light > 0.08; detGlow.light.intensity = detGlow.visible ? 10 * light : 0; detGlow.halo.scale.setScalar(0.3 + 2.2 * light); };
    be.reset = () => { optics(0, 0, 0); wave.set(-1); tags[1].visible = true; };
    const TOP = cam.push([0, 13.5, -4.6], [0, 12.6, -4.9], [0, 0, -7.1], undefined, 46);
    // ---- two sites, one country
    const mp = R.set("map", spaceEnv());
    const usa = canvasTex(512, 384, (g) => { g.clearRect(0, 0, 512, 384); const P = [[0.05, 0.12], [0.3, 0.1], [0.55, 0.12], [0.62, 0.2], [0.7, 0.24], [0.78, 0.2], [0.9, 0.1], [0.94, 0.2], [0.87, 0.36], [0.82, 0.52], [0.8, 0.66], [0.85, 0.9], [0.77, 0.72], [0.66, 0.71], [0.56, 0.75], [0.48, 0.88], [0.4, 0.71], [0.3, 0.65], [0.16, 0.6], [0.06, 0.4], [0.03, 0.22]]; g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x * 512, y * 384) : g.moveTo(x * 512, y * 384))); g.closePath(); g.fillStyle = "#1f3a5a"; g.fill(); g.strokeStyle = "#7ac8ff"; g.lineWidth = 5; g.lineJoin = "round"; g.stroke(); });
    const MW = 5.6, MH = 4.2, MC = V(0, 6.6, -9); mp.add(noInk(plane(MW, MH, new THREE.MeshBasicMaterial({ map: usa, transparent: true, fog: false, depthWrite: false }))), MC.x, MC.y, MC.z);
    const on = (x: number, y: number) => V(MC.x + (x - 0.5) * MW, MC.y + (0.5 - y) * MH, MC.z + 0.1); const HAN = on(0.13, 0.18), LIV = on(0.6, 0.72);
    const dots = [HAN, LIV].map((p) => mp.add(glowBall("#ffe14d", 0.11, 0, 6, 0.7), p.x, p.y, p.z)); const link = new Laser(mp.group, "#ffe14d", 0.02, 2); const front = mp.add(noInk(box(9, 0.07, 0.02, glowMat("#9fd0ff", 2.4))), 0, 0, MC.z + 0.15); front.rotation.z = -0.72;
    mp.reset = () => { link.set(HAN, LIV, 0); front.visible = false; dots.forEach((d) => { d.halo.scale.setScalar(0.7); d.light.intensity = 0; }); };

    R.label("einstein", "ALBERT EINSTEIN", "1916");
    R.label("ligo", "LIGO", "two arms, 4 km each");
    R.label("cancel", "DARKNESS");
    R.label("tiny", "1/1000 OF A PROTON", undefined, { style: "big" });
    R.label("two", "3,000 km APART");
    R.label("catch", "14 SEPTEMBER 2015");
    R.label("source", "1.4 BILLION LIGHT YEARS AWAY");
    R.label("power", "50× ALL THE STARS", undefined, { style: "big" });
    R.label("end", "NOBEL PRIZE", "2017");

    const SPACE = view.low(6.4, 10.5, -11, 46);
    R.shot("hook", "space", { cam: SPACE, hero: (c) => ({ sx: -0.64, sd: 6.4, look: 0.5, arm: 0.8, expr: c.t < 2.2 ? "whisper" : "wow" }), act: (c) => { orbit(c.T, 0.25 + 0.5 * smooth(c.t / 6)); gw.set(c.t, 7, 2.2, 0.5, 0.6, true); } });
    R.shot("einstein", "space", { cam: view.two(1, 3.4, 10, -6, 46), hero: null, cast: (c) => [{ who: "einstein", sx: -0.5, sd: 5.6, look: 0.5, expr: c.u > 0.7 ? "skeptic" : "idea", arm: 0.7 }], act: (c) => { orbit(c.T, 0.3); gw.set(c.t, 7, 2.4, 0.6, 0.5, true); } });
    R.shot("why", "space", { cam: cam.push([0.5, 2.4, 9.5], [0.5, 2.6, 12], [0, 6, -11], undefined, 44), hero: { sx: -0.6, sd: 6, look: 0.4, expr: "sad" }, act: (c) => { orbit(c.T, 0.3); gw.set(c.t, 9, 3.4, 0.9, 0.25, true); } });
    R.shot("ligo", "site", { cam: cam.push([-9, 7, 7], [-15, 19, 13], [10, 0, -18], [12, 0, -20], 50), hero: null });
    R.shot("laser", "bench", { cam: TOP, hero: null, act: (c) => optics(0, Math.min(2.999, c.t * 0.55), 0) });
    R.shot("cancel", "bench", { cam: TOP, hero: null, act: () => optics(0, 3, 0) });
    R.shot("wave", "bench", { cam: TOP, hero: null, act: (c) => { wave.set(c.t, 16, 2.6, 0.7, 0.7, true); const s = 0.55 * Math.sin(c.T * 4.2) * smooth(c.t / 1.2); optics(s, 3, Math.abs(s) * 1.7); } });
    R.shot("flicker", "bench", { cam: cam.push([D.x + 0.8, 4.4, D.z + 3.6], [D.x + 0.5, 3.4, D.z + 2.6], [D.x, 0.4, D.z], undefined, 40), hero: null, act: (c) => { tags[1].visible = false; const s = 0.55 * Math.sin(c.T * 4.2); optics(s, 3, Math.abs(s) * 1.7); } });
    R.shot("tiny", "space", { cam: view.low(6.3, 10, -9, 46), hero: { sx: -0.64, sd: 6.4, look: 0.5, arm: 0.6, expr: "shock" }, act: (c) => { b1.visible = b2.visible = false; proton.visible = tickM.visible = true; proton.scale.setScalar(1 + 0.012 * Math.sin(c.T * 8)); tickM.visible = Math.sin(c.T * 9) > -0.3; } });
    R.shot("two", "map", { cam: view.low(6.4, 10, -9, 46), hero: { sx: -0.64, sd: 6.4, look: 0.5, arm: 0.7, expr: "smile" }, act: (c) => { link.set(HAN, LIV, smooth((c.t - 3.4) / 1.2)); dots.forEach((d, i) => d.halo.scale.setScalar(0.7 + 0.7 * pulse(c.t, 2.2 + (1 - i) * 1.1, 0.1, 0.2, 0.5))); } });
    R.shot("catch", "map", { cam: view.low(6.4, 10, -9, 46), hero: (c) => ({ sx: -0.64, sd: 6.4, look: 0.5, expr: c.t > 4.4 ? "wow" : "focus" }), act: (c) => { const u = smooth((c.t - 3.6) / 3.2); front.visible = c.t > 3.6 && u < 1; const p = on(lerp(0.95, -0.05, u), lerp(1.05, -0.1, u)); front.position.set(p.x, p.y, MC.z + 0.15); dots.forEach((d, i) => { const hit = i ? 0.33 : 0.84, k = pulse(u, hit, 0.02, 0.05, 0.25); d.halo.scale.setScalar(0.7 + 1.8 * k); d.light.intensity = 6 * k; }); } });
    R.shot("source", "space", { cam: SPACE, hero: { sx: -0.64, sd: 6.4, look: 0.5, expr: "wow", arm: 0.6 }, act: (c) => { const k = smooth(c.t / 5.2), done = c.t > 5.2; orbit(c.T, 0.3 + 0.7 * k); b1.visible = b2.visible = !done; big.visible = done; flash.visible = true; const f = pulse(c.t, 5.2, 0.12, 0.3, 1.6); flash.light.intensity = 500 * f; flash.halo.scale.setScalar(0.1 + 9 * f); gw.set(c.t - 5.2, 9, 2.0, 0.35, 0.9, true); }, shake: (c) => 0.08 * pulse(c.t, 5.2, 0.1, 0.3, 1.2) });
    R.shot("power", "space", { cam: cam.push([0.4, 2.4, 10], [0.4, 2.6, 13], [0, 6.4, -11], undefined, 46), hero: null, act: (c) => { b1.visible = b2.visible = false; big.visible = true; flash.visible = true; const f = 0.5 + 0.5 * pulse(c.t, 0, 0.4, 2.5, 3); flash.light.intensity = 160 * f; flash.halo.scale.setScalar(4.5 * f); gw.set(c.t, 10, 2.4, 0.5, 0.8, true); } });
    R.shot("end", "site", { cam: view.two(-1, 2.2, 9.5, -6), hero: (c) => ({ sx: 0.6, sd: 5.2, look: -0.5, expr: c.u > 0.7 ? "proud" : "smile", arm: 0.5 }), act: (c) => { medal.visible = c.u > 0.6; medal.rotation.y = c.T * 2; } });
    void hash; void view;
  },
};
