// The Great Emu War, Western Australia, November 1932.
import * as THREE from "three";
import { ReelDef, makeEnv, cam, tree, rock, house, Bolt, V, crate, mat, box, block, cyl, sph, post3, bar, at, grp, noInk, pulse, hash, smooth, lerp, fx, scatterMesh, truck, fence, bird, strut } from "../kit";

export const emu: ReelDef = {
  id: "emu", title: "The Great Emu War", outfit: "jungle",
  build(R) {
    R.actor("major", { outfit: "general", mustache: "#5a4030" });
    R.actor("farmer", { outfit: "mason" });
    const crowd = R.extras(8);
    const mk = (sky: "golden" | "day" | "dusk") => {
      const e = makeEnv({ sky, ground: "sand", groundColor: sky === "dusk" ? "#b89868" : "#dcbc74", hills: true, clouds: sky === "day" ? 5 : 3 });
      e.group.add(scatterMesh(new THREE.BoxGeometry(0.05, 0.9, 0.05).translate(0, 0.45, 0), mat("#e8c860", { rough: 1 }), 900, (i) => [-16 + 14 * hash(i, 1), 0, -24 + 22 * hash(i, 2), hash(i, 3) * 3, 0.8 + 0.5 * hash(i, 4)]));
      e.group.add(scatterMesh(new THREE.BoxGeometry(0.05, 0.9, 0.05).translate(0, 0.45, 0), mat("#e8c860", { rough: 1 }), 700, (i) => [3 + 13 * hash(i, 5), 0, -26 + 16 * hash(i, 6), hash(i, 7) * 3, 0.8 + 0.5 * hash(i, 8)]));
      e.add(house(5, 3.2, 4.5, { wall: "#e8dcc0", roof: "#a85a3c" }), -8, 0, -27);
      e.add(grp(post3(0.08, 6, mat("#6a6a6a", { metal: 0.6 })), at(cyl(1.1, 1.1, 0.06, mat("#b8bcc0", { metal: 0.7, rough: 0.4 }), 12), 0, 6, 0.1)), -4.5, 0, -26).children[1].rotation.x = Math.PI / 2;
      for (let i = 0; i < 7; i++) e.add(tree(5 + 2 * hash(i, 9), "round", "#7a9a6a", i), -22 + i * 8 + 3 * hash(i, 10), 0, -34 - 6 * hash(i, 11));
      for (let i = 0; i < 8; i++) e.add(rock(0.4 + 0.5 * hash(i, 12), "#b89a78", i), -10 + 20 * hash(i, 13), 0, -8 + 6 * hash(i, 14) - 6);
      e.add(fence(V(-18, 0, -6), V(18, 0, -6), 1.1, "#8a6a48", 4));
      return e;
    };
    const day = R.set("day", mk("day")), gold = R.set("gold", mk("golden")), dusk = R.set("dusk", mk("dusk"));
    const sets = [day, gold, dusk];
    // one flock, one gun and one lorry per set
    const flocks = sets.map((e) => Array.from({ length: 10 }, (_, i) => e.add(bird("emu", i % 3 ? undefined : "#5c4a3c"), 0, 0, -40)));
    const gun = () => grp(at(cyl(0.05, 0.05, 1.3, mat("#2a2a2a", { metal: 0.7 }), 8), 0.4, 0.75, 0), at(cyl(0.2, 0.2, 0.08, mat("#3a3a3a", { metal: 0.6 }), 14), 0, 0.86, 0), ...[-0.3, 0.3].map((z) => bar(V(0, 0.7, 0), V(0.4, 0, z), 0.025, mat("#2a2a2a"))), bar(V(0, 0.7, 0), V(-0.45, 0, 0), 0.025, mat("#2a2a2a")));
    const guns = sets.map((e) => { const g = e.add(gun(), 1.2, 0, 1.5, Math.PI / 2 + 0.3); (g.children[0] as THREE.Mesh).rotation.z = Math.PI / 2; return g; });
    const shots = sets.map((e) => new Bolt(e.group, 2, "#ffd070", 0.02, 5));
    const lorries = sets.map((e) => e.add(truck("#5a6a4a"), -30, 0, -3));
    sets.forEach((e) => { for (let i = 0; i < 3; i++) e.add(crate(0.6, "#6a7a4a"), 2.6 + i * 0.7, i === 2 ? 0.6 : 0, 2.2 + (i % 2) * 0.3, i); });
    const dam = new THREE.Mesh(new THREE.CircleGeometry(5, 36), mat("#5a9ab8", { rough: 0.08, metal: 0.2 })); dam.rotation.x = -Math.PI / 2; dam.position.set(-1, 0.03, -11); noInk(dam); gold.group.add(dam);
    /** place the flock: mode decides where every bird is at time t */
    const herd = (si: number, T: number, pos: (i: number) => [number, number, number, number?], peck = 0, speed = 10) => flocks[si].forEach((b, i) => { const [x, z, yaw, sp] = pos(i); b.position.set(x, 0.06 * Math.abs(Math.sin(T * speed + i)), z); b.rotation.y = yaw; strut(b, T + i * 0.7, sp ?? speed, peck); });
    const fire = (si: number, T: number, on: boolean, to: THREE.Vector3) => { const f = Math.floor(T * 12.5); if (on && f % 2 === 0) shots[si].strike(V(1.4, 0.8, 0.9), to, f, 0.05, 8); else shots[si].off(); };
    const park = (si: number) => { lorries[si].position.set(-30, 0, -3); };

    R.label("farm", "WESTERN AUSTRALIA", "1932");
    R.label("farm", "20,000 EMUS", undefined, { dt: 6.2, style: "big", dur: 2.2 });
    R.label("army", "2 GUNS · 10,000 ROUNDS");
    R.label("jam", "12", "then the gun jammed", { dt: 5.4, style: "big" });
    R.label("return", "986 KILLS", "9,860 rounds", { style: "big" });
    R.label("outcome", "1934 · 1943 · 1948", "requests refused");

    R.shot("hook", "day", {
      cam: cam.push([0.5, 1.7, 9], [0, 1.6, 7.4], [0.3, 1.3, -2]),
      hero: { sx: -0.5, sd: 5.4, look: 0.5, arm: 0.7, expr: "smug" },
      act: (c) => { park(0); herd(0, c.T, (i) => [-4 + i * 1.1, -9 - (i % 3) * 2.2, 0.3 * Math.sin(i), 4], 0.3); fire(0, c.T, false, V(0, 0, 0)); for (let i = 0; i < 2; i++) crowd.put({ x: 1.6 + i * 0.9, z: 0.4 - i * 0.5, kind: "soldier", outfit: i, mode: "stand", expr: "stern", look: -1 }); },
    });
    R.shot("hook2", "day", {
      cam: cam.push([0, 1.9, 5.5], [0, 1.9, 4.6], [0, 1.8, 0]),
      hero: { sx: 0.5, sd: 5.6, look: -0.6, expr: "deadpan" },
      act: (c) => herd(0, c.T, (i) => (i === 0 ? [-0.5, 1.9, -1.2, 0] : [-6 + i * 1.3, -8 - (i % 3) * 2, 0.5, 3]), 0, 3),
    });
    R.shot("farm", "day", {
      cam: cam.orbit([-4, 2, -18], 22, 12, -8, 3.2, 44, 19, 2.4),
      hero: { sx: 0.5, sd: 6, look: -0.6, arm: 0.6, expr: "smile" },
      cast: (c) => [{ who: "farmer", sx: -0.45, sd: 7, look: c.t > 5.5 ? -0.8 : 0.3, expr: c.t > 5.5 ? "shock" : "proud" }],
      act: (c) => herd(0, c.T, (i) => [-26 + smooth((c.t - 5) / 4) * 14 + (i % 4) * 1.6, -14 - i * 1.4, -Math.PI / 2 + Math.PI / 2, 11]),
    });
    R.shot("crops", "day", {
      cam: cam.push([4, 1.4, 2], [2.5, 1.6, 0], [-2, 0.9, -10]),
      hero: { sx: 0.6, sd: 3.6, look: -0.8, expr: "cringe" },
      act: (c) => herd(0, c.T, (i) => [-9 + (i % 5) * 2.3 + 0.4 * Math.sin(c.T + i), -8 - Math.floor(i / 5) * 3.5 - (i % 2), i * 1.3 + 0.3 * Math.sin(c.T * 0.7 + i), 3], 1, 3),
    });
    R.shot("ask", "day", {
      cam: cam.push([0, 1.7, 6.5], [0, 1.7, 5.4], [0, 1.6, 0]),
      hero: { sx: 0.5, sd: 4.4, look: -0.6, expr: "skeptic" },
      cast: (c) => [{ who: "farmer", sx: -0.45, sd: 4.2, look: 0.6, expr: c.u > 0.6 ? "idea" : "angry", comicFx: c.u > 0.6 ? "spark" : "squiggles", arm: c.u > 0.6 ? 1 : 0 }],
      act: (c) => herd(0, c.T, (i) => [-9 + (i % 5) * 2.3, -9 - Math.floor(i / 5) * 3.5, i * 1.3, 3], 1, 3),
    });
    R.shot("army", "gold", {
      cam: cam.push([4, 1.6, 8.5], [2.6, 1.7, 7], [1.2, 1.2, 0.8]),
      hero: null,
      cast: () => [{ who: "major", sx: -0.4, sd: 5.2, look: 0.5, expr: "proud", pose: "crossedArms" }],
      act: (c) => { park(1); herd(1, c.T, (i) => [-8 + i * 1.6, -22 - (i % 3) * 2, 1.5, 3], 0.5, 3); for (let i = 0; i < 2; i++) crowd.put({ x: 1.9 + i * 0.8, z: 0.2 - i * 0.6, kind: "soldier", outfit: i + 1, mode: "march", phase: c.T * 1.1, expr: "stern", look: -1 }); },
    });
    R.shot("first", "gold", {
      cam: cam.push([3.4, 1.5, 6.5], [3.0, 1.8, 7.5], [-1, 1.0, -9]),
      hero: { sx: 0.6, sd: 4.2, look: -0.7, expr: "cringe" },
      act: (c) => { const k = smooth((c.t - 2.4) / 3); fire(1, c.T, c.t > 1.2 && c.t < 3.4, V(-2, 0.4, -14)); herd(1, c.T, (i) => { const a = (i / 10) * Math.PI * 2; return [-2 + Math.cos(a) * (2 + 16 * k), -16 + Math.sin(a) * (1.5 + 9 * k), -a, 13]; }, 0.4 * (1 - k)); },
    });
    R.shot("jam", "gold", {
      cam: cam.push([4.2, 1.6, 7], [3.2, 1.5, 5.5], [-0.5, 1, -8]),
      hero: null,
      cast: (c) => [{ who: "major", sx: 0.55, sd: 3.8, look: -0.7, expr: c.t < 5.4 ? "evil" : c.t < 6.6 ? "shock" : "angry", comicFx: c.t > 6.6 ? "squiggles" : "none", arm: c.t < 5.4 ? 0.8 : 0 }],
      act: (c) => { fire(1, c.T, c.t > 4.2 && c.t < 5.4, V(-0.8, 0.8, -6)); herd(1, c.T, (i) => [-4 + (i % 5) * 1.5, -19 + Math.min(c.t, 5.4) * 1.7 - Math.floor(i / 5) * 2.4 - (c.t > 5.4 ? 0 : 0), 0, c.t > 5.4 ? 2 : 6], c.t > 5.6 ? 0.6 : 0); },
      focus: [0, 1.2, -6], cInf: 4,
    });
    R.shot("truck", "gold", {
      cam: cam.push([0, 2.2, 10], [0, 2.6, 12], [0, 1.2, -3], undefined, 44), hero: null,
      act: (c) => { const x = -12 + c.t * 3.4; lorries[1].position.set(x, 0.18 * Math.abs(Math.sin(c.T * 13)), -3); lorries[1].rotation.z = 0.05 * Math.sin(c.T * 17); herd(1, c.T, (i) => [x + 5 + i * 1.5 + c.t * 1.6, -2 - (i % 3) * 1.3, 0, 15]); crowd.put({ x: x - 0.7, y: 1.0 + 0.25 * Math.abs(Math.sin(c.T * 13)), z: -3, kind: "soldier", outfit: 2, mode: "fall", expr: "shock", tilt: 20 * Math.sin(c.T * 13), look: 1 }); },
      shake: () => 0.04, focus: [0, 1.2, -3],
    });
    R.shot("tactics", "gold", {
      cam: cam.push([0, 15, 4], [0, 19, 3], [0, 0, -13], undefined, 44), hero: null,
      act: (c) => { park(1); const k = smooth(c.t / 3); herd(1, c.T, (i) => { const gI = i % 3, a = gI * 2.1 + 0.6, d = 9 * k; return [Math.cos(a) * d + (Math.floor(i / 3) - 1.2) * 1.1, -13 + Math.sin(a) * d * 0.8 + (i % 2) * 0.9, -a, 12]; }); },
      focus: [0, 0, -13], cInf: 2,
    });
    R.shot("quote", "gold", {
      cam: cam.push([0, 1.8, 6.4], [0, 1.8, 5.2], [0, 1.7, 0]),
      hero: null,
      cast: () => [{ who: "major", sx: 0.5, sd: 4.2, look: -0.7, expr: "wow", arm: 0.6 }],
      act: (c) => herd(1, c.T, (i) => (i === 0 ? [-0.9, 0.6, -1.9, 0] : [-7 + i * 1.5, -12 - (i % 3) * 2, 1, 3]), 0, 2),
    });
    R.shot("withdraw", "dusk", {
      cam: cam.push([-2, 1.4, 7], [-2.6, 1.7, 8.4], [1, 1.2, -6]),
      hero: { sx: -0.55, sd: 4.6, look: 0.6, expr: "exhausted" },
      act: (c) => { park(2); for (let i = 0; i < 3; i++) crowd.put({ x: 1 + i * 0.9 + c.t * 0.5, z: -4 - c.t * 1.2 - i * 0.4, kind: "soldier", outfit: i, mode: "march", phase: c.T * 1.1 + i * 0.2, expr: "dazed", look: 1 }); herd(2, c.T, (i) => [-5 + i * 1.4, -1.5 - (i % 2) * 1.6, Math.PI / 2 - 0.4, 2], 0, 2); },
    });
    R.shot("return", "gold", {
      cam: cam.orbit([1, 1.2, 0], 8, 30, -5, 1.8, 42),
      hero: { sx: -0.5, sd: 5.5, look: 0.6, expr: "skeptic", arm: 0.5 },
      cast: () => [{ who: "major", sx: 0.5, sd: 6.2, look: -0.4, expr: "proud" }],
      act: (c) => { fire(1, c.T, c.t % 1.5 < 0.7, V(-6, 0.5, -14)); herd(1, c.T, (i) => [-10 + (i % 5) * 2.5 + c.t, -15 - Math.floor(i / 5) * 3, 0.4, 9], 0); },
    });
    R.shot("outcome", "day", {
      cam: cam.crane(0, 10, 1.6, 5, [0, 1, -10], 44),
      hero: null, cast: () => [{ who: "farmer", sx: -0.5, sd: 6, look: 0.5, expr: "exhausted" }],
      act: (c) => { park(0); herd(0, c.T, (i) => [-9 + (i % 5) * 4.2 + 0.5 * Math.sin(c.T + i), -7 - Math.floor(i / 5) * 5 - (i % 3) * 1.4, i * 1.9, 3], 1, 3); },
    });
    R.shot("end", "gold", {
      cam: cam.push([3, 1.7, 5], [1.5, 1.7, 3.6], [-1, 1.2, -6]),
      hero: { sx: 0.55, sd: 3.8, look: -0.7, arm: 0.9, expr: "proud" },
      act: (c) => herd(1, c.T, (i) => [-8 + i * 1.7, -7.6 - (i % 2) * 1.2, -Math.PI / 2, 2], 0.2 * (i0 => i0)(1), 2),
    });
    void pulse; void lerp; void box; void block; void sph; void fx;
  },
};
