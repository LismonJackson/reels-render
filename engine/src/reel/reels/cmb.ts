// Holmdel, New Jersey, 1964: Penzias and Wilson, a horn antenna, some pigeons and the cosmic microwave background.
import * as THREE from "three";
import { ReelDef, makeEnv, room, cam, view, V, mat, glowMat, box, block, cyl, sph, torus, post3, bar, at, grp, noInk, pulse, hash, smooth, lerp, tree, glowBall, table, Rings, bird, spaceEnv, canvasTex, plane, house, globe, paintEarth } from "../kit";

export const cmb: ReelDef = {
  id: "cmb", title: "The pigeons and the Big Bang", outfit: "jungle",
  build(R) {
    R.actor("penzias", { outfit: "rival", glasses: true });
    R.actor("wilson", { outfit: "mason", glasses: true, mustache: "#6a5a4a" });
    const crowd = R.extras(6);
    // ---- Crawford Hill and the horn
    const hill = R.set("hill", makeEnv({ sky: "day", ground: "grass", hills: true, clouds: 6 }));
    for (let i = 0; i < 8; i++) hill.add(tree(5 + 3 * hash(i, 1), i % 2 ? "round" : "pine", undefined, i), -20 + i * 5.6, 0, -24 - 3 * hash(i, 2));
    const white = mat("#eeeeea", { rough: 0.6, double: true });
    const horn = new THREE.Group(); horn.position.set(0, 0, -11);
    const flare = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 0.5, 7, 4, 1, true).rotateY(Math.PI / 4), white); flare.castShadow = true; flare.rotation.z = Math.PI / 2 - 0.25; flare.position.set(-0.6, 4.6, 0); horn.add(flare);
    horn.add(at(block(2.2, 2.2, 2.2, mat("#d8d8d4")), 3.6, 2.6, 0), at(torus(2.6, 0.16, mat("#9a9a98", { metal: 0.5 }), 40), 0.6, 4.0, 0), ...[-1, 1].map((z) => at(block(0.3, 4, 0.3, mat("#9a9a98", { metal: 0.5 })), 0.6, 0, z * 2.8)), at(block(7, 0.4, 6.4, mat("#b8b0a0")), 0.6, 0, 0));
    (horn.children[2] as THREE.Mesh).rotation.y = Math.PI / 2; hill.group.add(horn); horn.rotation.y = 0.5;
    const MOUTH = V(-3.2, 5.5, -9.4);
    const pigeons = [0, 1, 2].map((i) => hill.add(bird("pigeon"), 0, 0, 0, 0, 2.6));
    const hiss = new Rings(hill.group, 5, "#ffd9a0", 1.3, 0.03, true); hiss.g.position.set(MOUTH.x - 1, MOUTH.y + 0.6, MOUTH.z + 0.6); hiss.g.rotation.y = -0.6;
    const medal = hill.add(grp(noInk(cyl(0.3, 0.3, 0.05, glowMat("#ffd24a", 2), 24)), at(box(0.12, 0.5, 0.02, mat("#2a4a9a")), 0, 0.4, 0)), 0, 2.4, -2.5); (medal.children[0] as THREE.Mesh).rotation.x = Math.PI / 2;
    /** pigeons: "nest" in the horn mouth, "fly" away, "perch" on top */
    const birds = (T: number, mode: "nest" | "fly" | "perch" | "off") => pigeons.forEach((p, i) => {
      p.visible = mode !== "off"; p.wings.forEach((w, j) => (w.rotation.x = mode === "fly" ? (j ? -1 : 1) * 0.9 * Math.sin(T * 20 + i) : 0)); p.legs.forEach((l) => (l.rotation.z = 0));
      if (mode === "nest") { p.position.set(MOUTH.x + 0.5 + i * 0.5, MOUTH.y - 2.3, MOUTH.z + 0.2 - i * 0.3); p.rotation.y = 1.2 + i; p.neck.rotation.z = -0.25 + 0.2 * Math.sin(T * 3 + i); }
      else if (mode === "fly") { const a = T * 1.5 + i * 2; p.position.set(MOUTH.x + Math.cos(a) * (3 + i), MOUTH.y + 2 + i + Math.sin(a * 1.3), MOUTH.z + 3 + Math.sin(a) * 3); p.rotation.y = -a; }
      else if (mode === "perch") { p.position.set(-1.4 + i * 0.9, 7.6 - i * 0.25, -10.4); p.rotation.y = 1.5; p.neck.rotation.z = -0.25 + 0.15 * Math.sin(T * 2 + i); }
    });
    hill.reset = (T) => { birds(T, "off"); hiss.set(-1); medal.visible = false; horn.rotation.y = 0.5; };
    // ---- Princeton
    const pr = R.set("princeton", makeEnv({ sky: "indoor" }));
    room(pr, { w: 13, d: 13, h: 5.5, wall: "#c8c8b8", windows: 2, floorColor: "#b89868" });
    const bb = canvasTex(512, 320, (g) => { g.fillStyle = "#24443a"; g.fillRect(0, 0, 512, 320); g.strokeStyle = "#f0f0e8"; g.lineWidth = 4; for (let i = 1; i < 6; i++) { g.beginPath(); g.arc(120, 160, i * 22, 0, 7); g.stroke(); } g.fillStyle = "#fff2a8"; g.beginPath(); g.arc(120, 160, 9, 0, 7); g.fill(); g.beginPath(); for (let x = 270; x < 480; x += 3) g.lineTo(x, 160 + (10 + (x - 270) * 0.18) * Math.sin((x - 270) * (0.22 - (x - 270) * 0.0006))); g.stroke(); g.beginPath(); g.moveTo(250, 250); g.lineTo(490, 250); g.moveTo(480, 242); g.lineTo(490, 250); g.lineTo(480, 258); g.stroke(); });
    pr.add(grp(block(6.4, 3.8, 0.14, mat("#6a4a30")), at(plane(6, 3.4, mat("#ffffff", { map: bb, rough: 0.9 })), 0, 1.9, 0.08)), 0, 1.0, -6.1); pr.add(table(2.6, 1.2, 0.95, "#6a4630"), 2.6, 0, -2.6);
    const phone = pr.add(grp(block(0.4, 0.14, 0.3, mat("#1a1a1a")), at(box(0.46, 0.08, 0.1, mat("#1a1a1a")), 0, 0.2, 0), at(sph(0.07, mat("#1a1a1a"), 8), -0.2, 0.2, 0), at(sph(0.07, mat("#1a1a1a"), 8), 0.2, 0.2, 0)), 2.6, 0.98, -2.5);
    // ---- the sky
    const sp = R.set("sky", spaceEnv());
    const map = canvasTex(512, 256, (g) => { g.clearRect(0, 0, 512, 256); g.save(); g.beginPath(); g.ellipse(256, 128, 250, 124, 0, 0, 7); g.clip(); g.fillStyle = "#2a4aa8"; g.fillRect(0, 0, 512, 256); for (let i = 0; i < 900; i++) { g.fillStyle = ["#e86a2a", "#f0c040", "#3a8ad8", "#1a2a8a", "#58b8d8"][Math.floor(hash(i, 3) * 5)]; g.globalAlpha = 0.55; g.beginPath(); g.arc(hash(i, 4) * 512, hash(i, 5) * 256, 3 + 9 * hash(i, 6), 0, 7); g.fill(); } g.restore(); });
    const oval = noInk(plane(15, 7.5, new THREE.MeshBasicMaterial({ map, transparent: true, fog: false }))); sp.add(oval, 0, 7.2, -16);
    const bang = sp.add(glowBall("#fff2d0", 0.2, 0, 60, 6), 0, 7.2, -15.5); const earth = sp.add(globe(1.3, paintEarth), 3, 3.4, -7);
    sp.reset = (T) => { oval.visible = true; bang.visible = false; bang.light.intensity = 0; earth.visible = false; earth.rotation.y = T * 0.3; };

    R.label("who", "HOLMDEL, NEW JERSEY", "1964");
    R.label("rule", "FROM EVERY DIRECTION", "day and night");
    R.label("check", "−269 °C");
    R.label("dicke", "PRINCETON");
    R.label("what", "THE OLDEST LIGHT", "nearly 13.8 billion years old");
    R.label("temp", "2.7 K", "above absolute zero", { style: "big" });
    R.label("nobel", "NOBEL PRIZE", "1978");

    const HORN = cam.push([1.4, 1.9, 11], [0.6, 2.2, 9], [0, 4.4, -11], undefined, 48);
    const two = (c: { t: number }, e1: Parameters<typeof R.shot>[2]["hero"] extends infer _ ? string : never, e2: string) => [{ who: "penzias", sx: 0.2, sd: 6.2, look: -0.5, expr: e1 as never }, { who: "wilson", sx: 0.72, sd: 6.6, look: -0.6, expr: e2 as never }];
    R.shot("hook", "hill", { cam: HORN, hero: { sx: -0.62, sd: 5.6, look: 0.6, arm: 0.9, expr: "wow" }, act: (c) => { birds(c.T, c.t > 3 ? "fly" : "nest"); hiss.set(c.t, 5, 2.4, 0.5, 0.6, true); } });
    R.shot("who", "hill", { cam: view.wide(4.4, 15, 2.4, -11, 48), hero: null, cast: (c) => two(c, "proud", "smile"), act: (c) => { horn.rotation.y = 0.5 + 0.4 * Math.sin(c.T * 0.3); } });
    R.shot("hiss", "hill", { cam: HORN, hero: { sx: -0.62, sd: 5.6, look: 0.6, expr: "confused" }, act: (c) => { horn.rotation.y = 0.5 + 0.9 * Math.sin(c.T * 0.5); hiss.set(c.t, 5, 2.2, 0.45, 0.7, true); } });
    R.shot("rule", "sky", { cam: view.low(6.5, 10, -16, 50), hero: { sx: -0.6, sd: 6.6, look: 0.5, expr: "skeptic", arm: 0.6 }, act: (c) => { oval.visible = false; earth.visible = true; void c; } });
    R.shot("check", "hill", { cam: view.on([3.9, 2.8, -9.4], 7, 2.2, -0.4, 44), hero: null, cast: (c) => [{ who: "penzias", sx: -0.6, sd: 5, look: 0.6, expr: "focus", arm: 0.7 }, { who: "wilson", sx: -0.1, sd: 5.6, look: 0.5, expr: c.u > 0.6 ? "deadpan" : "focus" }], act: (c) => hiss.set(c.t, 5, 2.2, 0.45, 0.5, true) });
    R.shot("pigeon", "hill", { cam: cam.push([-4.4, 3.6, -3.4], [-4.0, 3.5, -4.6], [MOUTH.x + 0.9, MOUTH.y - 2.0, MOUTH.z], undefined, 40), hero: null, act: (c) => birds(c.T, "nest"), focus: [MOUTH.x + 0.9, MOUTH.y - 2, MOUTH.z], cInf: 8 });
    R.shot("clean", "hill", { cam: HORN, hero: null, cast: (c) => [{ who: "penzias", sx: -0.55, sd: 6, look: 0.4, expr: "cringe", arm: 0.9, tap: Math.abs(Math.sin(c.T * 6)) }, { who: "wilson", sx: 0.5, sd: 6.2, look: -0.4, expr: "laugh" }], act: (c) => birds(c.T, "fly") });
    R.shot("still", "hill", { cam: view.two(1, 3.6, 10, -11, 46), hero: null, cast: (c) => two(c, "deadpan", "deadpan"), act: (c) => hiss.set(c.t, 5, 2.2, 0.45, 0.8, true) });
    R.shot("call", "princeton", { cam: view.on([2.6, 1.2, -2.5], 4.6, 1.6, 0.4, 38), hero: { sx: -0.66, sd: 3.8, look: 0.7, expr: "idea", arm: 0.6 }, act: (c) => { phone.rotation.z = 0.12 * Math.sin(c.T * 40) * (c.t > 5 ? 1 : 0); phone.position.y = 0.98 + (c.t > 5 ? 0.03 * Math.abs(Math.sin(c.T * 20)) : 0); } });
    R.shot("dicke", "princeton", { cam: view.two(1, 2.4, 9, -6), hero: { sx: -0.64, sd: 4.8, look: 0.6, expr: "smile", arm: 0.8 }, act: (c) => { for (let i = 0; i < 3; i++) crowd.put({ x: 0.6 + i * 1.1, z: -4.6 - (i % 2) * 0.5, outfit: i * 2, mode: "stand", expr: "smile", look: -1, wave: i === 0 ? 0.6 : undefined }); void c; } });
    R.shot("scoop", "princeton", { cam: view.on([1.6, 1.5, -4.8], 5, 1.7, -0.3), hero: null, act: (c) => { for (let i = 0; i < 3; i++) crowd.put({ x: 0.6 + i * 1.1, z: -4.6 - (i % 2) * 0.5, outfit: i * 2, mode: "stand", expr: c.t > 2.4 ? "dazed" : "neutral", bow: c.t > 2.4 ? 0.5 : 0 }); } });
    R.shot("what", "sky", { cam: view.low(6.5, 11, -16, 50), hero: { sx: -0.6, sd: 6.6, look: 0.5, expr: "wow", arm: 0.8 }, act: (c) => { const k = pulse(c.t, 0.2, 0.3, 0.5, 2); bang.visible = k > 0.01; bang.light.intensity = 200 * k; bang.halo.scale.setScalar(0.5 + 3 * k); oval.scale.setScalar(0.3 + 0.7 * smooth(c.t / 2.5)); } });
    R.shot("temp", "sky", { cam: view.arc([0, 7.2, -16], 20, -12, 12, 3, 48), hero: null });
    R.shot("nobel", "hill", { cam: view.two(-1, 2, 9, -3), hero: null, cast: (c) => [{ who: "penzias", sx: -0.5, sd: 5.4, look: 0.4, expr: "proud" }, { who: "wilson", sx: 0.5, sd: 5.4, look: -0.4, expr: "proud" }], act: (c) => { medal.visible = true; medal.rotation.y = c.T * 2; birds(c.T, "perch"); } });
    R.shot("end", "hill", { cam: cam.push([-1, 4, 2], [-0.4, 5.6, -1], [-0.6, 7.4, -10.4], undefined, 38), hero: null, act: (c) => birds(c.T, "perch"), focus: [-0.6, 7.6, -10.4], cInf: 8 });
    void bar; void post3; void lerp; void house;
  },
};
