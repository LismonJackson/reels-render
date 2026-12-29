// Tesla at Colorado Springs, 1899: artificial lightning from the barn lab, strange effects in town, the dynamo fire.
import * as THREE from "three";
import {
  ReelDef, Env, makeEnv, room, cam, tree, rock, lamp, house, town, setLit, horse, gallop, Bolt, V, crate, table, telegraphPole, glowBall, fx,
  mat, glowMat, box, block, cyl, sph, torus, blob, post3, bar, at, grp, noInk, pulse, hash, smooth, lerp,
} from "../kit";

const copper = () => mat("#c8793a", { metal: 0.85, rough: 0.35 });
const wood = (c = "#9a7048") => mat(c, { rough: 0.9 });
const steel = () => mat("#8a929c", { metal: 0.8, rough: 0.4 });
const BALL = V(0, 19.3, -16);

function barn(sky: "night" | "golden"): Env {
  const e = makeEnv({ sky, ground: "dirt", groundColor: sky === "night" ? "#8f8062" : "#c9ad78", hills: true, clouds: sky === "golden" ? 4 : 0 });
  e.add(house(10, 6, 12, { wall: "#9a7048", roof: "#5a4034", lit: sky === "night" ? 0.7 : 0, floors: 2 }), 0, 0, -16);
  e.add(block(2.4, 4.2, 2.4, wood("#8a6240")), 0, 6, -16);
  e.add(post3(0.12, 8.6, wood("#6a4c34")), 0, 10.2, -16);
  e.add(sph(0.62, copper()), BALL.x, BALL.y, BALL.z);
  for (const s of [-1, 1]) e.add(bar(V(0, 15, -16), V(s * 5, 6.2, -16), 0.03, mat("#3a3a3a")));
  [-4, -14, -24, -34].forEach((z, i, arr) => { e.add(telegraphPole(6), 6.5, 0, z); if (i) e.add(bar(V(6.5, 5.6, arr[i - 1]), V(6.5, 5.6, z), 0.015, mat("#222222"))); });
  for (let i = 0; i < 14; i++) {
    const x = -12 + 24 * hash(i, 3), z = -11 + 12 * hash(i, 4) - (Math.abs(x) < 3 ? 7 : 0);
    if (i % 3) e.add(rock(0.5 + hash(i, 1), "#9a8f7c", i), x, 0, z); else e.add(blob(0.45 + 0.4 * hash(i, 2), mat(sky === "night" ? "#55663e" : "#8f9a56", { flat: true })), x, 0.25, z);
  }
  for (let i = 0; i < 6; i++) e.add(tree(4 + 2 * hash(i, 5), "pine", sky === "night" ? "#28503c" : undefined, i), (i < 3 ? -14 + i * 1.7 : 9 + (i - 3) * 1.9), 0, -22 - 4 * hash(i, 6));
  return e;
}

export const tesla: ReelDef = {
  id: "tesla", title: "The night Tesla blacked out a town", outfit: "jungle",
  build(R) {
    R.actor("tesla", { outfit: "rival", mustache: "#2a201a" });
    R.actor("czito", { outfit: "mason" });
    const crowd = R.extras(10);

    // ---- exterior, night and golden hour
    const night = R.set("night", barn("night"));
    const day = R.set("day", barn("golden"));
    const bolts = [0, 1, 2, 3].map(() => new Bolt(night.group, 11, "#c4d8ff", 0.07, 6));
    const top = night.add(glowBall("#a8c4ff", 0.3, 0, 40, 5), BALL.x, BALL.y, BALL.z);
    const storm = (T: number, power = 1) => {
      const f = Math.floor(T * 12.5);
      bolts.forEach((b, i) => {
        const on = hash(Math.floor(T * 5), i * 3 + 1) < 0.72 * power;
        if (!on) { b.off(); return; }
        const s = Math.floor(T * 2.5) + i * 17, a = hash(s, 1) * Math.PI * 2, len = 12 + 16 * hash(s, 2);
        b.strike(BALL, V(BALL.x + Math.cos(a) * len, Math.max(0.2, BALL.y - 3 - 16 * hash(s, 3)), BALL.z + Math.sin(a) * len * 0.5 + 6), f + i * 31, 2.2, 90);
      });
      top.light.intensity = 160 * power * (0.6 + 0.4 * hash(f, 9)); top.halo.scale.setScalar(1 + 0.5 * hash(f, 4));
    };
    for (let i = 0; i < 5; i++) day.add(crate(0.7 + 0.3 * hash(i, 2)), 2.6 + (i % 3) * 1.0, i > 2 ? 0.75 : 0, -3.5 - (i % 2) * 0.9, hash(i, 1));

    // ---- the lab
    const lab = R.set("lab", makeEnv({ sky: "indoorDark", exposure: 1.25 }));
    room(lab, { w: 22, d: 20, h: 9.5, wall: "#8a6846", windows: 0, floorColor: "#c9a878" });
    const C = V(0, 0, -3.5);
    for (const y of [1.55, 1.85]) { const r = torus(5.2, 0.13, copper(), 64); r.rotation.x = Math.PI / 2; lab.add(r, C.x, y, C.z); }
    for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; lab.add(block(0.16, 1.9, 0.16, wood("#6a4c34")), C.x + Math.cos(a) * 5.2, 0, C.z + Math.sin(a) * 5.2); }
    lab.add(cyl(1.3, 1.5, 0.4, wood("#5a4030"), 24), C.x, 0.2, C.z);
    lab.add(cyl(0.9, 0.9, 5.4, mat("#d9a066", { rough: 0.6 }), 28), C.x, 3.1, C.z);
    for (let i = 0; i < 16; i++) { const r = torus(0.92, 0.035, copper(), 28); r.rotation.x = Math.PI / 2; lab.add(r, C.x, 0.7 + i * 0.32, C.z); }
    const TOP = V(C.x, 6.6, C.z);
    lab.add(sph(0.95, steel(), 28), TOP.x, TOP.y, TOP.z);
    const lamps = [[-6, 2], [6, 2], [0, 6]].map(([x, z]) => { lab.add(bar(V(x, 9.5, z), V(x, 7.2, z), 0.02, mat("#222222"))); return lab.add(glowBall("#ffcf8a", 0.16, 26, 16, 1.2), x, 7.1, z); });
    lab.add(table(2.4, 0.9, 0.9), 7, 0, 1.5, 0.3);
    for (let i = 0; i < 5; i++) lab.add(cyl(0.11, 0.11, 0.34, mat("#b8d8d0", { rough: 0.2, opacity: 0.8 }), 12), 6.2 + i * 0.4, 1.12, 1.4 + 0.1 * (i % 2));
    for (let i = 0; i < 4; i++) lab.add(crate(0.8), 8.5, i > 1 ? 0.8 : 0, -4 + (i % 2) * 0.9, 0.2 * i);
    // switchboard on the left
    lab.add(block(1.6, 2.4, 0.2, wood("#4a3626")), -7.6, 0.4, -0.6, 0.5);
    const lever = grp(at(box(0.08, 0.9, 0.08, copper()), 0, 0.45, 0), at(sph(0.1, mat("#1a1a1a"), 10), 0, 0.92, 0));
    lab.add(lever, -7.45, 1.6, -0.35, 0.5);
    const labBolts = [0, 1, 2].map(() => new Bolt(lab.group, 8, "#c4d8ff", 0.045, 6));
    const coilGlow = lab.add(glowBall("#a8c4ff", 0.2, 0, 26, 3), TOP.x, TOP.y, TOP.z);
    const coilFire = (T: number, power: number) => {
      const f = Math.floor(T * 12.5);
      labBolts.forEach((b, i) => {
        if (power <= 0 || hash(Math.floor(T * 6), i + 2) > 0.75) { b.off(); return; }
        const a = hash(Math.floor(T * 3) + i * 9, 1) * Math.PI * 2;
        b.strike(TOP.clone().add(V(Math.cos(a) * 0.9, 0.2, Math.sin(a) * 0.9)), V(C.x + Math.cos(a) * 5.2, 1.9, C.z + Math.sin(a) * 5.2), f + i * 13, 1.0, 50 * power);
      });
      coilGlow.light.intensity = 70 * power * (0.5 + 0.5 * hash(f, 3)); coilGlow.halo.visible = power > 0;
      lamps.forEach((l, i) => { l.light.intensity = 26 * (power > 0 ? 0.75 + 0.25 * hash(f, i + 5) : 1); });
    };

    // ---- the town at night
    const tw = R.set("town", makeEnv({ sky: "night", ground: "cobble" }));
    town(tw, -8, 6, { lit: 0.75, spread: 5.4, seed: 3 });
    town(tw, -19, 7, { lit: 0.6, spread: 6, seed: 8, minH: 6, maxH: 9 });
    const tl = [[-3.4, -2.5], [3.6, -3.5]].map(([x, z]) => tw.add(lamp(3.4, "#ffd28a", 18), x, 0, z));
    const sparks = [0, 1, 2, 3].map(() => new Bolt(tw.group, 4, "#bcd4ff", 0.02, 6));
    tw.add(table(1.6, 0.8, 0.85), 1.5, 0, 1.2, -0.2);
    const bulbs = [0, 1, 2].map((i) => { const b = tw.add(glowBall("#fff0b0", 0.13, 0, 6, 0.9), 1.05 + i * 0.45, 1.06, 1.2 - 0.09 * i); b.add(at(cyl(0.05, 0.05, 0.1, steel(), 8), 0, -0.14, 0)); return b; });
    const pony = tw.add(horse("#8a5a36"), -20, 0, -1.5);
    const pony2 = tw.add(horse("#3a2c26", 0.92), -24, 0, -3);
    const flies = [0, 1, 2].map((i) => {
      const w = () => new THREE.Mesh(new THREE.CircleGeometry(0.12, 12, -0.9, 1.8), new THREE.MeshBasicMaterial({ color: i % 2 ? "#ffb347" : "#ffe27a", side: THREE.DoubleSide, fog: false }));
      const a = w(), b = w(); b.rotation.y = Math.PI; const g = noInk(grp(a, b)); const gl = glowBall("#6aa8ff", 0.03, 2.5, 3, 0.7); g.add(gl); tw.group.add(g); return { g, a, b };
    });

    // ---- the power station
    const ps = R.set("power", makeEnv({ sky: "indoorDark", exposure: 1.2 }));
    room(ps, { w: 16, d: 14, h: 7, wall: "#9a6a50", brickWall: true, floor: "concrete", floorColor: "#b9b2a8", windows: 2, winGlow: "#3a4a78", winK: 0.6, trim: "#3a3028" });
    const dyn = grp(at(block(4.2, 0.5, 2.4, mat("#3c4048", { metal: 0.4, rough: 0.6 })), 0, 0, 0));
    const drum = cyl(1.3, 1.3, 2.2, mat("#4a5560", { metal: 0.7, rough: 0.45 }), 28); drum.rotation.z = Math.PI / 2; drum.position.set(0, 1.9, 0); dyn.add(drum);
    for (const x of [-0.7, 0, 0.7]) { const c = torus(1.34, 0.09, copper(), 28); c.rotation.y = Math.PI / 2; c.position.set(x, 1.9, 0); dyn.add(c); }
    const wheel = torus(1.5, 0.14, steel(), 32); wheel.rotation.y = Math.PI / 2; wheel.position.set(1.7, 1.9, 0); dyn.add(wheel);
    for (let i = 0; i < 4; i++) { const sp = box(0.08, 2.9, 0.08, steel()); sp.position.set(1.7, 1.9, 0); sp.rotation.x = (i * Math.PI) / 4; dyn.add(sp); }
    ps.add(dyn, 0.6, 0, -2.5, 0.35);
    const fire = ps.add(glowBall("#ff8a30", 0.4, 60, 16, 3.5), 0.4, 2.6, -2.3);
    fx.embers(ps, 0.4, 2.2, -2.3, 0.9, "#ffb050", 140, 3.5); fx.smoke(ps, 0.4, 3, -2.3, { spread: 0.9, height: 4, opacity: 0.2, color: "#3a3632" });
    const psBolts = [0, 1].map(() => new Bolt(ps.group, 5, "#ffd070", 0.03, 5));
    const burn = (T: number) => {
      const f = Math.floor(T * 12.5); fire.light.intensity = 70 * (0.6 + 0.4 * hash(f, 2)); fire.core.scale.setScalar(1 + 0.5 * hash(f, 3)); wheel.rotation.x = T * 2;
      psBolts.forEach((b, i) => { if (hash(Math.floor(T * 7), i) > 0.5) b.off(); else b.strike(V(0.2, 2.6, -2.2), V(-1.5 + 3.4 * hash(f, i + 4), 0.6 + 2 * hash(f, i + 6), -1.2), f + i * 5, 0.4, 14); });
    };

    R.label("arrive", "COLORADO SPRINGS", "1899");
    R.label("coil", "49 FEET ACROSS", "the largest Tesla coil ever built");
    R.label("bolts", "135 FEET", "of artificial lightning", { style: "big" });
    R.label("six", "6 MILES AWAY");
    R.label("end", "1904");

    R.shot("hook", "night", {
      cam: cam.push([1.6, 1.5, 12.5], [0.9, 1.5, 10], [0, 8.4, -16], undefined, 48),
      hero: (c) => ({ sx: -0.5, sd: 8.6, look: 0.5, arm: 0.9, expr: c.t < 2.4 ? "grin" : "wow" }),
      act: (c) => storm(c.T, c.t > 1.2 ? 1 : 0), shake: (c) => (c.t > 1.2 ? 0.05 : 0), cInf: 4,
    });
    R.shot("hook2", "town", {
      cam: cam.push([0, 2.2, 9], [0, 2.6, 12], [0, 2.6, -8], undefined, 44),
      hero: { sx: -0.45, sd: 6.5, look: 0.3, expr: "shock", pose: "handsUp" },
      act: (c) => { const k = 1 - smooth((c.t - 0.9) / 0.5); setLit(tw.group, k); tl.forEach((l) => (l.light.intensity = 18 * k)); },
    });
    R.shot("arrive", "day", {
      cam: cam.orbit([0, 2.6, -6], 15, 26, 8, 2.2, 44),
      hero: (c) => ({ sx: lerp(-1.3, -0.35, smooth(c.u * 1.4)), sd: 9, walk: c.u < 0.7 ? 1 : 0, look: 0.6, expr: "smile", arm: c.u > 0.7 ? 0.7 : 0 }),
    });
    R.shot("arrive2", "day", {
      cam: cam.push([0.6, 1.7, 7.4], [0.2, 1.6, 6.2], [0, 1.5, 2]),
      hero: { sx: 0.5, sd: 5.6, look: -0.7, expr: "skeptic" },
      cast: (c) => [{ who: "tesla", sx: -0.5, sd: 5.9, look: 0.6, expr: c.t > 0.9 ? "idea" : "focus", arm: 0.8, comicFx: c.t > 0.9 ? "spark" : "none" }],
    });
    R.shot("coil", "lab", {
      cam: cam.crane(3.4, 11, 1.3, 4.6, [0, 3.4, -3.5], 46),
      hero: { sx: -0.5, sd: 7, look: 0.6, arm: 0.9, expr: "wow" }, act: (c) => coilFire(c.T, 0), cInf: 5,
    });
    R.shot("coil2", "lab", {
      cam: cam.orbit([0, 5.8, -3.5], 6.5, -30, 20, 6.4, 40), hero: null,
      act: (c) => coilFire(c.T, 0.35), focus: [0, 6.4, -3.5], cInf: 8,
    });
    R.shot("switch", "lab", {
      cam: cam.push([-4.2, 1.8, 6.2], [-5.4, 1.7, 4.4], [-6.6, 1.5, 0]),
      hero: null,
      cast: (c) => [{ who: "tesla", sx: 0.55, sd: 5.4, look: -0.8, pose: "point", expr: "stern" }, { who: "czito", at: [-6.6, 0, 0.3], look: -0.6, arm: c.t > 1.2 ? 1 : 0.3, expr: c.t > 1.6 ? "cringe" : "focus" }],
      act: (c) => { lever.rotation.z = lerp(0.9, -0.9, smooth((c.t - 1.2) / 0.3)); coilFire(c.T, smooth((c.t - 1.5) / 0.6)); },
      focus: [-6.4, 1.5, 0.4],
    });
    R.shot("bolts", "night", {
      cam: cam.push([-1.4, 1.3, 9.5], [-0.6, 1.6, 12], [0, 9.5, -16], undefined, 50),
      hero: (c) => ({ sx: 0.5, sd: 9, look: -0.5, expr: c.t < 3 ? "shock" : "panic", pose: "handsUp", hatPopY: 60 * pulse(c.t, 0.2, 0.1, 0.3, 0.4), comicFx: "exclaim" }),
      act: (c) => storm(c.T, 1.3), shake: () => 0.09, cInf: 4,
    });
    R.shot("bolts2", "night", {
      cam: cam.push([13, 5, 26], [9, 7, 32], [0, 10, -16], undefined, 44), hero: null, act: (c) => storm(c.T, 1.3), focus: [0, 10, -16], cInf: 3,
    });
    R.shot("town", "town", {
      cam: cam.push([-1.6, 1.5, 8.6], [0.6, 1.4, 7.2], [0, 1.2, -1]),
      hero: (c) => ({ sx: -0.55, sd: 5.2, look: 0.6, arm: c.t > 2.6 ? 0.9 : 0, expr: c.t > 2.6 ? "shock" : "whisper" }),
      act: (c) => {
        setLit(tw.group, 1); tl.forEach((l) => (l.light.intensity = 18));
        const f = Math.floor(c.T * 12.5);
        for (let i = 0; i < 4; i++) {
          const x = 0.4 + i * 1.25 - c.t * 0.12, z = -1.6 - (i % 2) * 1.5, hop = c.t > 2.4 && hash(Math.floor(c.T * 3), i) < 0.5;
          crowd.put({ x, z, y: hop ? 0.18 : 0, outfit: i, mode: "stroll", phase: c.T * 1.4 + i * 0.4, expr: c.t > 2.4 ? (i % 2 ? "shock" : "nervous") : "neutral", look: -1 });
          if (c.t > 2.4 && hop) sparks[i].strike(V(x - 0.12, 0.24, z + 0.05), V(x - 0.3 + 0.5 * hash(f, i), 0.01, z + 0.2), f + i, 0.07, 3); else sparks[i].off();
        }
      },
    });
    R.shot("bulbs", "town", {
      cam: cam.push([2.6, 1.6, 4.6], [1.9, 1.45, 3.5], [1.5, 1.05, 1.2]),
      hero: { sx: -0.55, sd: 4.2, look: 0.8, arm: 0.7, expr: "confused" },
      act: (c) => { sparks.forEach((s) => s.off()); bulbs.forEach((b, i) => { const k = smooth((c.t - 0.5 - i * 0.25) / 0.4) * (0.8 + 0.2 * Math.sin(c.T * 9 + i)); b.light.intensity = 9 * k; b.core.scale.setScalar(0.7 + 0.5 * k); b.halo.scale.setScalar(0.2 + k); }); },
      focus: [1.5, 1.05, 1.2], cInf: 9,
    });
    R.shot("horses", "town", {
      cam: cam.push([3.4, 1.4, 8.5], [3.0, 1.5, 9.5], [0, 1.4, -2], [1, 1.4, -2]),
      hero: (c) => ({ sx: 0.5, sd: 5.2, look: lerp(-0.9, 0.9, smooth(c.u * 1.5 - 0.2)), expr: "shock", hatPopY: 40 * pulse(c.t, 0.6, 0.1, 0.2, 0.3) }),
      act: (c) => { pony.position.x = -9 + c.t * 6.5; pony.position.y = 0.12 * Math.abs(Math.sin(c.T * 9)); pony2.position.x = -13 + c.t * 6.2; pony2.position.y = 0.12 * Math.abs(Math.sin(c.T * 9 + 1)); gallop(pony, c.T); gallop(pony2, c.T + 0.4); bulbs.forEach((b) => (b.light.intensity = 0)); },
      shake: (c) => 0.03 * pulse(c.t, 0.8, 0.3, 1.2, 0.6),
    });
    R.shot("butterfly", "town", {
      cam: cam.orbit([-3.4, 2.7, -2.5], 5.4, 10, 40, 2.2, 38),
      hero: { sx: 0.45, sd: 5.5, look: -0.7, expr: "wow" },
      act: (c) => { pony.position.x = pony2.position.x = -30; flies.forEach((f, i) => { const a = c.T * 1.6 + i * 2.1; f.g.position.set(-3.4 + Math.cos(a) * 0.9, 3.0 + 0.25 * Math.sin(a * 2.3 + i), -2.5 + Math.sin(a) * 0.9); f.g.rotation.y = -a; const w = 0.9 * Math.sin(c.T * 22 + i); f.a.rotation.x = w; f.b.rotation.x = -w; }); },
      focus: [-3.4, 3.0, -2.5], cInf: 10,
    });
    R.shot("dark", "lab", {
      cam: cam.push([2.2, 2.2, 10], [1.2, 1.8, 7.6], [0, 2.6, -3.5]),
      hero: { sx: 0.6, sd: 5.4, look: -0.6, expr: "whisper" },
      cast: (c) => [{ who: "tesla", sx: -0.45, sd: 7, look: c.t < 1.6 ? 0.6 : -0.2, expr: c.t < 1.6 ? "shock" : "confused" }],
      act: (c) => { coilFire(c.T, 1 - smooth((c.t - 0.5) / 0.25)); lever.rotation.z = -0.9; },
    });
    R.shot("furious", "lab", {
      cam: cam.push([0, 1.7, 9], [0, 1.75, 7.6], [0, 1.6, 2.6]),
      hero: null,
      cast: (c) => [{ who: "tesla", sx: 0, sd: 4.6, look: 0.2, expr: c.u < 0.55 ? "angry" : "confused", comicFx: c.u < 0.55 ? "squiggles" : "none", pose: c.u < 0.55 ? "crossedArms" : "default" }],
      act: (c) => coilFire(c.T, 0), cInf: 9,
    });
    R.shot("dynamo", "power", {
      cam: cam.push([-2.4, 1.6, 8.2], [-1.4, 1.9, 6.6], [0.5, 1.9, -2.5]),
      hero: { sx: -0.55, sd: 5, look: 0.7, expr: "cringe", arm: 0.6 }, act: (c) => burn(c.T), shake: () => 0.02,
    });
    R.shot("blackout", "town", {
      cam: cam.crane(0, 13, 3, 6.5, [0, 3.2, -10], 46), hero: null,
      act: (c) => { const k = 1 - smooth((c.t - 0.4) / 0.6); setLit(tw.group, k); tl.forEach((l) => (l.light.intensity = 18 * k)); flies.forEach((f) => f.g.position.set(0, -5, 0)); bulbs.forEach((b) => (b.light.intensity = 0)); },
      focus: [0, 3, -9], cInf: 2,
    });
    R.shot("six", "power", {
      cam: cam.orbit([0.5, 1.9, -2.5], 7.5, 35, -15, 2.4, 42),
      hero: { sx: 0.55, sd: 4.6, look: -0.7, expr: "deadpan" },
      cast: () => [{ who: "tesla", sx: -0.5, sd: 5.4, look: 0.6, expr: "cringe", pose: "handsUp" }],
      act: (c) => burn(c.T),
    });
    R.shot("end", "day", {
      cam: cam.push([4.6, 1.8, 8.5], [3.6, 2.1, 10.5], [1.5, 2.6, -8], undefined, 42),
      hero: { sx: -0.45, sd: 6, look: 0.6, expr: "sad", arm: 0.5 },
    });
    R.shot("last", "night", {
      cam: cam.crane(0, 13, 1.4, 3.4, [0, 9, -16], 48, 15),
      hero: { sx: 0.3, sd: 10, facing: "back", look: 0, expr: "smile" },
      act: (c) => storm(c.T, 0.9), shake: () => 0.03, cInf: 3,
    });
  },
};
