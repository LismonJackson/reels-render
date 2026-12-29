// Strasbourg, summer 1518: the dancing plague.
import * as THREE from "three";
import { ReelDef, Env, makeEnv, room, cam, view, avenue, lamp, V, table, mat, glowMat, box, block, cyl, sph, cone, post3, at, grp, noInk, pulse, hash, smooth, lerp, Crowd, tree, house } from "../kit";
import { townsfolk } from "../../kit/toon";

const TIMBER = ["#efe4cc", "#e8d8b8", "#f2e8d4", "#e0cfae", "#ead9c0"];
function square(sky: "golden" | "night"): Env {
  const e = makeEnv({ sky, ground: "cobble", clouds: sky === "golden" ? 3 : 0 });
  avenue(e, { palette: TIMBER, half: 8, lit: sky === "night" ? 0.5 : 0, seed: 6, minH: 5, maxH: 8.5 });
  const stone = mat("#cbb9a0", { rough: 0.95 });
  e.add(grp(block(7, 15, 7, stone), at(cone(4.2, 10, mat("#6a7480"), 4), 0, 20, 0), at(block(2.2, 3.6, 0.3, mat("#4a3426")), 0, 0, 3.6), at(noInk(cyl(1.5, 1.5, 0.12, glowMat(sky === "night" ? "#ffcf7a" : "#7fa8d8", sky === "night" ? 2 : 0.9), 24)), 0, 9.5, 3.6)), 0, 0, -26);
  (e.group.children[e.group.children.length - 1].children[3] as THREE.Mesh).rotation.x = Math.PI / 2;
  (e.group.children[e.group.children.length - 1].children[1] as THREE.Mesh).rotation.y = Math.PI / 4;
  e.add(grp(cyl(1.1, 1.2, 0.9, stone, 16), at(post3(0.07, 1.8, mat("#5a4030")), -0.9, 0.5, 0), at(post3(0.07, 1.8, mat("#5a4030")), 0.9, 0.5, 0), at(box(2.2, 0.12, 0.3, mat("#5a4030")), 0, 2.3, 0)), 4.6, 0.45, -3);
  if (sky === "night") for (const x of [-5.5, 5.5]) e.add(lamp(3.2, "#ffc878", 14), x, 0, -8);
  return e;
}

export const dancing: ReelDef = {
  id: "dancing", title: "The Dancing Plague of 1518", outfit: "roman",
  hero: { outfit: "rival" },
  build(R) {
    R.actor("doc", { outfit: "keeper", glasses: true, mustache: "#d8d4cc" });
    const crowd: Crowd = R.extras(16);
    const day = R.set("day", square("golden")), night = R.set("night", square("night"));
    const stage = (e: Env) => { e.add(block(6, 0.7, 2.6, mat("#8a6240")), 0, 0, -10); for (const x of [-2.8, 2.8]) e.add(post3(0.09, 3, mat("#6a4a30")), x, 0.7, -11.1); e.add(box(6, 0.2, 0.2, mat("#6a4a30")), 0, 3.7, -11.1); };
    stage(day);
    const stall = day.add(table(2.2, 1, 0.9), -4.3, 0, -3.2, 0.3);
    for (let i = 0; i < 3; i++) { const loaf = sph(0.22, mat(i === 1 ? "#3a2c22" : "#b8803c"), 12); loaf.scale.set(1.5, 0.7, 1); day.add(loaf, -4.8 + i * 0.5, 1.06, -3.2 + 0.1 * i); }
    for (let i = 0; i < 7; i++) { const st = grp(post3(0.015, 0.9, mat("#c8a850"), 5), at(cyl(0.035, 0.02, 0.22, mat(i % 3 === 0 ? "#2a1c18" : "#d8b860"), 6), 0, 0.95, 0)); st.rotation.z = 0.3 * (hash(i, 1) - 0.5); day.add(st, -3.6 + 0.09 * i, 0.95, -3.1); }
    void stall;
    // guild hall
    const hall = R.set("hall", makeEnv({ sky: "indoor" }));
    room(hall, { w: 16, d: 16, h: 7, wall: "#d8c8a8", windows: 3, floorColor: "#c9a070" }); stage(hall);
    // mountain shrine
    const sh = R.set("shrine", makeEnv({ sky: "dusk", ground: "grass", groundColor: "#8aa860", hills: true, clouds: 4 }));
    sh.add(house(4.4, 4, 5, { wall: "#e8e0d0", roof: "#6a5448", lit: 1, door: true }), 0, 2.2, -14);
    sh.add(grp(block(26, 2.4, 16, mat("#7f9a58")), at(block(14, 1.2, 10, mat("#8aa860")), 0, 2.4 - 1.2, 0)), 0, -0.2, -15);
    sh.add(grp(post3(0.06, 1.6, mat("#e8dcc0")), at(box(0.9, 0.12, 0.12, mat("#e8dcc0")), 0, 1.15, 0)), 0, 8.6, -14);
    for (let i = 0; i < 8; i++) sh.add(tree(4 + 3 * hash(i, 2), "pine", "#3a6a4a", i), (i % 2 ? 1 : -1) * (7 + 5 * hash(i, 3)), 0, -6 - i * 2.4);
    /** one dancer */
    const dance = (i: number, T: number, x: number, z: number, k = 1, o: Partial<Parameters<Crowd["put"]>[0]> = {}) => crowd.put({ x: x + 0.25 * k * Math.sin(T * 2.1 + i * 1.7), z, y: 0.14 * k * Math.abs(Math.sin(T * 5 + i)), outfit: i, mode: "stroll", phase: T * 2.4 * k + i * 0.3, tilt: 14 * k * Math.sin(T * 3.1 + i), wave: 0.5 + 0.5 * Math.sin(T * 4 + i * 2), expr: i % 3 === 0 ? "pained" : i % 3 === 1 ? "dazed" : "nervous", ...o });
    const ring = (n: number, T: number, cx: number, cz: number, r: number, k = 1, o: Partial<Parameters<Crowd["put"]>[0]> = {}) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + 0.4; dance(i + 1, T, cx + Math.cos(a) * r * (0.6 + 0.4 * hash(i, 4)), cz + Math.sin(a) * r * 0.7, k, o); } };

    R.label("hook", "STRASBOURG", "July 1518");
    R.label("troffea", "FRAU TROFFEA");
    R.label("spread", "400", "dancers by August", { dt: 8.6, style: "big" });
    R.label("ban", "DANCING BANNED");
    R.label("deaths", "0", "deaths in the city records", { dt: 5.2, style: "big" });
    R.label("why", "ERGOT?");
    R.label("stress", "A SHARED TRANCE?");

    R.shot("hook", "day", { cam: view.two(1, 2.2, 10, -5), hero: (c) => ({ sx: -0.55, sd: 5.4, look: 0.7, expr: c.t > 3 ? "confused" : "smile" }), act: (c) => dance(1, c.T, 0.6, -3.5, smooth((c.t - 2.4) / 1.2)) });
    R.shot("hook2", "day", { cam: view.on([0.6, 1.2, -3.5], 4.4, 1.5, 0.4), hero: null, act: (c) => dance(1, c.T, 0.6, -3.5, 1.2) });
    R.shot("troffea", "night", { cam: view.arc([0.4, 1.3, -3.5], 8, -18, 14, 1.8), hero: { sx: -0.6, sd: 4.6, look: 0.7, expr: "skeptic", arm: 0.5 }, act: (c) => dance(1, c.T, 0.6, -3.5, 1.1) });
    R.shot("spread", "day", {
      cam: cam.push([0.6, 2.4, 12], [0, 5.5, 15], [0, 1, -5], undefined, 46), hero: (c) => ({ sx: -0.6, sd: 6, look: 0.6, expr: c.u > 0.5 ? "shock" : "wow" }),
      act: (c) => { const n = Math.round(lerp(3, 15, smooth(c.u * 1.2))); ring(n, c.T, 0.4, -5.5, 4.2); },
    });
    R.shot("doctors", "day", {
      cam: view.two(-1, 2.2, 9, -9), hero: { sx: 0.55, sd: 4.4, look: -0.6, expr: "skeptic" },
      cast: (c) => [{ who: "doc", at: [-0.6, 0.7, -10], look: 0.3, expr: c.t > 3.6 ? "idea" : "focus", arm: c.t > 3.6 ? 1 : 0.2, comicFx: c.t > 3.6 ? "spark" : "none" }],
      act: (c) => { for (let i = 0; i < 2; i++) crowd.put({ x: 1.2 + i * 1.1, y: 0.7, z: -10.2, outfit: i * 2, mode: "stand", expr: "stern", look: -1 }); ring(5, c.T, -3.2, -6, 1.6, 0.9); },
    });
    R.shot("stage", "hall", {
      cam: view.wide(2.4, 13, 2.2, -8), hero: { sx: -0.62, sd: 5.4, look: 0.6, expr: "cringe", arm: 0.6 },
      act: (c) => { for (let i = 0; i < 3; i++) crowd.put({ x: -1.6 + i * 1.6, y: 0.7, z: -10, outfit: i * 2, mode: "stand", expr: "whistle", wave: 0.5 + 0.5 * Math.sin(c.T * 6 + i), tilt: 5 * Math.sin(c.T * 3) }); ring(7, c.T, 0.8, -5.2, 2.8); },
    });
    R.shot("backfire", "hall", { cam: cam.push([0.5, 5.4, 5], [-0.5, 6.2, 4], [0, 0.4, -6], undefined, 46), hero: null, act: (c) => { for (let i = 0; i < 3; i++) crowd.put({ x: -1.6 + i * 1.6, y: 0.7, z: -10, outfit: i * 2, mode: "stand", expr: "nervous" }); ring(Math.round(lerp(7, 13, smooth(c.u * 1.5))), c.T, 0, -5, 4, 1.2); } });
    R.shot("ban", "day", {
      cam: view.two(1, 2.4, 9.5, -9), hero: { sx: -0.55, sd: 5, look: 0.5, expr: "deadpan" },
      act: (c) => { for (let i = 0; i < 3; i++) crowd.put({ x: -1.4 + i * 1.4, y: 0.7, z: -10.2, outfit: i * 2, mode: "stand", expr: i === 1 ? "shock" : "stern", wave: i === 1 ? 1 : undefined }); },
    });
    R.shot("vitus", "day", { cam: view.low(11, 10, -26), hero: { sx: -0.55, sd: 6.6, look: 0.4, expr: "whisper" }, act: (c) => ring(6, c.T, 1.2, -7, 3, 0.8, { bow: 0.5 + 0.4 * Math.sin(c.T) }) });
    R.shot("deaths", "night", {
      cam: view.two(-1, 1.6, 9, -5), hero: (c) => ({ sx: 0.55, sd: 4.6, look: -0.5, expr: c.t > 5 ? "skeptic" : "sad", arm: c.t > 5 ? 0.7 : 0 }),
      act: (c) => { ring(5, c.T, -1.2, -5, 2.6, 0.5); crowd.put({ x: -2.6, z: -2.6, outfit: 3, mode: "sit", expr: "dazed" }); },
    });
    R.shot("shoes", "shrine", {
      cam: view.low(5, 11, -14), hero: { sx: -0.6, sd: 5.6, look: 0.6, expr: "wow", arm: 0.7 },
      act: (c) => { for (let i = 0; i < 6; i++) crowd.put({ x: 1.6 - (i % 2) * 1.3, z: 1 - i * 1.6 - c.t * 0.5, outfit: { ...townsfolk(i), boots: "#d8202a" }, mode: "march", phase: c.T * 1.1 + i * 0.25, expr: "dazed", look: 0, lift: 30 }); },
    });
    R.shot("stop", "shrine", {
      cam: view.arc([0, 2, -8], 13, 14, -10, 2.4), hero: { sx: 0.55, sd: 6, look: -0.5, expr: "smile" },
      act: () => { for (let i = 0; i < 6; i++) crowd.put({ x: -3 + i * 1.2, z: -5 - (i % 2) * 1.2, outfit: { ...townsfolk(i), boots: "#d8202a" }, mode: "stand", expr: "relief", bow: 0.4 }); },
    });
    R.shot("why", "day", { cam: view.on([-4.2, 1.2, -3.2], 4.6, 1.6, 0.5), hero: { sx: 0.55, sd: 3.4, look: -0.7, arm: 0.8, expr: "focus" } });
    R.shot("stress", "night", { cam: view.wide(2, 13, 3, -6), hero: { sx: -0.6, sd: 6, look: 0.5, expr: "whisper" }, act: (c) => ring(12, c.T * 0.5, 0.4, -6, 4.6, 0.6, { expr: "dazed" }) });
    R.shot("end", "day", { cam: view.talk(), hero: (c) => ({ sx: 0, sd: 3.8, look: 0, expr: c.u > 0.5 ? "confused" : "deadpan", pose: c.u > 0.5 ? "handsUp" : "default" }) });
    void pulse; void V; void sph;
  },
};
