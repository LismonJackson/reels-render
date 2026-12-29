// The Carrington Event, 1-2 September 1859: the biggest solar storm on record hits the telegraph age.
import * as THREE from "three";
import { ReelDef, Env, makeEnv, room, cam, view, avenue, V, mat, glowMat, box, block, cyl, sph, cone, post3, bar, at, grp, noInk, pulse, hash, smooth, lerp, fx, tree, glowBall, Bolt, table, canvasTex, plane, spaceEnv, aurora, globe, paintEarth, paintBands, setLit, satellite, telegraphPole } from "../kit";

export const carrington: ReelDef = {
  id: "carrington", title: "The day the Sun attacked the telegraph", outfit: "jungle",
  build(R) {
    R.actor("carr", { outfit: "rival", glasses: true, mustache: "#5a4030" });
    R.actor("op", { outfit: "mason" });
    const crowd = R.extras(6);
    // ---- the observatory
    const ob = R.set("obs", makeEnv({ sky: "indoor" }));
    room(ob, { w: 14, d: 14, h: 6.5, wall: "#b8a890", windows: 1, winK: 2.4, floorColor: "#b89868" });
    const scope = grp(cyl(0.22, 0.28, 3.2, mat("#b8862c", { metal: 0.8, rough: 0.3 }), 16)); (scope.children[0] as THREE.Mesh).rotation.x = Math.PI / 2 - 0.5; ob.add(scope, 0.3, 3.0, -4.2);
    ob.add(grp(...[0, 2.1, 4.2].map((a) => bar(V(0, 2.6, 0), V(Math.cos(a) * 0.9, 0, Math.sin(a) * 0.9), 0.05, mat("#5a4030")))), 0.3, 0, -4.0);
    const disc = canvasTex(256, 256, (g) => { g.fillStyle = "#fff6d8"; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill(); g.fillStyle = "#3a2a1a"; for (const [x, y, r] of [[96, 110, 13], [118, 96, 8], [150, 140, 10], [84, 150, 6], [170, 100, 5]]) { g.beginPath(); g.ellipse(x, y, r, r * 0.7, 0.5, 0, 7); g.fill(); } });
    const screen = ob.add(grp(block(1.9, 2.3, 0.08, mat("#5a4030")), at(plane(1.7, 1.7, new THREE.MeshBasicMaterial({ map: disc, transparent: true })), 0, 1.25, 0.06)), -0.3, 0.6, -1.9, 0.25);
    const flares = [[-0.12, 1.36], [0.02, 1.48]].map(([x, y]) => { const f = glowBall("#ffffff", 0.05, 0, 5, 0.5); f.position.set(x, y, 0.1); screen.add(f); return f; });
    ob.reset = () => flares.forEach((f) => { f.light.intensity = 0; f.visible = false; });
    // ---- space: Sun, cloud, Earth
    const sp = R.set("space", spaceEnv());
    const sun = sp.add(globe(7, paintBands(["#ffb030", "#ff8a20", "#ffc040", "#ff7a18", "#ffb030", "#ff9a28"], 26), { emissive: true }), -9, 11, -34);
    sp.add(glowBall("#ffb040", 0.1, 300, 120, 30), -9, 11, -34);
    const earth = sp.add(globe(1.5, paintEarth), 3.4, 3.2, -7);
    const cme = noInk(new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff9a40").multiplyScalar(1.6), transparent: true, opacity: 0.4, depthWrite: false, fog: false }))); sp.group.add(cme);
    sp.reset = (T) => { sun.rotation.y = T * 0.05; earth.rotation.y = T * 0.3; cme.visible = false; earth.position.set(3.4, 3.2, -7); };
    const blast = (u: number, miss = 0) => { cme.visible = u > 0 && u < 1.25; cme.position.set(lerp(-7, 3.4 + miss, u), lerp(10, 3.2, u), lerp(-30, -7, u)); cme.scale.setScalar(1 + 4 * u); (cme.material as THREE.MeshBasicMaterial).opacity = 0.5 * (1 - 0.6 * u); };
    // ---- night skies with aurora: a tropical beach, a miners' camp, a town
    const night = (ground: "sand" | "grass" | "cobble"): Env => { const e = makeEnv({ sky: "night", ground, hills: ground !== "cobble", exposure: 1.3 }); aurora(e); const g = glowBall("#60ffa0", 0.01, 0, 1, 0.01); e.add(g, 0, 30, -20); e.hemi.color.set("#7fe8b0"); e.hemi.intensity = 0.9; return e; };
    const beach = R.set("beach", night("sand")); for (let i = 0; i < 6; i++) beach.add(tree(6 + 2 * hash(i, 1), "palm", "#2f7a4a", i), (i % 2 ? 1 : -1) * (4.5 + 2.5 * hash(i, 2)), 0, -5 - i * 2.2);
    const camp = R.set("camp", night("grass")); for (let i = 0; i < 9; i++) camp.add(tree(5 + 3 * hash(i, 3), "pine", "#244a38", i), -16 + i * 4, 0, -13 - 3 * hash(i, 4));
    for (const x of [-3.6, 3.2]) camp.add(grp(at(cone(1.5, 2.2, mat("#d8c8a0", { flat: true }), 4), 0, 1.1, 0)), x, 0, -6, 0.6);
    const fire = camp.add(glowBall("#ff9a40", 0.22, 22, 10, 1.6), 0.3, 0.3, -3.6); fx.embers(camp, 0.3, 0.3, -3.6, 0.3, "#ffb050", 50, 2);
    camp.add(grp(at(cyl(0.3, 0.26, 0.06, mat("#2a2a2a", { metal: 0.6 }), 14), 0, 0.75, 0), ...[0, 2.1, 4.2].map((a) => bar(V(0, 0.75, 0), V(Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4), 0.02, mat("#3a3a3a")))), 0.3, 0, -3.6);
    camp.tick((T) => { fire.light.intensity = 22 * (0.8 + 0.2 * Math.sin(T * 11) * Math.sin(T * 7)); });
    const townN = R.set("town", night("cobble")); const lit = avenue(townN, { lit: 0.25, seed: 5 }); void lit;
    const paper = townN.add(plane(0.7, 0.5, mat("#f2eee0", { double: true })), 0, 0, 0);
    // ---- the telegraph office
    const off = R.set("office", makeEnv({ sky: "indoor" }));
    room(off, { w: 12, d: 12, h: 5.5, wall: "#a8b8a8", windows: 2, winGlow: "#7fe8b0", winK: 1.4, floorColor: "#a88858" });
    off.add(table(3.2, 1.2, 0.95, "#6a4630"), 0, 0, -3.2);
    const key = off.add(grp(block(0.5, 0.08, 0.28, mat("#3a2a1c")), at(box(0.4, 0.04, 0.06, mat("#c8a040", { metal: 0.8 })), 0, 0.14, 0), at(sph(0.05, mat("#1a1a1a"), 8), 0.18, 0.2, 0)), 0.2, 0.98, -3.0);
    const jars = [0, 1, 2].map((i) => off.add(grp(cyl(0.16, 0.16, 0.42, mat("#9ac8c0", { rough: 0.15, opacity: 0.75 }), 14), at(cyl(0.03, 0.03, 0.2, mat("#3a3a3a"), 6), 0, 0.3, 0)), -1.2 + i * 0.36, 1.19, -3.5));
    off.add(bar(V(0.2, 1.0, -3.0), V(2.4, 3.6, -5.8), 0.012, mat("#222222")));
    const zap = [0, 1].map(() => new Bolt(off.group, 4, "#bcd8ff", 0.02, 6));
    const dots = [0, 1, 2, 3, 4].map(() => off.add(noInk(sph(0.05, glowMat("#8fffc0", 3), 8)), 0, 0, 0));
    off.reset = () => { zap.forEach((z) => z.off()); dots.forEach((d) => (d.visible = false)); jars.forEach((j) => (j.visible = true)); };
    // ---- today
    const td = R.set("today", makeEnv({ sky: "night", ground: "asphalt", exposure: 1.2 })); aurora(td, { colors: ["#ff5a7a", "#c060ff"], k: 1.2 });
    avenue(td, { lit: 0.8, flat: true, minH: 9, maxH: 18, seed: 21, palette: ["#5a6470", "#48525e", "#6a7480", "#3f4852"] });
    for (const z of [-4, -14, -24]) { td.add(telegraphPole(9), 5.2, 0, z); }
    const sat = td.add(satellite(0.9), -2.5, 13, -14, 0.5); sat.rotation.z = 0.3;

    R.label("flare", "1 SEPTEMBER 1859", "Richard Carrington");
    R.label("cme", "UNDER 18 HOURS", "normally: several days");
    R.label("aurora", "CUBA · HAWAII · COLOMBIA");
    R.label("battery", "BOSTON ⇄ PORTLAND");
    R.label("talk", "2 HOURS", "on aurora power alone", { style: "big" });
    R.label("cost", "$2.6 TRILLION", "upper estimate, United States", { style: "big" });
    R.label("miss", "JULY 2012", "missed Earth by about 9 days");

    R.shot("hook", "office", { cam: view.two(1, 1.4, 8.5, -3.2), hero: { sx: -0.58, sd: 4.6, look: 0.6, expr: "wow", arm: 0.7 },
      cast: (c) => [{ who: "op", at: [1.3, 0, -3.9], look: -0.4, expr: hash(Math.floor(c.T * 2), 1) > 0.5 ? "shock" : "panic", hatPopY: 30 * Math.abs(Math.sin(c.T * 6)) }],
      act: (c) => { const f = Math.floor(c.T * 12.5); zap.forEach((z, i) => { if (hash(Math.floor(c.T * 5), i) < 0.6) z.strike(V(0.2, 1.1, -3.0), V(0.2 + (hash(f, i) - 0.5) * 1.6, 1.3 + hash(f, i + 3), -3 + (hash(f, i + 5) - 0.5)), f + i, 0.2, 10); else z.off(); }); } });
    R.shot("flare", "obs", { cam: view.two(-1, 2, 8.5, -2.4), hero: { sx: 0.62, sd: 4.6, look: -0.6, expr: "smile" },
      cast: (c) => [{ who: "carr", at: [-1.9, 0, -1.2], look: 0.7, expr: c.t > 6.6 ? "shock" : "focus", arm: 0.5, hatPopY: 40 * pulse(c.t, 6.6, 0.1, 0.3, 0.3) }],
      act: (c) => flares.forEach((f, i) => { const k = pulse(c.t, 6.6 + i * 0.2, 0.2, 2.5, 1.5); f.visible = k > 0.01; f.light.intensity = 30 * k; f.core.scale.setScalar(0.4 + 1.6 * k); f.halo.scale.setScalar(0.3 + 1.4 * k); }) });
    R.shot("first", "obs", { cam: view.on([-0.3, 1.9, -1.9], 3.8, 1.8, 0.3, 36), hero: null, act: (c) => flares.forEach((f, i) => { f.visible = true; const k = 0.7 + 0.3 * Math.sin(c.T * 9 + i); f.light.intensity = 30 * k; f.core.scale.setScalar(1.2 + 0.8 * k); f.halo.scale.setScalar(1 + 0.7 * k); }), cInf: 9 });
    R.shot("cme", "space", { cam: view.low(7, 10, -16, 50), hero: { sx: -0.55, sd: 6.6, look: 0.5, expr: "shock", arm: 0.8 }, act: (c) => blast(smooth((c.t - 1.5) / 7.5)) });
    R.shot("aurora", "beach", { cam: view.low(14, 10, -40, 52), hero: { sx: -0.5, sd: 6.6, look: 0.3, expr: "wow", arm: 0.6 } });
    R.shot("miners", "camp", { cam: view.two(1, 1.6, 9.5, -4), hero: { sx: -0.6, sd: 5.2, look: 0.6, expr: "laugh" },
      act: (c) => { for (let i = 0; i < 2; i++) crowd.put({ x: 1.3 + i * 1.3, z: -3.4 - i * 0.6, outfit: i * 2, mode: c.t > 1.5 ? "stand" : "sit", expr: c.t > 3.4 ? "grin" : "dazed", look: -1, wave: c.t > 3.4 ? 0.6 + 0.3 * Math.sin(c.T * 5) : undefined }); } });
    R.shot("news", "town", { cam: view.two(-1, 2.4, 9.5, -8), hero: { sx: 0.6, sd: 5.2, look: -0.6, expr: "wow" },
      act: (c) => { crowd.put({ x: -1.2, z: -2.2, outfit: 0, mode: "stand", expr: "smile", look: 0, bow: 0.3 }); paper.position.set(-1.2, 1.25, -1.85); paper.rotation.x = -0.5; void c; } });
    R.shot("telegraph", "office", { cam: view.on([0.2, 1.2, -3.0], 5.2, 1.7, 0.4), hero: null,
      cast: (c) => [{ who: "op", at: [1.3, 0, -3.9], look: -0.5, expr: c.t > 4.4 ? "panic" : "focus", hatPopY: 50 * pulse(c.t, 4.4, 0.1, 0.3, 0.3), comicFx: c.t > 4.4 ? "spark" : "none" }],
      act: (c) => { const f = Math.floor(c.T * 12.5); zap.forEach((z, i) => { if (c.t > 4.2 && hash(Math.floor(c.T * 6), i) < 0.7) z.strike(V(0.2, 1.1, -3.0), V(0.4 + (hash(f, i) - 0.5) * 1.8, 1.4 + hash(f, i + 3), -3.2 + (hash(f, i + 5) - 0.5)), f + i, 0.2, 12); else z.off(); }); } });
    R.shot("battery", "office", { cam: view.on([-0.9, 1.3, -3.4], 4.6, 1.7, -0.3), hero: null,
      cast: (c) => [{ who: "op", at: [0.6, 0, -4.2], look: -0.7, expr: c.u > 0.6 ? "idea" : "skeptic", arm: 0.8 }], act: (c) => jars.forEach((j, i) => (j.visible = c.t < 4.2 + i * 0.5)) });
    R.shot("talk", "office", { cam: view.two(1, 1.6, 8.5, -3.2), hero: { sx: -0.6, sd: 4.6, look: 0.6, expr: "wow", arm: 0.7 },
      cast: () => [{ who: "op", at: [1.3, 0, -3.9], look: -0.4, expr: "laugh" }],
      act: (c) => { jars.forEach((j) => (j.visible = false)); key.children[1].rotation.z = 0.12 * Math.max(0, Math.sin(c.T * 14)); dots.forEach((d, i) => { const u = (c.T * 0.5 + i * 0.2) % 1; d.visible = true; d.position.set(lerp(0.2, 2.4, u), lerp(1.0, 3.6, u), lerp(-3.0, -5.8, u)); }); } });
    R.shot("today", "today", { cam: view.low(10, 10, -14, 50), hero: { sx: -0.55, sd: 6.6, look: 0.4, expr: "stern", arm: 0.7 }, act: (c) => { sat.rotation.y = c.T * 0.3; setLit(td.group, 1); } });
    R.shot("cost", "today", { cam: view.wide(7, 15, 3, -12, 50), hero: { sx: -0.6, sd: 6.6, look: 0.4, expr: "shock" }, act: (c) => { setLit(td.group, 1 - smooth((c.t - 1.2) / 0.8)); sat.rotation.y = c.T * 0.3; } });
    R.shot("miss", "space", { cam: view.low(6, 10, -14, 50), hero: { sx: -0.55, sd: 6.6, look: 0.5, expr: "cringe" }, act: (c) => { earth.position.set(3.4 + 2.2 * smooth(c.u * 1.2), 3.2, -7); blast(smooth((c.t - 1) / 4) * 1.2, -4.5); } });
    R.shot("end", "space", { cam: cam.push([0.5, 2, 10], [-1, 2.6, 8], [-6, 9, -30], undefined, 46), hero: { sx: 0.5, sd: 5.6, look: -0.5, expr: "whisper" }, act: (c) => { sun.scale.setScalar(1 + 0.02 * Math.sin(c.T * 3)); } });
    void cyl; void post3; void block;
  },
};
