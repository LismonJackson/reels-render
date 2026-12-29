// Why GPS needs relativity: -7 us/day (speed) + 45 us/day (gravity) = +38 us/day, about 11 km of error a day.
import * as THREE from "three";
import { ReelDef, makeEnv, room, avenue, cam, view, V, mat, glowMat, box, block, cyl, sph, torus, at, grp, noInk, pulse, hash, smooth, lerp, glowBall, table, Rings, Laser, spaceEnv, canvasTex, plane, satellite, globe, paintEarth } from "../kit";

/** a clock face (facing +z) with one hand */
function clock(r: number, rim: string) {
  const face = canvasTex(256, 256, (g) => { g.fillStyle = "#f4f2ea"; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.fillStyle = "#1a1a1a"; for (let i = 0; i < 12; i++) { g.save(); g.translate(128, 128); g.rotate(i * Math.PI / 6); g.fillRect(-3, -118, 6, i % 3 ? 14 : 26); g.restore(); } });
  const hand = grp(at(noInk(box(r * 0.07, r * 0.82, 0.03, new THREE.MeshBasicMaterial({ color: "#d8302a" }))), 0, r * 0.36, 0.06)), g = grp(noInk(new THREE.Mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshBasicMaterial({ map: face, fog: false }))), noInk(torus(r, r * 0.08, glowMat(rim, 1.4), 48)), hand, at(noInk(sph(r * 0.07, new THREE.MeshBasicMaterial({ color: "#1a1a1a" }), 10)), 0, 0, 0.07));
  return Object.assign(g, { hand });
}

export const gps: ReelDef = {
  id: "gps", title: "Your phone needs Einstein to find you", outfit: "jungle",
  build(R) {
    R.actor("einstein", { outfit: "rival", mustache: "#e8e8e8" }); R.actor("eng", { outfit: "mason", glasses: true });
    // ---- the street and the phone
    const st = R.set("street", makeEnv({ sky: "day", ground: "asphalt", clouds: 5 })); avenue(st, { half: 6, maxH: 9, seed: 4 });
    const mapT = canvasTex(256, 512, (g) => { g.fillStyle = "#e8eef0"; g.fillRect(0, 0, 256, 512); g.fillStyle = "#cfe6c8"; g.fillRect(150, 60, 90, 120); g.fillStyle = "#a8d4f0"; g.fillRect(0, 380, 256, 132); g.strokeStyle = "#ffffff"; g.lineWidth = 16; for (const x of [50, 128, 206]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 380); g.stroke(); } for (const y of [60, 180, 300]) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); } g.strokeStyle = "#f6c84a"; g.lineWidth = 9; g.beginPath(); g.moveTo(128, 300); g.lineTo(128, 180); g.lineTo(206, 180); g.lineTo(206, 40); g.stroke(); });
    const phone = st.add(grp(box(2.5, 4.9, 0.2, mat("#16161c", { rough: 0.3 })), at(noInk(plane(2.2, 4.4, new THREE.MeshBasicMaterial({ map: mapT, fog: false }))), 0, 0, 0.11)), 0.5, 5.0, -6); const dot = glowBall("#2a7aff", 0.11, 0, 4, 0.5); phone.add(dot); const dotRing = noInk(torus(0.2, 0.025, glowMat("#2a7aff", 1.6), 24)); phone.add(dotRing);
    const placeDot = (x: number, y: number) => { dot.position.set(x, y, 0.16); dotRing.position.set(x, y, 0.15); };
    st.reset = (T) => { phone.rotation.set(0, -0.12, 0.03 * Math.sin(T * 0.8)); placeDot(0, -0.38); dotRing.scale.setScalar(1 + 0.4 * ((T * 0.8) % 1)); };
    // ---- orbit
    const or = R.set("orbit", spaceEnv()); const EC = V(0, 6.4, -11), earth = or.add(globe(2.3, paintEarth), EC.x, EC.y, EC.z);
    const sats = Array.from({ length: 6 }, (_, i) => { const s = or.add(satellite(0.42), 0, 0, 0); return { s, tilt: [0.5, -0.6, 1.2, -1.1, 0.15, 0.9][i], ph: i * 1.05, r: 4.3 }; });
    sats.forEach((o) => { const ring = noInk(torus(o.r, 0.012, glowMat("#58a8ff", 0.8), 80)); ring.rotation.x = Math.PI / 2; const h = grp(ring); h.rotation.z = o.tilt; or.add(h, EC.x, EC.y, EC.z); });
    const rays = [0, 1, 2, 3].map(() => new Laser(or.group, "#ffe14d", 0.025, 2.5)); const me = or.add(glowBall("#2a7aff", 0.09, 0, 5, 1), EC.x - 0.5, EC.y + 0.6, EC.z + 2.18);
    const speed = Array.from({ length: 8 }, (_, i) => or.add(noInk(box(1.4 + hash(i, 1), 0.03, 0.03, glowMat("#ffffff", 1.5))), 0, 0, 0));
    const big = or.add(satellite(1.5), 0, 6.6, -8);
    const satPos = (o: typeof sats[0], T: number) => { const a = T * 0.5 + o.ph, x = o.r * Math.cos(a), z = o.r * Math.sin(a); return V(EC.x + x * Math.cos(o.tilt), EC.y + x * Math.sin(o.tilt), EC.z + z); };
    or.reset = (T) => { earth.rotation.y = T * 0.15; earth.visible = true; sats.forEach((o) => { o.s.visible = true; o.s.position.copy(satPos(o, T)); o.s.rotation.y = T * 0.3; }); rays.forEach((r) => r.set(V(0, 0, 0), V(0, 0, 0), 0)); me.visible = false; speed.forEach((s) => (s.visible = false)); big.visible = false; };
    // ---- two clocks
    const ck = R.set("clocks", spaceEnv());
    const cS = ck.add(clock(1.4, "#ffe14d"), 0.4, 7.7, -9), cG = ck.add(clock(1.4, "#58c8ff"), 0.4, 4.2, -9); ck.add(satellite(0.5), -1.9, 8.8, -9); ck.add(globe(0.5, paintEarth), -1.9, 5.3, -9);
    const tick = (T: number, rate: number) => { cG.hand.rotation.z = -T * 2; cS.hand.rotation.z = -T * 2 * rate; };
    ck.reset = (T) => tick(T, 1);
    // ---- the factory
    const fa = R.set("factory", makeEnv({ sky: "indoor" })); room(fa, { w: 13, d: 12, h: 6, wall: "#c8d0d4", windows: 2, floorColor: "#9aa0a4" }); fa.add(table(3, 1.4, 1.0, "#5a6470"), 0.8, 0, -4); const built = fa.add(satellite(0.9), 0.8, 2.0, -4); const fc = fa.add(clock(0.7, "#ffe14d"), 0.8, 4.1, -4);
    fa.reset = (T) => { built.rotation.y = 0.4; fc.hand.rotation.z = -T * 1.4; };

    R.label("how", "ABOUT 30 SATELLITES");
    R.label("phone", "4 SIGNALS = 1 POSITION");
    R.label("light", "1 µs = 300 m", undefined, { style: "big" });
    R.label("fast", "SPEED: −7 µs A DAY", "moving clocks tick slower");
    R.label("high", "HEIGHT: +45 µs A DAY", "weaker gravity, faster clocks");
    R.label("net", "+38 µs A DAY", undefined, { style: "big" });
    R.label("drift", "11 km A DAY", undefined, { style: "big" });
    R.label("fix", "BUILT TO RUN SLOW");
    R.label("orbit", "PERFECT TIME");

    const PH = view.low(4.8, 9.4, -6, 46), ORB = view.low(6.2, 11, -11, 46), CK = view.low(6.6, 10, -9, 46);
    R.shot("hook", "street", { cam: PH, hero: (c) => ({ sx: -0.66, sd: 6, look: 0.5, arm: 0.8, expr: c.t > 3 ? "shock" : "smile" }), act: (c) => { const u = smooth((c.t - 2.2) / 4); placeDot(lerp(0, 0.95, u), lerp(-0.38, 1.9, u)); } });
    R.shot("how", "orbit", { cam: ORB, hero: { sx: -0.64, sd: 6.6, look: 0.5, expr: "smile", arm: 0.7 } });
    R.shot("phone", "orbit", { cam: cam.push([0.6, 5.2, 0.5], [0.3, 5.6, -1.5], [EC.x, EC.y + 0.2, EC.z], undefined, 44), hero: null, act: (c) => { me.visible = true; const p = V(EC.x - 0.5, EC.y + 0.6, EC.z + 2.18); [...sats].sort((a, b) => satPos(b, c.T).z - satPos(a, c.T).z).slice(0, 4).forEach((o, i) => rays[i].set(satPos(o, c.T), p, smooth((c.t - 0.6 - i * 0.5) / 0.5))); } });
    R.shot("light", "orbit", { cam: ORB, hero: { sx: -0.64, sd: 6.6, look: 0.5, expr: "focus", arm: 0.6 }, act: (c) => { me.visible = true; const p = V(EC.x - 0.5, EC.y + 0.6, EC.z + 2.18); rays[0].set(satPos(sats[2], c.T), p, (c.t * 1.3) % 1); } });
    R.shot("fast", "orbit", { cam: view.low(6.6, 8.5, -8, 44), hero: { sx: -0.66, sd: 6, look: 0.5, expr: "idea" }, act: (c) => { earth.visible = false; sats.forEach((o) => (o.s.visible = false)); big.visible = true; big.position.set(0.5 + 0.1 * Math.sin(c.T * 3), 6.6, -8); big.rotation.set(0.2, 0.6, 0.1); speed.forEach((s, i) => { s.visible = true; s.position.set(4 - ((c.T * (7 + 3 * hash(i, 2)) + i * 1.7) % 8), 5.2 + 2.9 * hash(i, 3), -8.6 - hash(i, 4)); }); } });
    R.shot("high", "orbit", { cam: cam.push([0.4, 3.0, 6], [0.4, 3.4, 9], [EC.x, EC.y, EC.z], undefined, 46), hero: null, act: (c) => { const o = sats[0]; rays[0].set(satPos(o, c.T), EC, 1); rays[0].r = 0.012; } });
    R.shot("net", "clocks", { cam: CK, hero: { sx: -0.66, sd: 6.6, look: 0.5, expr: "idea", arm: 0.8 }, act: (c) => tick(c.T, 1.12) });
    R.shot("tiny", "clocks", { cam: view.talk(1.6, 3), hero: { sx: 0, sd: 3.9, look: 0, expr: "skeptic", arm: 0.3 }, act: (c) => tick(c.T, 1.12) });
    R.shot("drift", "street", { cam: PH, hero: (c) => ({ sx: -0.66, sd: 6, look: 0.5, arm: 0.6, expr: c.u > 0.5 ? "panic" : "confused" }), act: (c) => { const u = smooth(c.t / 6); placeDot(lerp(0, -0.85, u) + 0.05 * Math.sin(c.T * 3), lerp(-0.38, -1.95, u)); } });
    R.shot("fix", "factory", { cam: view.two(1, 2.4, 9.5, -4), hero: null, cast: (c) => [{ who: "eng", sx: -0.56, sd: 5.4, look: 0.6, expr: c.u > 0.5 ? "smug" : "focus", arm: 0.9, tap: Math.abs(Math.sin(c.T * 5)) }], act: (c) => { fc.hand.rotation.z = -c.T * 1.4 * (1 - 0.3 * smooth(c.t / 3)); } });
    R.shot("orbit", "clocks", { cam: CK, hero: { sx: -0.66, sd: 6.6, look: 0.5, expr: "proud" }, act: (c) => tick(c.T, 1) });
    R.shot("proof", "orbit", { cam: view.two(1, 3.4, 10, -6, 46), hero: null, cast: (c) => [{ who: "einstein", sx: -0.5, sd: 5.6, look: 0.5, expr: c.u > 0.5 ? "smug" : "smile", pose: "crossedArms" }] });
    R.shot("end", "street", { cam: view.talk(1.6, -1), hero: (c) => ({ sx: 0, sd: 3.8, look: 0, expr: c.u > 0.8 ? "grin" : "smile", arm: 0.5 }) });
    void block; void cyl; void pulse; void Rings; void view;
  },
};
