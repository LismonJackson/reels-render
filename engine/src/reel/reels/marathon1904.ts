// St. Louis, 30 August 1904: the Olympic marathon that went wrong in every possible way.
import * as THREE from "three";
import { ReelDef, makeEnv, cam, view, V, mat, glowMat, box, block, cyl, sph, post3, bar, at, grp, noInk, pulse, hash, smooth, lerp, fx, tree, house, fence, glowBall, truck, plane, scatterMesh } from "../kit";
import { townsfolk } from "../../kit/toon";

const RUN = (i: number, shirt = "#f4f4f0", shorts = "#2a3a6a") => ({ ...townsfolk(i * 2), jacket: shirt, pants: shorts, boots: "#3a2a20", hat: null as string | null, dress: undefined });
const LORZ = RUN(0, "#f4f4f0", "#b8302a"), HICKS = RUN(1, "#f4f4f0", "#2a4a9a"), CARV = { ...RUN(2, "#e8dcc0", "#3a3a3a"), hat: "cap", cap: "#5a4a3a" }, TAU = RUN(3, "#3a8a5a", "#f0f0e8");

export const marathon1904: ReelDef = {
  id: "marathon1904", title: "The strangest marathon ever run", outfit: "keeper",
  build(R) {
    const crowd = R.extras(14);
    // ---- the road
    const rd = R.set("road", makeEnv({ sky: "golden", ground: "grass", groundColor: "#b8b068", hills: true, clouds: 3, dust: "#ffe8b8" }));
    const dirt = rd.add(plane(7, 120, mat("#c8a870", { rough: 1 })), 0, 0.02, -44); dirt.rotation.x = -Math.PI / 2; dirt.receiveShadow = true; noInk(dirt);
    for (const s of [-1, 1]) { rd.add(fence(V(s * 4.4, 0, 6), V(s * 4.4, 0, -60), 1.0)); for (let i = 0; i < 7; i++) rd.add(tree(5 + 3 * hash(i + s, 1), "round", "#7fa85a", i), s * (7 + 3 * hash(i, 2)), 0, -4 - i * 8); }
    rd.add(house(5, 3.4, 4.6, { wall: "#e8dcc0", roof: "#7a4a36" }), -9.5, 0, -14, Math.PI / 2);
    const car = rd.add(truck("#2a2a30", "car"), 0, 0, -30, Math.PI / 2); const dust = fx.smoke(rd, 0, 0.2, -12, { spread: 2.4, height: 3.5, rise: 0.25, count: 260, opacity: 0.2, color: "#d8c090" });
    const well = rd.add(grp(cyl(1.0, 1.1, 0.9, mat("#a89a88", { rough: 1 }), 16), at(post3(0.07, 1.8, mat("#5a4030")), -0.85, 0.45, 0), at(post3(0.07, 1.8, mat("#5a4030")), 0.85, 0.45, 0), at(box(2, 0.12, 0.3, mat("#5a4030")), 0, 2.25, 0), at(cyl(0.16, 0.14, 0.3, mat("#6a5a4a"), 10), 0, 1.5, 0)), 2.2, 0.45, -4);
    const dog = rd.add(grp(at(sph(0.24, mat("#8a6a3a"), 12), 0, 0.3, 0), at(sph(0.17, mat("#8a6a3a"), 12), 0.26, 0.5, 0), at(box(0.07, 0.2, 0.08, mat("#5a4020")), 0.22, 0.66, 0.1), at(box(0.07, 0.2, 0.08, mat("#5a4020")), 0.22, 0.66, -0.1), at(box(0.3, 0.06, 0.06, mat("#8a6a3a")), -0.32, 0.4, 0), at(noInk(sph(0.03, mat("#101010"), 6)), 0.42, 0.52, 0)), 0, 0, -40);
    rd.reset = () => { car.visible = false; dust.mesh.visible = false; well.visible = false; dog.visible = false; };
    // ---- the stadium
    const sd = R.set("stadium", makeEnv({ sky: "golden", ground: "dirt", groundColor: "#c8a878", clouds: 3 }));
    for (let k = 0; k < 4; k++) for (const s of [-1, 1]) sd.add(block(4, 0.8 + k * 0.8, 44, mat(k % 2 ? "#b89a78" : "#c8aa88")), s * (6.5 + k * 3.4), 0, -14);
    sd.add(post3(0.08, 2.6, mat("#f2f2f2")), -3.2, 0, -5); sd.add(post3(0.08, 2.6, mat("#f2f2f2")), 3.2, 0, -5); const tape = sd.add(box(6.4, 0.08, 0.03, mat("#d8302a")), 0, 1.15, -5); sd.add(at(box(6.6, 0.5, 0.08, mat("#2a4a8a")), 0, 2.8, -5));
    for (let i = 0; i < 6; i++) sd.add(grp(post3(0.04, 5, mat("#dddddd")), at(plane(1.2, 0.7, mat(["#c8302a", "#2a4a9a", "#f0c830"][i % 3], { double: true })), 0.65, 4.6, 0)), (i % 2 ? 1 : -1) * 5.2, 0, -8 - i * 5);
    sd.reset = () => { tape.visible = true; };
    // ---- the orchard
    const oc = R.set("orchard", makeEnv({ sky: "golden", ground: "grass", hills: true, clouds: 3 }));
    for (let i = 0; i < 9; i++) { const t = oc.add(tree(4.2, "round", "#6a9a4a", i), -9 + (i % 3) * 9 + 2 * hash(i, 3), 0, -6 - Math.floor(i / 3) * 6); for (let k = 0; k < 6; k++) t.add(at(noInk(sph(0.11, mat("#c8302a"), 8)), 1.0 * Math.cos(k * 1.9), 2.6 + 0.5 * Math.sin(k * 2.3), 1.0 * Math.sin(k * 1.9))); }
    oc.group.add(scatterMesh(new THREE.SphereGeometry(0.1, 8, 6), mat("#8a5a2a"), 30, (i) => [-3 + 6 * hash(i, 4), 0.1, -3 - 4 * hash(i, 5), 0, 1]));

    R.label("heat", "ST. LOUIS", "30 August 1904 · about 90°F");
    R.label("water", "ONE WELL", undefined, { style: "big" });
    R.label("lorz", "FRED LORZ");
    R.label("hicks", "THOMAS HICKS");
    R.label("poison", "BRANDY · EGG WHITE · STRYCHNINE");
    R.label("carv", "ANDARÍN CARVAJAL", "Cuba");
    R.label("fourth", "4th", undefined, { style: "big" });
    R.label("dog", "LEN TAUNYANE");
    R.label("toll", "32 STARTED", "14 finished", { style: "big" });
    R.label("end", "3:28:53", "the slowest winning time", { style: "big" });

    const pack = (c: { T: number }, n: number, z0: number, speed: number, expr: "nervous" | "pained" | "dazed" | "grin" = "nervous") => { for (let i = 0; i < n; i++) crowd.put({ x: -2 + (i % 4) * 1.3 + 0.3 * hash(i, 6), z: z0 - Math.floor(i / 4) * 2.2 + ((c.T * speed) % 4) - (i % 2) * 0.8, outfit: RUN(i, i % 3 ? "#f4f4f0" : "#e8e0c8", ["#2a3a6a", "#b8302a", "#3a6a3a"][i % 3]), mode: "march", phase: c.T * 2.6 + i * 0.37, expr, look: 0, lift: 80 }); };
    const DOWN = cam.push([0.6, 2.2, 11], [-0.2, 2.6, 12.5], [0, 1.2, -10], undefined, 46);
    R.shot("hook", "road", { cam: DOWN, hero: { sx: -0.68, sd: 5.4, look: 0.5, expr: "wow", arm: 0.7 }, act: (c) => { dust.mesh.visible = true; pack(c, 9, -4, 1.2); } });
    R.shot("heat", "road", { cam: view.low(9, 10, -30, 50), hero: { sx: -0.6, sd: 6.4, look: 0.3, expr: "exhausted" }, act: (c) => pack(c, 6, -8, 0.8, "pained") });
    R.shot("dust", "road", { cam: cam.push([2.6, 1.6, 6], [2.2, 1.8, 4], [0, 1.2, -12], undefined, 44), hero: null, act: (c) => { car.visible = true; dust.mesh.visible = true; car.position.z = -14 - ((c.t * 1.4) % 6); car.position.y = 0.06 * Math.abs(Math.sin(c.T * 12)); pack(c, 7, -3, 0.9, "pained"); } });
    R.shot("water", "road", { cam: view.on([2.2, 1.3, -4], 6, 1.7, 0.4), hero: { sx: -0.64, sd: 4.6, look: 0.6, expr: "deadpan", arm: 0.8 }, act: () => { well.visible = true; } });
    R.shot("lorz", "stadium", { cam: view.two(1, 1.8, 10, -5), hero: (c) => ({ sx: -0.66, sd: 5.4, look: 0.6, expr: c.t > 4.6 ? "skeptic" : "smile" }),
      act: (c) => { const u = smooth(c.t / 2.6); tape.visible = u < 0.92; crowd.put({ x: 0.4, z: lerp(-16, -3.6, u), outfit: LORZ, mode: u < 1 ? "march" : "stand", phase: c.T * 2.4, expr: c.t > 4.6 ? "nervous" : "grin", wave: c.t > 2.4 && c.t < 4.6 ? 1 : undefined, lift: 70 }); for (let i = 0; i < 3; i++) crowd.put({ x: 1.8 + i * 0.9, z: -2.6 - i * 0.4, outfit: i * 2, mode: "stand", expr: c.t > 4.6 ? "stern" : "grin", wave: c.t < 4.6 ? 0.7 + 0.3 * Math.sin(c.T * 6 + i) : undefined, look: -1 }); } });
    R.shot("hicks", "road", { cam: view.two(-1, 1.5, 9.5, -4), hero: { sx: 0.66, sd: 5.2, look: -0.6, expr: "cringe" },
      act: (c) => { crowd.put({ x: -0.6, z: -3.6, outfit: HICKS, mode: "stroll", phase: c.T * 0.9, expr: "dazed", tilt: 12 * Math.sin(c.T * 1.6), bow: 0.4 }); for (const s of [-1, 1]) crowd.put({ x: -0.6 + s * 0.95, z: -3.8, outfit: 2 + s, mode: "stroll", phase: c.T * 0.9 + 0.3, expr: "nervous", look: -s }); } });
    R.shot("poison", "road", { cam: view.on([-0.6, 1.4, -3.6], 4.4, 1.6, 0.3, 38), hero: null,
      act: (c) => { crowd.put({ x: -0.6, z: -3.6, outfit: HICKS, mode: "stand", expr: c.t > 3 ? "pained" : "dazed", tilt: 6 * Math.sin(c.T * 2) }); crowd.put({ x: 0.5, z: -3.8, outfit: 3, mode: "stand", expr: "smile", look: -1, wave: 0.55 }); }, cInf: 8 });
    R.shot("carry", "stadium", { cam: view.two(-1, 1.8, 10, -5), hero: { sx: 0.66, sd: 5.4, look: -0.6, expr: "shock" },
      act: (c) => { const z = lerp(-14, -3.8, smooth(c.t / 4.5)); tape.visible = z < -5.2; crowd.put({ x: 0, y: 0.45, z, outfit: HICKS, mode: "march", phase: c.T * 2, expr: "dazed", tilt: 8 * Math.sin(c.T * 3), lift: 40 }); for (const s of [-1, 1]) crowd.put({ x: s * 0.85, z: z - 0.1, outfit: 2 + s, mode: "march", phase: c.T * 1.6, expr: "nervous", look: -s }); } });
    R.shot("carv", "road", { cam: DOWN, hero: { sx: -0.68, sd: 5.4, look: 0.5, expr: "laugh" }, act: (c) => crowd.put({ x: 0.6, z: -14 + ((c.t * 1.6) % 12), outfit: CARV, mode: "march", phase: c.T * 2.4, expr: "grin", wave: 0.7 + 0.3 * Math.sin(c.T * 4), lift: 80 }) });
    R.shot("clothes", "road", { cam: view.on([0.6, 1.2, -3.4], 4.2, 1.5, -0.3, 38), hero: null, act: (c) => crowd.put({ x: 0.6, z: -3.4, outfit: CARV, mode: "march", phase: c.T * 2.4, expr: "grin", lift: 80 }), cInf: 8 });
    R.shot("apples", "orchard", { cam: view.two(1, 1.6, 9.5, -4), hero: { sx: -0.66, sd: 5.2, look: 0.6, expr: "cringe" },
      act: (c) => crowd.put({ x: 0.8, z: -3.6, outfit: CARV, mode: c.t > 7.5 ? "sit" : "stand", expr: c.t < 4 ? "lick" : c.t < 7.5 ? "pained" : "smile_closed", tilt: c.t > 4 && c.t < 7.5 ? 10 * Math.sin(c.T * 5) : 0, wave: c.t < 4 ? 0.5 : undefined }) });
    R.shot("fourth", "stadium", { cam: view.two(1, 1.8, 10, -5), hero: { sx: -0.66, sd: 5.4, look: 0.6, expr: "proud" }, act: (c) => { tape.visible = false; crowd.put({ x: 0.5, z: lerp(-12, -3.6, smooth(c.t / 1.8)), outfit: CARV, mode: "march", phase: c.T * 2.4, expr: "grin", wave: 1, lift: 70 }); } });
    R.shot("dog", "road", { cam: view.wide(1.2, 14, 2.4, -6, 46), hero: (c) => ({ sx: -0.7, sd: 6, look: lerp(-0.2, 0.9, smooth(c.u)), expr: "laugh" }),
      act: (c) => { dog.visible = true; const u = smooth(c.t / 7), x = lerp(-0.5, 9, u), z = lerp(-6, -12, u); crowd.put({ x, z, outfit: TAU, mode: "march", phase: c.T * 3, expr: "shock", look: 1, lift: 90 }); dog.position.set(x - 1.6, 0.1 * Math.abs(Math.sin(c.T * 12)), z + 0.3); dog.rotation.y = Math.atan2(-(lerp(-6, -12, 1) - -6), 9.5) * 0.3; } });
    R.shot("toll", "road", { cam: view.top(12, -8, 7), hero: null, act: (c) => { for (let i = 0; i < 9; i++) crowd.put({ x: -2.4 + (i % 3) * 2.4 + hash(i, 7), z: -3 - Math.floor(i / 3) * 4 - 2 * hash(i, 8), outfit: RUN(i), mode: i % 3 ? "sit" : "stroll", phase: c.T * 0.6, expr: i % 2 ? "dazed" : "pained" }); } });
    R.shot("end", "stadium", { cam: view.talk(1.6, -1), hero: (c) => ({ sx: 0, sd: 3.8, look: 0, expr: c.u > 0.5 ? "deadpan" : "smile", arm: 0.4 }), act: () => { tape.visible = false; } });
    void glowMat; void bar; void pulse; void glowBall;
  },
};
