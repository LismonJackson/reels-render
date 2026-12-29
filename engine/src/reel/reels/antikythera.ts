// The Antikythera mechanism: a geared astronomical calculator from a shipwreck of about 70-60 BC.
import * as THREE from "three";
import { ReelDef, makeEnv, room, cam, view, V, mat, glowMat, box, block, cyl, sph, cone, torus, bar, at, grp, noInk, pulse, hash, smooth, lerp, glowBall, table, underwater, canvasTex, plane, rock, fish } from "../kit";

const BRONZE = "#b8863a", GREEN = "#5a8a78";
/** a toothed wheel facing +z */
function gear(r: number, teeth: number, color = BRONZE) {
  const m = mat(color, { metal: 0.75, rough: 0.4 }), g = new THREE.Group(), rim = torus(r * 0.86, r * 0.1, m, 36); g.add(rim);
  for (let i = 0; i < teeth; i++) { const a = (i / teeth) * Math.PI * 2, t = box(r * 0.2, (2 * Math.PI * r) / teeth * 0.5, r * 0.14 + 0.03, m); t.position.set(Math.cos(a) * r, Math.sin(a) * r, 0); t.rotation.z = a; g.add(t); }
  for (let i = 0; i < 4; i++) { const s = box(r * 1.7, r * 0.12, 0.05, m); s.rotation.z = (i * Math.PI) / 4; g.add(s); }
  g.add(cyl(r * 0.16, r * 0.16, 0.16, mat("#6a4a20", { metal: 0.7 }), 12)); (g.children[g.children.length - 1] as THREE.Mesh).rotation.x = Math.PI / 2;
  return g;
}
const dial = (draw: (g: CanvasRenderingContext2D) => void, size: number) => noInk(new THREE.Mesh(new THREE.CircleGeometry(size, 48), mat("#ffffff", { map: canvasTex(512, 512, (g) => { g.fillStyle = "#c89a48"; g.fillRect(0, 0, 512, 512); g.strokeStyle = "#4a2e08"; g.fillStyle = "#4a2e08"; g.lineWidth = 4; draw(g); }), metal: 0.5, rough: 0.5 })));

export const antikythera: ReelDef = {
  id: "antikythera", title: "The 2,000 year old computer", outfit: "jungle",
  build(R) {
    R.actor("stais", { outfit: "rival", mustache: "#3a2a20" });
    const crowd = R.extras(4);
    // ---- the wreck, 45 m down
    const sea = R.set("sea", underwater({ far: 30 }));
    for (let i = 0; i < 7; i++) { const rib = torus(2.6, 0.13, mat("#4a3a2a", { rough: 1 }), 20); rib.scale.set(1, 0.7, 1); rib.rotation.y = Math.PI / 2; sea.add(rib, -2.2 + 0.3 * hash(i, 1), 0.2, -5 - i * 1.6); }
    sea.add(at(box(0.5, 0.4, 13, mat("#3a2c20", { rough: 1 })), -2.2, 0.2, -10)); for (let i = 0; i < 9; i++) { const a = grp(at(sph(0.32, mat("#b8744a", { rough: 0.9 }), 12), 0, 0, 0), at(cyl(0.1, 0.14, 0.5, mat("#b8744a"), 10), 0, 0.42, 0)); a.rotation.z = 1.2 + hash(i, 2); sea.add(a, -4 + 6.5 * hash(i, 3), 0.3, -4 - 8 * hash(i, 4), i); }
    sea.add(grp(at(cyl(0.16, 0.2, 1.6, mat(GREEN, { metal: 0.5, rough: 0.6 }), 10), 0, 0.8, 0), at(sph(0.26, mat(GREEN, { metal: 0.5, rough: 0.6 }), 12), 0, 1.75, 0)), 2.4, 0, -8, 0.3).rotation.z = 0.5;
    for (let i = 0; i < 6; i++) sea.add(rock(1 + hash(i, 5), "#5a7a80", i), -5 + 10 * hash(i, 6), 0, -9 - 6 * hash(i, 7));
    const lump = sea.add(rock(0.9, "#6a8a70", 3), 0.9, 0.1, -4.6); const glint = sea.add(glowBall("#ffe9a8", 0.03, 0, 6, 1.2), 0.9, 0.55, -4.4); const shoal = Array.from({ length: 7 }, (_, i) => sea.add(fish(0.4, ["#f0a040", "#e8e0a0", "#7ac8d8"][i % 3]), 0, 0, 0));
    sea.reset = (T) => { lump.position.set(0.9, 0.1, -4.6); glint.light.intensity = 1 + 0.8 * Math.sin(T * 3); shoal.forEach((f, i) => { const a = T * 0.35 + i * 0.9; f.position.set(4.5 * Math.cos(a), 3.4 + 0.5 * Math.sin(a * 2 + i), -10 + 2.4 * Math.sin(a)); f.rotation.y = -a - Math.PI / 2; f.tail.rotation.y = 0.5 * Math.sin(T * 9 + i); }); };
    // ---- the museum in Athens
    const mu = R.set("museum", makeEnv({ sky: "indoor" })); room(mu, { w: 13, d: 12, h: 6, wall: "#d8cdb8", windows: 2, floorColor: "#b0a088" });
    for (const x of [-3.4, 3.6]) mu.add(grp(block(1, 1.3, 1, mat("#e8e4dc")), at(cyl(0.22, 0.3, 0.8, mat(GREEN, { metal: 0.5 }), 12), 0, 1.3, 0), at(sph(0.34, mat(GREEN, { metal: 0.5 }), 14), 0, 2.4, 0)), x, 0, -5.2);
    mu.add(table(2.2, 1.1, 1.0, "#6a4630"), 0.6, 0, -3.6); const piece = mu.add(grp(rock(0.8, "#6a8a70", 5)), 0.6, 1.0, -3.6); const pg = gear(0.26, 22, "#5a7a4a"); pg.position.set(0.05, 0.42, 0.28); pg.rotation.x = -0.5; piece.add(pg); const pglint = mu.add(glowBall("#ffe9a8", 0.02, 0, 5, 0.8), 0.66, 1.5, -3.2);
    const glass = mu.add(grp(noInk(box(2.4, 1.3, 1.2, new THREE.MeshPhysicalMaterial({ color: "#cfe8f0", transparent: true, opacity: 0.18, roughness: 0.05 }))), at(block(2.6, 0.12, 1.4, mat("#3a3a40")), 0, -0.72, 0)), 0.6, 1.72, -3.6);
    mu.reset = () => { pg.visible = false; pglint.light.intensity = 0; glass.visible = false; };
    // ---- the machine, rebuilt
    const me = R.set("mech", makeEnv({ sky: "indoorDark", ground: "planks", groundColor: "#3a2a20", dust: "#ffd9a0", exposure: 1.25 }));
    const M = new THREE.Group(); me.add(M, 0, 4.0, -7); const wood = mat("#6a4426", { rough: 0.85 });
    for (const x of [-1.75, 1.75]) M.add(at(box(0.16, 5.2, 1.3, wood), x, 0, 0)); for (const y of [-2.6, 2.6]) M.add(at(box(3.66, 0.16, 1.3, wood), 0, y, 0)); M.add(at(box(3.5, 5.2, 0.08, mat("#4a2e18", { rough: 0.9 })), 0, 0, -0.1));
    const G: [THREE.Group, number][] = []; const put = (r: number, n: number, x: number, y: number, z: number, speed: number) => { const g = gear(r, n); g.position.set(x, y, z); M.add(g); G.push([g, speed]); };
    put(1.15, 36, 0, -0.9, 0.2, 1); put(0.5, 16, 1.05, 0.38, 0.2, -2.3); put(0.36, 12, -1.15, 0.05, 0.2, -3.2); put(0.62, 20, -0.75, 1.0, 0.32, 1.85); put(0.3, 10, 0.25, 1.05, 0.2, -3.8); put(0.42, 14, 0.95, -1.95, 0.32, -2.7); put(0.3, 10, -1.1, -1.9, 0.32, 3.8);
    const front = new THREE.Group(); front.position.set(0, 1.0, 0.56); M.add(front); front.add(noInk(torus(1.45, 0.07, mat("#d8a850", { metal: 0.7, rough: 0.35 }), 60))); for (let i = 0; i < 12; i++) front.add(at(box(0.05, 0.22, 0.03, mat("#4a2e08")), 1.3 * Math.cos(i * 0.5236), 1.3 * Math.sin(i * 0.5236), 0)); front.children.slice(-12).forEach((t, i) => (t.rotation.z = i * 0.5236 + Math.PI / 2));
    const sunP = grp(at(box(0.05, 1.25, 0.03, mat("#f0c040", { metal: 0.8 })), 0, 0.62, 0), at(noInk(sph(0.11, glowMat("#ffd24a", 2), 12)), 0, 1.25, 0)), moonP = grp(at(box(0.04, 1.0, 0.03, mat("#d8d8e0", { metal: 0.8 })), 0, 0.5, 0.04), at(sph(0.09, mat("#f0f0f4"), 12), 0, 1.0, 0.04)); front.add(sunP, moonP);
    const phase = grp(new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14, 0, Math.PI), mat("#f4f4f0")), new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14, Math.PI, Math.PI), mat("#16161a"))); phase.position.set(0, 0, 0.1); front.add(phase);
    const crank = grp(at(cyl(0.07, 0.07, 0.6, mat("#3a2a1a", { metal: 0.6 }), 8), 0.3, 0, 0), at(box(0.08, 0.6, 0.08, mat("#3a2a1a", { metal: 0.6 })), 0.6, 0.3, 0), at(cyl(0.07, 0.07, 0.4, mat("#8a5a30"), 8), 0.8, 0.6, 0)); (crank.children[0] as THREE.Mesh).rotation.z = Math.PI / 2; (crank.children[2] as THREE.Mesh).rotation.z = Math.PI / 2; crank.position.set(1.83, -0.9, 0.2); M.add(crank);
    const spiral = (turns: number) => (g: CanvasRenderingContext2D) => { g.beginPath(); for (let a = 0; a < turns * 6.283; a += 0.05) { const r = 60 + (a / (turns * 6.283)) * 180; g.lineTo(256 + r * Math.cos(a), 256 + r * Math.sin(a)); } g.stroke(); for (let i = 0; i < 44; i++) { const a = i * 0.6, r = 70 + (i / 44) * 165; g.fillRect(256 + r * Math.cos(a) - 2, 256 + r * Math.sin(a) - 2, 5, 5); } };
    const backA = dial(spiral(5), 1.3), backB = dial(spiral(4), 1.3); backA.position.set(0, 1.25, -0.16); backA.rotation.y = Math.PI; backB.position.set(0, -1.3, -0.16); backB.rotation.y = Math.PI; M.add(backA, backB);
    const ptrA = at(box(0.05, 1.2, 0.03, mat("#2a1a08")), 0, 0.55, 0), ptrB = at(box(0.05, 1.2, 0.03, mat("#2a1a08")), 0, 0.55, 0); const hA = grp(ptrA), hB = grp(ptrB); hA.position.set(0, 1.25, -0.2); hB.position.set(0, -1.3, -0.2); M.add(hA, hB);
    const games = dial((g) => { g.beginPath(); g.arc(256, 256, 236, 0, 7); g.stroke(); g.beginPath(); g.moveTo(256, 20); g.lineTo(256, 492); g.moveTo(20, 256); g.lineTo(492, 256); g.stroke(); g.font = "bold 44px serif"; g.textAlign = "center"; ["OLYMPIA", "NEMEA", "ISTHMIA", "PYTHIA"].forEach((t, i) => { g.save(); g.translate(256, 256); g.rotate(i * Math.PI / 2 + Math.PI / 4); g.fillText(t, 0, -120); g.restore(); }); }, 0.55); games.position.set(0.75, 1.9, -0.2); games.rotation.y = Math.PI; M.add(games); const hG = grp(at(box(0.04, 0.5, 0.03, mat("#2a1a08")), 0, 0.22, 0)); hG.position.set(0.75, 1.9, -0.24); M.add(hG);
    const skySun = me.add(glowBall("#ffd24a", 0.34, 0, 30, 4), 0, 0, 0), skyMoon = me.add(sph(0.3, mat("#e8e8f0", { rough: 0.9 }), 20), 0, 0, 0), shadowMoon = me.add(noInk(sph(0.36, new THREE.MeshBasicMaterial({ color: "#050508", fog: false }), 20)), 0, 0, 0);
    const scan = noInk(box(3.9, 0.07, 1.5, glowMat("#7affc8", 2.2))); M.add(scan); const scanL = glowBall("#7affc8", 0.01, 0, 6, 1); M.add(scanL);
    let day = 0; // the date the crank has wound to
    me.reset = (T) => { M.rotation.set(0, 0, 0); M.position.set(0, 4.0, -7); day = T * 0.5; [skySun, skyMoon, shadowMoon, scan].forEach((o) => (o.visible = false)); skySun.light.intensity = 0; scanL.light.intensity = 0; M.traverse((o) => { const mm = (o as THREE.Mesh).material as THREE.MeshStandardMaterial; if (mm && mm.emissive && (o as THREE.Mesh).userData.x) { mm.emissiveIntensity = 0; } }); };
    const run = (speed = 1) => { const d = day * speed; G.forEach(([g, s]) => (g.rotation.z = d * s)); crank.rotation.x = d * 2; sunP.rotation.z = -d * 0.25; moonP.rotation.z = -d * 0.25 * 13.37 * 0.2; phase.rotation.y = d * 0.6; hA.rotation.z = d * 0.2; hB.rotation.z = d * 0.16; hG.rotation.z = d * 0.1; };

    R.label("hook", "ANTIKYTHERA, GREECE", "1901");
    R.label("divers", "45 m DOWN");
    R.label("gear", "A GEAR WHEEL", "17 May 1902");
    R.label("box", "30+ BRONZE GEARS");
    R.label("eclipse", "ECLIPSE PREDICTOR");
    R.label("games", "THE OLYMPIC DIAL");
    R.label("xray", "X RAY SCANS", "2005");
    R.label("lost", "1,000+ YEARS AHEAD", undefined, { style: "big" });
    R.label("end", "NATIONAL ARCHAEOLOGICAL MUSEUM", "Athens");

    const FRONT = view.low(4.4, 9.6, -7, 46);
    R.shot("hook", "sea", { cam: cam.push([0.6, 1.4, 3.2], [0.8, 1.2, 0.4], [0.9, 0.9, -4.6], [0.9, 2.2, -4.6], 44), hero: null, act: (c) => { const u = smooth((c.t - 3) / 4); lump.position.y = 0.1 + 3.2 * u; lump.rotation.y = c.T * 0.4; glint.position.y = 0.55 + 3.2 * u; crowd.put({ x: 0.2, y: 0.4 + 3.2 * u + 0.1 * Math.sin(c.T * 2), z: -4.9, outfit: 3, mode: "stand", expr: "nervous", look: 1, wave: 0.8, tilt: 10 }); }, focus: [0.9, 1.5, -4.6], cInf: 14 });
    R.shot("divers", "sea", { cam: view.wide(2.4, 13, 2.2, -8, 48), hero: { sx: -0.66, sd: 5.8, look: 0.5, expr: "wow", arm: 0.6 }, act: (c) => { for (let i = 0; i < 3; i++) crowd.put({ x: 0.6 + i * 1.5, y: 1.2 + i * 0.7 + 0.25 * Math.sin(c.T * 1.4 + i), z: -6 - i * 1.6, outfit: i * 2 + 1, mode: "stroll", phase: c.T * 0.7 + i, expr: "neutral", tilt: 24, look: -1 }); } });
    R.shot("lump", "museum", { cam: view.two(1, 2.0, 9.4, -4.4), hero: { sx: -0.66, sd: 5.4, look: 0.6, expr: "deadpan", arm: 0.5 }, act: (c) => { for (let i = 0; i < 2; i++) crowd.put({ x: 2.6 + i * 1.0, z: -4.6, outfit: i * 2, mode: "stand", expr: "grin", look: 1, wave: i ? undefined : 0.6 }); void c; } });
    R.shot("gear", "museum", { cam: cam.push([2.0, 2.5, 0.6], [1.5, 2.1, -0.9], [0.62, 1.45, -3.4], undefined, 38), hero: null, cast: (c) => [{ who: "stais", sx: -0.72, sd: 3.9, look: 0.8, expr: c.t > 3.4 ? "shock" : "focus" }], act: (c) => { pg.visible = true; pglint.light.intensity = 2 * pulse(c.t, 3.4, 0.2, 0.3, 1.2); pg.rotation.z = 0.2 * Math.sin(c.T); }, focus: [0.62, 1.45, -3.4], cInf: 6 });
    R.shot("box", "mech", { cam: cam.orbit([0, 4.0, -7], 9.6, -30, 24, 0.6, 46), hero: null, act: () => run(0.6) });
    R.shot("crank", "mech", { cam: cam.push([3.6, 3.6, -3.2], [3.0, 3.4, -4.0], [1.3, 3.1, -6.8], undefined, 42), hero: null, act: () => run(1.6), focus: [1.8, 3.1, -6.8], cInf: 8 });
    R.shot("sky", "mech", { cam: FRONT, hero: { sx: -0.66, sd: 6.4, look: 0.5, expr: "idea", arm: 0.8 }, act: (c) => { run(1.2); skySun.visible = skyMoon.visible = true; skySun.light.intensity = 20; const a = sunP.rotation.z + Math.PI / 2, b = moonP.rotation.z + Math.PI / 2; skySun.position.set(2.5 * Math.cos(a), 8.8 + 1.1 * Math.sin(a), -9); skyMoon.position.set(2.5 * Math.cos(b), 8.8 + 1.1 * Math.sin(b), -8.6); void c; } });
    R.shot("moon", "mech", { cam: cam.push([0.6, 5.0, -4.6], [0.3, 5.0, -5.3], [0, 5.0, -6.4], undefined, 36), hero: null, act: () => run(1.2), focus: [0, 5, -6.4], cInf: 6 });
    R.shot("eclipse", "mech", { cam: FRONT, hero: { sx: -0.66, sd: 6.4, look: 0.5, expr: "wow" }, act: (c) => { M.rotation.y = Math.PI; run(1.4); skySun.visible = shadowMoon.visible = true; skySun.light.intensity = 30 * (1 - 0.9 * pulse(c.t, 2.6, 1.2, 0.6, 1.2)); skySun.position.set(0, 8.9, -9); shadowMoon.position.set(lerp(-1.4, 1.4, smooth((c.t - 1.4) / 4.4)), 8.9, -8.8); } });
    R.shot("games", "mech", { cam: cam.push([-1.4, 5.9, -4.2], [-1.0, 5.9, -5.0], [-0.75, 5.9, -7], undefined, 36), hero: null, act: () => { M.rotation.y = Math.PI; run(3); }, focus: [-0.75, 5.9, -7], cInf: 6 });
    R.shot("xray", "mech", { cam: FRONT, hero: { sx: -0.66, sd: 6.4, look: 0.5, expr: "focus" }, act: (c) => { run(0.5); scan.visible = true; const y = 2.5 - 5 * ((c.t * 0.45) % 1); scan.position.set(0, y, 0.2); scanL.position.set(0, y, 0.9); scanL.light.intensity = 26; } });
    R.shot("lost", "mech", { cam: cam.orbit([0, 4.0, -7], 10.5, 18, -14, 1.2, 46, 13.5), hero: null, act: () => run(0.25) });
    R.shot("who", "museum", { cam: view.talk(1.6, -1), hero: (c) => ({ sx: 0, sd: 3.8, look: 0, expr: c.u > 0.5 ? "confused" : "whisper", arm: 0.4 }), act: () => { pg.visible = true; glass.visible = true; } });
    R.shot("end", "museum", { cam: view.on([0.6, 1.6, -3.6], 5.4, 1.9, -0.5, 42), hero: (c) => ({ sx: 0.6, sd: 4.2, look: -0.6, expr: c.u > 0.7 ? "smile" : "proud", arm: 0.6 }), act: () => { pg.visible = true; glass.visible = true; } });
    void cone; void bar; void block;
  },
};
