// The Voyager Golden Record, and Voyager 1 reaching one light-day from Earth (18 November 2026).
import * as THREE from "three";
import { ReelDef, makeEnv, room, cam, view, V, mat, glowMat, box, block, cyl, sph, torus, bar, at, grp, noInk, pulse, hash, smooth, lerp, glowBall, table, Rings, Laser, spaceEnv, canvasTex, plane, rocket, fx } from "../kit";

const icon = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, size = 1.2) => noInk(plane(size, size * h / w, new THREE.MeshBasicMaterial({ map: canvasTex(w, h, (g) => { g.clearRect(0, 0, w, h); g.lineCap = "round"; g.lineJoin = "round"; draw(g); }), transparent: true, fog: false, side: THREE.DoubleSide })));
const chip = (text: string, col = "#ffe14d") => icon(384, 96, (g) => { g.fillStyle = "rgba(10,14,30,0.85)"; g.beginPath(); g.roundRect(4, 8, 376, 80, 40); g.fill(); g.strokeStyle = col; g.lineWidth = 5; g.stroke(); g.font = "900 50px sans-serif"; g.fillStyle = col; g.textAlign = "center"; g.fillText(text, 192, 66); }, 2.0);

function probe() {
  const white = mat("#f2f2ee", { rough: 0.5, double: true }), dark = mat("#3a3a40", { metal: 0.5, rough: 0.5 }), gold = mat("#e8b840", { metal: 0.9, rough: 0.25 });
  const d = new THREE.Mesh(new THREE.SphereGeometry(2.1, 28, 10, 0, Math.PI * 2, 0, 0.72), white); d.rotation.x = -Math.PI / 2; d.position.z = -1.9; d.castShadow = true;
  const g = grp(d, at(cyl(0.85, 0.85, 0.5, mat("#c8c8cc", { metal: 0.5, rough: 0.4 }), 10), 0, 0, -0.5), at(cyl(0.06, 0.06, 1.3, dark, 8), 0, 0, 0.5));
  (g.children[1] as THREE.Mesh).rotation.x = Math.PI / 2; (g.children[2] as THREE.Mesh).rotation.x = Math.PI / 2;
  g.add(bar(V(-0.7, -0.3, -0.5), V(-2.6, -1.5, -0.9), 0.05, dark)); for (let i = 0; i < 3; i++) g.add(at(cyl(0.2, 0.2, 0.5, dark, 10), -2.0 - i * 0.42, -1.12 - i * 0.26, -0.82)); g.children.slice(-3).forEach((m) => (m.rotation.z = 1.0));
  g.add(bar(V(0.7, 0.2, -0.5), V(2.7, 1.0, -0.7), 0.05, dark), at(box(0.6, 0.5, 0.5, mat("#d8d8d8", { metal: 0.4 })), 2.9, 1.1, -0.7), bar(V(0.4, -0.6, -0.5), V(2.2, -4.4, -1.2), 0.03, mat("#b8b8b8", { metal: 0.6 })));
  const rec = at(cyl(0.36, 0.36, 0.05, gold, 28), 0.3, -0.25, -0.22); rec.rotation.x = Math.PI / 2; g.add(rec, at(noInk(torus(0.37, 0.02, glowMat("#ffd24a", 1.4), 28)), 0.3, -0.25, -0.19));
  return g;
}

export const voyager: ReelDef = {
  id: "voyager", title: "The golden record is now one light day away", outfit: "keeper",
  build(R) {
    R.actor("sagan", { outfit: "rival" });
    // ---- interstellar space
    const deep = R.set("deep", spaceEnv());
    const pr = deep.add(probe(), 0.6, 5.6, -9, 0, 0.8); const earth = deep.add(glowBall("#7ab8ff", 0.14, 0, 20, 3), -2.6, 2.6, -30); const sun = deep.add(glowBall("#fff2c0", 0.2, 0, 20, 5), -2.2, 2.9, -30);
    const radio = new Laser(deep.group, "#7ab8ff", 0.04, 3); const far = deep.add(glowBall("#ffb0a0", 0.3, 0, 30, 5), 3, 9.5, -40);
    deep.reset = (T) => { pr.position.set(0.6, 5.6, -9); pr.rotation.set(0.25, -0.5 + 0.1 * Math.sin(T * 0.3), 0.12); pr.scale.setScalar(0.8); radio.set(V(0, 0, 0), V(0, 0, 0), 0); far.visible = false; earth.visible = sun.visible = true; };
    // ---- 1977
    const pad = R.set("pad", makeEnv({ sky: "day", ground: "concrete", hills: true, clouds: 6 }));
    const rk = pad.add(rocket(11), 0, 0.4, -14); pad.add(grp(block(5, 0.4, 5, mat("#8a8a88")), at(block(0.7, 12, 0.7, mat("#a03a2a", { metal: 0.3 })), -2.6, 0, 0), at(box(2.2, 0.25, 0.5, mat("#a03a2a")), -1.5, 8, 0)), 0, 0, -14);
    const smoke = fx.smoke(pad, 0, 0.3, -14, { spread: 4.5, height: 5, rise: 0.5, count: 420, opacity: 0.42, color: "#f2efe8" });
    pad.reset = () => { rk.position.y = 0.4; rk.flame.visible = false; rk.light.intensity = 0; smoke.mesh.visible = false; };
    // ---- Sagan's team
    const st = R.set("studio", makeEnv({ sky: "indoor" })); room(st, { w: 12, d: 12, h: 5.5, wall: "#b8a890", windows: 2, floorColor: "#9a7450" }); st.add(table(2.6, 1.2, 0.95, "#6a4630"), 0.4, 0, -3.4);
    const mini = st.add(cyl(0.55, 0.55, 0.04, mat("#e8b840", { metal: 0.9, rough: 0.25 }), 32), 0.4, 1.5, -3.4); mini.rotation.x = Math.PI / 2 - 0.3; const miniGlow = st.add(glowBall("#ffd890", 0.01, 2, 6, 1), 0.4, 1.6, -3.0);
    void miniGlow;
    // ---- the record itself
    const rs = R.set("rec", spaceEnv());
    const grooves = canvasTex(512, 512, (g) => { g.fillStyle = "#d8a838"; g.fillRect(0, 0, 512, 512); for (let r = 250; r > 70; r -= 3) { g.strokeStyle = r % 9 === 1 ? "#f8e08a" : r % 2 ? "#c89428" : "#e8bc50"; g.lineWidth = 1.6; g.beginPath(); g.arc(256, 256, r, 0, 7); g.stroke(); } g.fillStyle = "#f0d070"; g.beginPath(); g.arc(256, 256, 70, 0, 7); g.fill(); g.fillStyle = "#3a2a10"; g.font = "bold 17px sans-serif"; g.textAlign = "center"; g.fillText("THE SOUNDS OF EARTH", 256, 232); g.fillText("UNITED STATES OF AMERICA", 256, 290); g.fillStyle = "#101010"; g.beginPath(); g.arc(256, 256, 9, 0, 7); g.fill(); g.fillStyle = "#b88820"; g.fillRect(250, 12, 12, 40); });
    const coverT = canvasTex(512, 512, (g) => { g.fillStyle = "#e0b040"; g.fillRect(0, 0, 512, 512); g.strokeStyle = "#5a3a08"; g.fillStyle = "#5a3a08"; g.lineWidth = 3; g.beginPath(); g.arc(150, 140, 78, 0, 7); g.stroke(); g.beginPath(); g.arc(150, 140, 22, 0, 7); g.stroke(); g.beginPath(); g.arc(362, 140, 70, 0, 7); g.stroke(); g.fillRect(292, 136, 140, 8);
      for (let i = 0; i < 14; i++) { const a = -2.3 + i * 0.36 + 0.2 * hash(i, 1), L = 70 + 130 * hash(i, 2); g.beginPath(); g.moveTo(170, 370); g.lineTo(170 + Math.cos(a) * L, 370 + Math.sin(a) * L); g.stroke(); for (let k = 0; k < 8; k++) g.fillRect(170 + Math.cos(a) * (L - 6 - k * 5) - 1, 370 + Math.sin(a) * (L - 6 - k * 5) - (k % 2 ? 4 : 1), 2, k % 2 ? 8 : 3); }
      g.beginPath(); g.arc(380, 400, 26, 0, 7); g.stroke(); g.beginPath(); g.arc(440, 400, 26, 0, 7); g.stroke(); g.fillRect(406, 398, 8, 4); for (let i = 0; i < 20; i++) g.fillRect(60 + i * 11, 248, i % 3 ? 3 : 7, 10); });
    const gold = mat("#e8b840", { metal: 0.9, rough: 0.25 }); const disc = new THREE.Group(); const rim = cyl(2.3, 2.3, 0.1, gold, 48); rim.rotation.x = Math.PI / 2; const face = noInk(new THREE.Mesh(new THREE.CircleGeometry(2.26, 48), mat("#ffffff", { map: grooves, metal: 0.7, rough: 0.35 }))); face.position.z = 0.06; const back = noInk(new THREE.Mesh(new THREE.CircleGeometry(2.26, 48), mat("#ffffff", { map: coverT, metal: 0.7, rough: 0.35 }))); back.position.z = -0.06; back.rotation.y = Math.PI; disc.add(rim, face, back); rs.add(disc, 0, 6.3, -8);
    const needle = grp(at(box(0.08, 1.7, 0.08, mat("#d8d8d8", { metal: 0.6 })), 0, 0.85, 0), at(box(0.22, 0.3, 0.16, mat("#3a3a3a")), 0, 0, 0)); needle.position.set(1.5, 6.5, -7.8); needle.rotation.z = 0.5; rs.group.add(needle);
    const hellos = ["HELLO", "BONJOUR", "HOLA", "NAMASTE", "SALAAM", "NI HAO", "SHALOM", "KONNICHIWA"].map((t, i) => rs.add(chip(t, ["#ffe14d", "#7ad8ff", "#ff9a7a", "#a8f08a"][i % 4]), 0, 0, 0));
    const wave = icon(256, 128, (g) => { g.strokeStyle = "#7ad8ff"; g.lineWidth = 9; for (let k = 0; k < 3; k++) { g.beginPath(); for (let x = 12; x < 246; x += 4) g.lineTo(x, 34 + k * 30 + 12 * Math.sin(x * 0.07 + k)); g.stroke(); } }, 1.7);
    const bolt = icon(128, 160, (g) => { g.fillStyle = "#ffe14d"; g.beginPath(); g.moveTo(78, 6); g.lineTo(24, 88); g.lineTo(60, 88); g.lineTo(42, 154); g.lineTo(106, 62); g.lineTo(68, 62); g.closePath(); g.fill(); }, 1.2);
    const feet = icon(160, 160, (g) => { g.fillStyle = "#ffffff"; for (const [x, y, r] of [[50, 110, -0.3], [108, 54, -0.3]] as const) { g.save(); g.translate(x, y); g.rotate(r); g.beginPath(); g.ellipse(0, 0, 20, 34, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(0, -46, 15, 10, 0, 0, 7); g.fill(); g.restore(); } }, 1.4);
    const whale = icon(256, 128, (g) => { g.fillStyle = "#9fc8e8"; g.beginPath(); g.ellipse(112, 70, 96, 38, -0.05, 0, 7); g.fill(); g.beginPath(); g.moveTo(196, 66); g.lineTo(250, 22); g.lineTo(240, 70); g.lineTo(250, 112); g.closePath(); g.fill(); g.fillStyle = "#0a1a2a"; g.beginPath(); g.arc(52, 62, 5, 0, 7); g.fill(); g.fillStyle = "#e8f4ff"; g.fillRect(40, 86, 110, 8); }, 2.3);
    const sounds = [wave, bolt, feet, whale].map((o) => rs.add(o, 0, 0, 0));
    const notes = [0, 1, 2, 3, 4, 5].map((i) => rs.add(icon(96, 128, (g) => { const c = ["#ffe14d", "#ff9a7a", "#7ad8ff"][i % 3]; g.fillStyle = c; g.strokeStyle = c; g.lineWidth = 9; g.beginPath(); g.ellipse(34, 100, 22, 16, -0.4, 0, 7); g.fill(); g.beginPath(); g.moveTo(53, 98); g.lineTo(53, 14); g.lineTo(88, 30); g.stroke(); }, 0.7), 0, 0, 0));
    const pics = Array.from({ length: 12 }, (_, i) => rs.add(icon(128, 96, (g) => { g.fillStyle = ["#2a5a9a", "#3a8a5a", "#b86a3a", "#6a4a9a"][i % 4]; g.fillRect(4, 4, 120, 88); g.fillStyle = "#ffe9a8"; g.beginPath(); g.arc(30 + 60 * hash(i, 1), 30, 12, 0, 7); g.fill(); g.fillStyle = "rgba(255,255,255,0.75)"; g.beginPath(); g.moveTo(10, 88); g.lineTo(50 + 30 * hash(i, 2), 40); g.lineTo(118, 88); g.fill(); g.strokeStyle = "#ffffff"; g.lineWidth = 5; g.strokeRect(4, 4, 120, 88); }, 0.9), 0, 0, 0));
    const eegT = canvasTex(512, 128, (g) => { g.clearRect(0, 0, 512, 128); g.strokeStyle = "#a8f08a"; g.lineWidth = 5; g.beginPath(); for (let x = 0; x <= 512; x += 2) g.lineTo(x, 64 + 26 * Math.sin(x * 2 * Math.PI / 128) * Math.sin(x * 2 * Math.PI / 512 * 3) + 14 * Math.sin(x * 2 * Math.PI / 32)); g.stroke(); }); eegT.wrapS = THREE.RepeatWrapping;
    const eeg = rs.add(noInk(plane(5.2, 1.3, new THREE.MeshBasicMaterial({ map: eegT, transparent: true, fog: false }))), 0, 9.4, -7.9);
    const uran = rs.add(glowBall("#a8ff8a", 0.09, 0, 8, 4), 0, 0, 0); const tick = new Rings(rs.group, 3, "#a8ff8a", 1.6, 0.025, true);
    const all = [...hellos, ...sounds, ...notes, ...pics, eeg];
    rs.reset = (T) => { all.forEach((o) => (o.visible = false)); disc.rotation.set(0, 0, 0); disc.position.set(0, 6.3, -8); disc.scale.setScalar(1); face.rotation.z = -T * 1.1; needle.visible = false; uran.visible = false; uran.light.intensity = 0; tick.set(-1); };
    const fan = (list: THREE.Object3D[], t: number, r0 = 2.9, stagger = 0.4, spin = 0.25) => list.forEach((o, i) => { const k = smooth((t - 0.3 - i * stagger) / 0.6); o.visible = k > 0.01; const a = -Math.PI / 2 - 1.15 + (i / Math.max(1, list.length - 1)) * 2.3 + spin * Math.sin(t * 0.7 + i), r = r0 * k * (0.9 + 0.12 * (i % 2)); o.position.set(-Math.cos(a) * r * 0.62, 6.3 - Math.sin(a) * r * 1.15 + 0.12 * Math.sin(t * 2 + i), -7.6); o.scale.setScalar(0.3 + 0.7 * k); });

    R.label("hook", "18 NOVEMBER 2026", "Voyager 1");
    R.label("far", "ONE LIGHT DAY", "25.9 billion km", { style: "big" });
    R.label("launch", "1977");
    R.label("sagan", "CARL SAGAN");
    R.label("disc", "THE GOLDEN RECORD");
    R.label("hello", "55 LANGUAGES");
    R.label("music", "BACH · BEETHOVEN · CHUCK BERRY");
    R.label("images", "116 IMAGES");
    R.label("brain", "ANN DRUYAN", "one hour of brain waves");
    R.label("cover", "A MAP OF 14 PULSARS");
    R.label("clock", "URANIUM CLOCK");
    R.label("star", "40,000 YEARS", undefined, { style: "big" });

    const REC = view.low(6.3, 9.6, -8, 46);
    R.shot("hook", "deep", { cam: view.low(5.4, 9.5, -9, 46), hero: { sx: -0.64, sd: 6.2, look: 0.5, arm: 0.9, expr: "wow" } });
    R.shot("far", "deep", { cam: cam.push([2.6, 4.2, 2], [3.2, 4.6, 4], [-0.6, 6.6, -14], undefined, 50), hero: null, act: (c) => { const k = (c.t * 0.45) % 1; radio.set(V(-2.6, 2.6, -30), V(0.6, 5.4, -9.6), k); radio.r = 0.035; } });
    R.shot("launch", "pad", { cam: view.low(7, 13, -14, 50), hero: { sx: -0.62, sd: 6.6, look: 0.4, expr: "grin" }, act: (c) => { const k = Math.max(0, c.t - 1.2); rk.flame.visible = smoke.mesh.visible = c.t > 0.8; rk.light.intensity = c.t > 0.8 ? 90 : 0; rk.flame.scale.set(1, 0.8 + 0.3 * Math.sin(c.T * 40), 1); rk.position.y = 0.4 + 0.3 * k * k; }, shake: () => 0.05 });
    R.shot("sagan", "studio", { cam: view.two(1, 1.9, 9, -3.4), hero: null, cast: (c) => [{ who: "sagan", sx: -0.52, sd: 5.2, look: 0.6, expr: c.u > 0.6 ? "idea" : "smile", arm: 0.7 }], act: (c) => { mini.rotation.z = c.T * 0.8; } });
    R.shot("disc", "rec", { cam: cam.push([0.6, 3.4, 3.2], [0.2, 4.2, 0.6], [0, 6.3, -8], undefined, 44), hero: null, act: () => { needle.visible = true; } });
    R.shot("hello", "rec", { cam: REC, hero: { sx: -0.66, sd: 6.6, look: 0.5, expr: "smile", arm: 0.6 }, act: (c) => fan(hellos, c.t, 3.3, 0.3) });
    R.shot("sounds", "rec", { cam: REC, hero: { sx: -0.66, sd: 6.6, look: 0.5, expr: "wow" }, act: (c) => fan(sounds, c.t, 3.1, 1.25) });
    R.shot("music", "rec", { cam: REC, hero: (c) => ({ sx: -0.66, sd: 6.6, look: 0.5, expr: "laugh", tap: Math.abs(Math.sin(c.T * 6)) }), act: (c) => { fan(notes, c.t, 3.2, 0.5, 0.6); disc.scale.setScalar(1 + 0.03 * Math.sin(c.T * 12)); } });
    R.shot("images", "rec", { cam: REC, hero: null, act: (c) => pics.forEach((o, i) => { const k = smooth((c.t - i * 0.22) / 0.7); o.visible = k > 0.01 && k < 0.99; const a = i * 0.9; o.position.set(lerp(Math.cos(a) * 3.2, 0, k), lerp(6.3 + Math.sin(a) * 4.4, 6.3, k), -7.4); o.scale.setScalar(1.2 - 0.9 * k); }) });
    R.shot("brain", "rec", { cam: REC, hero: { sx: -0.66, sd: 6.6, look: 0.5, expr: "whisper" }, act: (c) => { eeg.visible = true; eegT.offset.x = c.T * 0.35; } });
    R.shot("cover", "rec", { cam: cam.push([0.4, 4.6, 0.8], [0.1, 5.2, -1.4], [0, 6.3, -8], undefined, 44), hero: null, act: (c) => { disc.rotation.y = Math.PI * smooth(c.t / 1.2); face.rotation.z = 0; } });
    R.shot("clock", "rec", { cam: cam.push([0.8, 6.5, -2.6], [1.0, 6.9, -4.0], [0.9, 7.0, -8], undefined, 40), hero: null, act: (c) => { disc.rotation.y = Math.PI; uran.visible = true; uran.position.set(1.25, 7.3, -7.9); uran.light.intensity = 1.2 + 0.8 * Math.sin(c.T * 6); tick.g.position.set(1.25, 7.3, -7.88); tick.set(c.t, 0.5, 1.0, 1.0, 0.8, true); }, cInf: 6 });
    R.shot("star", "deep", { cam: view.low(6.4, 12, -12, 48), hero: { sx: -0.64, sd: 6.6, look: 0.5, expr: "focus" }, act: (c) => { far.visible = true; far.light.intensity = 30; pr.position.set(lerp(-1.4, 1.2, c.u), lerp(4.8, 6.4, c.u), lerp(-9, -15, c.u)); pr.scale.setScalar(0.6); pr.rotation.y = 2.6; earth.visible = sun.visible = false; } });
    R.shot("end", "deep", { cam: view.talk(1.6, 3), hero: (c) => ({ sx: 0, sd: 3.9, look: 0, expr: c.u > 0.6 ? "smile" : "whisper", arm: 0.4 }), act: (c) => { pr.position.set(1.6, 6.2 + 0.3 * c.u, -12 - 6 * c.u); pr.scale.setScalar(0.5); } });
    void sph; void pulse;
  },
};
