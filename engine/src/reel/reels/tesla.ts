// Tesla at Colorado Springs, 1899 (version 2, script approved 29 Dec): told as a voice-over, played by characters and objects made for it.
// Sets: the barn by night and by day, the empty hill, the lab with the coil, the town, the power station.
import * as THREE from "three";
import {
  ReelDef, Env, makeEnv, room, cam, tree, rock, lamp, house, town, setLit, horse, gallop, Bolt, V, crate, table, telegraphPole, glowBall, fx,
  mat, glowMat, box, block, cyl, sph, torus, blob, post3, bar, at, grp, noInk, pulse, hash, smooth, lerp,
} from "../kit";
import { CAST } from "../characters";
import { knifeSwitch, setSwitch, switchGrip, waterPump, setPump, dynamo, setDynamo, butterfly, flap, shodHorse, crateStack } from "../objects";

const copper = () => mat("#c8793a", { metal: 0.85, rough: 0.35 });
const wood = (c = "#9a7048") => mat(c, { rough: 0.9 });
const steel = () => mat("#8a929c", { metal: 0.8, rough: 0.4 });
const BALL = V(0, 19.3, -16);

function barn(sky: "night" | "golden", built = true): Env {
  const e = makeEnv({ sky, ground: "dirt", groundColor: sky === "night" ? "#8f8062" : "#c9ad78", hills: true, clouds: sky === "golden" ? 4 : 0 });
  if (built) {
    e.add(house(10, 6, 12, { wall: "#9a7048", roof: "#5a4034", lit: sky === "night" ? 0.7 : 0, floors: 2 }), 0, 0, -16);
    e.add(block(2.4, 4.2, 2.4, wood("#8a6240")), 0, 6, -16);
    e.add(post3(0.12, 8.6, wood("#6a4c34")), 0, 10.2, -16);
    e.add(sph(0.62, copper()), BALL.x, BALL.y, BALL.z);
    for (const s of [-1, 1]) e.add(bar(V(0, 15, -16), V(s * 5, 6.2, -16), 0.03, mat("#3a3a3a")));
  } else {
    // what is left in 1904: the stone footing, a few posts, loose planks
    e.add(block(10.4, 0.35, 12.4, mat("#8d8478", { rough: 1 })), 0, 0, -16);
    for (const [x, z, h] of [[-4.8, -10.4, 2.6], [4.8, -10.4, 1.4], [-4.8, -21.6, 3.2], [4.8, -21.6, 0.9]] as [number, number, number][]) e.add(block(0.3, h, 0.3, wood("#6a4c34")), x, 0.35, z);
    for (let i = 0; i < 7; i++) e.add(box(2.6 + hash(i, 7), 0.07, 0.3, wood("#8a6240")), -3 + 6 * hash(i, 8), 0.42 + 0.02 * i, -13 - 6 * hash(i, 9), 3 * hash(i, 10));
  }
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
    // the people of this story, each drawn for it (reel/characters.ts); nobody speaks: the narration is a voice-over
    const T_NOTE = CAST.tesla("notebook"), T_LAMP = CAST.tesla("lantern");
    R.actor("tesla", { design: CAST.tesla(), scale: 1.1, talk: false });
    R.actor("assistant", { design: CAST.assistant(), talk: false });
    R.actor("townsman", { design: CAST.townsman(), talk: false });
    R.actor("townswoman", { design: CAST.townswoman(), scale: 0.96, talk: false });
    R.actor("stableBoy", { design: CAST.stableBoy(), scale: 0.86, talk: false });
    R.actor("engineer", { design: CAST.engineer(), talk: false });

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
    day.add(crateStack(), 3.6, 0, -4.2, -0.3);
    R.set("hill", barn("golden", false));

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
    // the knife switch by the left wall (reel/objects.ts)
    const sw = lab.add(knifeSwitch(), -7.3, 0, 1.7, 0.7);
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
    const tl = [[-5.4, -2.5], [3.6, -3.5]].map(([x, z]) => tw.add(lamp(3.4, "#ffd28a", 18), x, 0, z));
    const sparks = [0, 1, 2, 3].map(() => new Bolt(tw.group, 5, "#bcd4ff", 0.026, 7));
    const tbl = tw.add(table(1.6, 0.8, 0.85), 1.5, 0, 1.2, -0.2);
    const bulbs = [0, 1, 2].map((i) => { const b = tw.add(glowBall("#fff0b0", 0.13, 0, 6, 0.9), 1.05 + i * 0.45, 1.06, 1.2 - 0.09 * i); b.add(at(cyl(0.05, 0.05, 0.1, steel(), 8), 0, -0.14, 0)); b.add(sph(0.12, mat("#cfd6d2", { rough: 0.15, opacity: 0.55 }), 14)); return b; });
    const pony = tw.add(shodHorse(horse("#8a5a36")), -20, 0, -1.6);
    const pump = tw.add(waterPump(), -2.2, 0, 0.6);
    const flies = [0, 1, 2].map((k) => { const f = butterfly(["#e8a23a", "#f2f2ea", "#d9603a"][k]); f.halo.visible = true; f.tips.forEach((t) => (t.visible = true)); f.visible = false; tw.group.add(noInk(f)); return f; });
    /** the pump lever in the taps shot: one short push down in the first half second (see setPump) */
    const PUMP_K = (t: number) => 0.12 * (1 - smooth(t / 0.45));
    /** the town's resting state: lamps lit, no sparks, bulbs off, no butterflies, the horse out of sight */
    const calm = () => { setLit(tw.group, 0.75); tl.forEach((l) => (l.light.intensity = 18)); sparks.forEach((b) => b.off()); bulbs.forEach((b) => { b.light.intensity = 0; b.halo.visible = false; b.core.visible = false; }); flies.forEach((f) => (f.visible = false)); pony.position.set(-30, 0, -1.6); pony.rotation.set(0, 0, 0); setPump(pump, 0.3); tbl.visible = pump.visible = true; bulbs.forEach((b) => (b.visible = true)); };

    // ---- the power station
    const ps = R.set("power", makeEnv({ sky: "indoorDark", exposure: 1.2 }));
    room(ps, { w: 16, d: 14, h: 7, wall: "#9a6a50", brickWall: true, floor: "concrete", floorColor: "#b9b2a8", windows: 2, winGlow: "#3a4a78", winK: 0.6, trim: "#3a3028" });
    const dyn = ps.add(dynamo(), 0.4, 0, -2.6, 0.5, 1.5);   // reel/objects.ts, half as big again: a works machine
    const fire = ps.add(glowBall("#ff8a30", 0.25, 0, 14, 2.2), -0.4, 2.2, -2.2);
    const psBolts = [0, 1].map(() => new Bolt(ps.group, 5, "#ffd070", 0.03, 5));
    /** k = 0 the dynamo runs, k = 1 it has burned out: smoke, a spark at the brushes, a dull glow */
    const burn = (T: number, k: number) => {
      const f = Math.floor(T * 12.5); setDynamo(dyn, T, k); fire.light.intensity = 40 * k * (0.6 + 0.4 * hash(f, 2)); fire.halo.visible = k > 0;
      psBolts.forEach((b, i) => { if (k <= 0 || hash(Math.floor(T * 7), i) > 0.5) b.off(); else b.strike(V(-0.5, 1.5, -2.1), V(-1.6 + 2.4 * hash(f, i + 4), 0.5 + 1.6 * hash(f, i + 6), -1.2), f + i * 5, 0.35, 12); });
    };

    const LAB_H = lab.hemi.intensity, LAB_S = lab.sun.intensity, labReset = lab.reset;
    lab.reset = (T) => { labReset?.(T); lab.hemi.intensity = LAB_H; lab.sun.intensity = LAB_S; };

    R.label("hook", "135 FEET", "of artificial lightning", { style: "big", dt: 5.0, dur: 2.6 });
    R.label("air", "COLORADO SPRINGS", "1899");
    R.label("coil", "MAGNIFYING TRANSMITTER", "Tesla's name for it", { dt: 2.4 });
    R.label("six", "6 MILES AWAY", "by his own account, 1917");
    R.label("torn", "1904");

    const quiet = () => { bolts.forEach((b) => b.off()); top.light.intensity = 0; top.halo.visible = false; };

    // 1 hook: the barn at night, the first bolt at "lightning", the big one at "a hundred and thirty five feet"
    R.shot("hook", "night", {
      cam: cam.push([2.4, 1.4, 15], [1.2, 1.6, 11], [0, 7.6, -16], [0, 9.4, -16], 50), hero: null,
      act: (c) => { top.halo.visible = true; storm(c.T, c.t > 2.1 ? (c.t > 5 ? 1 : 0.55) : 0); }, shake: (c) => (c.t > 5 ? 0.05 : c.t > 2.1 ? 0.02 : 0), cInf: 4,
    });
    // 2 name: Tesla in front of his barn, the flashes behind him
    R.shot("name", "night", {
      cam: cam.push([0.9, 1.5, 6.6], [0.5, 1.55, 5.4], [0.2, 2.5, -4], undefined, 42), hero: null,
      cast: (c) => [{ who: "tesla", at: [0.15, 0, 0.8], look: c.t > 3 ? -0.5 : 0.1, expr: c.t > 3 ? "smug" : "proud", pose: c.t > 3 ? "crossedArms" : "default", arm: 0.2 }],
      act: (c) => { top.halo.visible = true; storm(c.T, 0.7); }, cInf: 5,
    });
    // 3 air: he arrives by day and looks up at the sky
    R.shot("air", "day", {
      cam: cam.orbit([0.8, 2.2, -4], 13.5, 22, 14, 2.0, 44), hero: null,
      cast: (c) => [{ who: "tesla", sx: lerp(-0.52, -0.16, smooth(c.u * 1.5)), sd: 6.4, walk: c.u < 0.66 ? 1 : 0, look: c.u < 0.66 ? 0.8 : 0.2, expr: c.u < 0.66 ? "smile" : "wow" }],
    });
    // 4 volts: close on Tesla with his notebook
    R.shot("volts", "day", {
      cam: cam.push([0.5, 1.65, 5.2], [0.3, 1.65, 4.4], [0.1, 1.6, 0.5], undefined, 40), hero: null,
      cast: (c) => [{ who: "tesla", design: T_NOTE, at: [0.1, 0, 0.5], look: 0.5, arm: 0.85, expr: c.t > 1.2 ? "idea" : "focus", comicFx: c.t > 1.2 ? "spark" : "none" }],
    });
    // 5 barn: the barn and its mast, the camera climbs to the ball
    R.shot("barn", "day", {
      cam: cam.crane(7.5, 16, 1.6, 9, [0, 9.5, -16], 50, 14), hero: null,
      cast: () => [{ who: "assistant", at: [3.6, 0, 3.2], look: -0.7, arm: 0.95, expr: "grin" }, { who: "tesla", design: T_NOTE, at: [1.9, 0, 2.2], look: 0.4, arm: 0.6, expr: "focus" }],
    });
    // 6 coil: the big coil, Tesla small beside it
    R.shot("coil", "lab", {
      cam: cam.crane(4.2, 12.5, 1.4, 5.0, [0, 3.3, -3.5], 48), hero: null,
      cast: () => [{ who: "tesla", at: [1.6, 0, 3.4], look: -0.5, arm: 0.9, expr: "proud" }],
      act: (c) => { coilFire(c.T, 0); setSwitch(sw, 0); }, cInf: 5,
    });
    // 7 switch: the assistant closes the knife switch
    R.shot("switch", "lab", {
      cam: cam.push([-4.9, 1.65, 6.1], [-5.1, 1.6, 5.5], [-6.75, 1.25, 1.7], undefined, 40), hero: null,
      // his hand stays on the grip: the arm height follows the lever (hand height = 0.737 + 0.430 * arm, in metres, for a character of scale 1)
      cast: (c) => { const k = Math.max(0, Math.min(1, (c.t - 1.6) / 0.3)); return [{ who: "assistant", at: [-6.39, 0, 1.51], look: -0.8, hold: true, arm: (switchGrip(k)[1] - 0.737) / 0.43, expr: c.t > 1.9 ? "shock" : "focus" }]; },
      act: (c) => { setSwitch(sw, (c.t - 1.6) / 0.3); coilFire(c.T, c.t > 1.95 ? 0.5 : 0); }, shake: (c) => (c.t > 1.95 ? 0.03 : 0),
    });
    // 8 fire: blue fire on the coil
    R.shot("fire", "lab", {
      cam: cam.orbit([0, 5.6, -3.5], 7.5, -28, 12, 6.0, 42), hero: null,
      act: (c) => { setSwitch(sw, 1); coilFire(c.T, 0.9); }, focus: [0, 6.2, -3.5], cInf: 8,
    });
    // 9 mast: bolts from the mast, seen from below
    R.shot("mast", "night", {
      cam: cam.push([3.2, 1.0, 5], [2.6, 1.0, 3.6], [0, 15, -16], [0, 17.5, -16], 54), hero: null,
      act: (c) => { top.halo.visible = true; storm(c.T, 1); }, shake: () => 0.06, cInf: 3,
    });
    // 10 million: the whole hill under the storm
    R.shot("million", "night", {
      cam: cam.push([-10, 3.2, 20], [-13, 4.4, 27], [0, 8, -16], undefined, 46), hero: null,
      act: (c) => { top.halo.visible = true; storm(c.T, 1); }, shake: () => 0.03, cInf: 3,
    });
    // 11 town: sparks between a man's shoes and the ground
    R.shot("town", "town", {
      cam: cam.push([0.4, 1.5, 7.4], [0.2, 1.3, 5.6], [-0.2, 1.1, 0], undefined, 42), hero: null,
      cast: (c) => { const hop = c.t > 2.6 ? Math.abs(Math.sin((c.t - 2.6) * 9)) * 0.22 : 0; return [
        { who: "townsman", at: [-0.3, hop, 0.6], look: 0.2, expr: c.t > 2.6 ? "panic" : "smile", pose: c.t > 2.6 ? "handsUp" : "default", walk: c.t < 2.2 ? 0.6 : 0 },]; },
      act: (c) => { calm(); if (c.t > 2.6) sparks.slice(0, 2).forEach((b, i) => b.strike(V(-0.3 + (i ? 0.18 : -0.18), 0.1, 0.75), V(-0.3 + (i ? 0.5 : -0.5), 0.0, 1.0), Math.floor(c.T * 12.5) + i * 7, 0.12, 10)); },
    });
    // 12 taps: the pump spits sparks
    R.shot("taps", "town", {
      cam: cam.push([-2.3, 1.5, 6.6], [-2.45, 1.45, 6.0], [-2.7, 1.1, 0.6], undefined, 42), hero: null,
      // her hand rests on the lever's knob and pushes it down once (hand height = 0.708 + 0.413 * arm for her size), then the sparks make her let go
      cast: (c) => { const y = 1.36 - 0.9 * Math.sin(0.55 - PUMP_K(c.t)); return [{ who: "townswoman", at: [-3.495, 0, 0.675], look: 0.8, ...(c.t > 0.5 ? { arm: 0, expr: "shock" as const, pose: "handsUp" } : { arm: (y - 0.708) / 0.413, hold: true, expr: "smile" as const }) }]; },
      act: (c) => { calm(); setPump(pump, PUMP_K(c.t)); if (c.t > 0.5) sparks.slice(0, 3).forEach((b, i) => b.strike(V(-1.74, 1.03, 0.6), V(-1.95 + 0.32 * i, 0.42 - 0.1 * i, 0.85 - 0.2 * i), Math.floor(c.T * 12.5) + i * 5, 0.12, 14)); },
    });
    // 13 bulbs: bulbs on a table glow with no wire
    R.shot("bulbs", "town", {
      cam: cam.push([2.3, 1.6, 6.6], [2.4, 1.5, 6.0], [2.25, 1.15, 1.1], undefined, 40), hero: null,
      cast: (c) => [{ who: "townsman", at: [2.95, 0, 1.0], look: -0.8, arm: c.t > 0.8 ? 0.8 : 0, expr: c.t > 0.8 ? "wow" : "confused" }],
      act: (c) => { calm(); bulbs.forEach((b, i) => { const k = smooth((c.t - 0.5 - i * 0.25) / 0.3); b.light.intensity = 9 * k * (0.8 + 0.2 * hash(Math.floor(c.T * 12.5), i)); b.halo.visible = b.core.visible = k > 0.05; }); },
    });
    // 14 horses: the horse bolts, the stable boy runs after it
    R.shot("horses", "town", {
      cam: cam.push([0.2, 1.6, 13.2], [0.7, 1.6, 12.6], [0.3, 1.35, 3.0], undefined, 46), hero: null,
      cast: (c) => [{ who: "stableBoy", at: [lerp(-1.45, 0.3, smooth((c.t - 2.7) / 0.9)), 0, 3.9], walk: c.t > 2.7 ? 1 : 0, look: 0.9, expr: "panic", arm: 0.95 }],
      act: (c) => {
        calm(); tbl.visible = pump.visible = false; bulbs.forEach((b) => (b.visible = false));
        const GO = 2.55, rear = c.t < 2.4 ? Math.abs(Math.sin((Math.PI * c.t) / 1.2)) : 0, d = c.t > GO ? 16 * (c.t - GO) ** 2 : 0;
        const hx = 0.7, hz = 0.72, px = 0.45 + hx * d, pz = 2.6 + hz * d;
        pony.rotation.set(0, -0.8, 0.3 * rear); pony.position.set(px, 0.2 * rear + (d > 0 ? 0.1 * Math.abs(Math.sin(c.T * 9)) : 0), pz);
        gallop(pony, c.T, d > 0 ? 14 : 4);
        if (c.t < 2.5) sparks.slice(0, 2).forEach((b, k) => { const o = k ? 0.62 : -0.62; b.strike(V(px + hx * o, 0.12 + (k ? 0.75 * rear : 0), pz + hz * o), V(px + hx * o + 0.25, 0, pz + hz * o + 0.3), Math.floor(c.T * 12.5) + k * 3, 0.1, 9); });
      },
    });
    // 15 butterfly: butterflies with blue halos around a street lamp
    R.shot("butterfly", "town", {
      cam: cam.push([4.9, 1.7, 3.4], [4.7, 1.8, 2.8], [3.6, 2.15, -3.5], undefined, 42), hero: null,
      cast: () => [{ who: "townswoman", at: [4.5, 0, -3.0], look: -0.8, expr: "wow", arm: 0.7 }],
      act: (c) => { calm(); flies.forEach((f, k) => { f.visible = true; const a = c.T * 1.5 + k * 2.1; f.scale.setScalar(1.7); f.position.set(3.6 + 0.6 * Math.cos(a), 2.55 + 0.3 * Math.sin(c.T * 2.3 + k * 1.7), -3.5 + 0.6 * Math.sin(a)); f.rotation.y = -a; flap(f, c.T, k); }); }, focus: [3.6, 2.5, -3.5], cInf: 6,
    });
    // 16 dark: the lightning stops, the lab goes dark
    R.shot("dark", "lab", {
      cam: cam.push([0.4, 1.7, 9.6], [0.8, 1.7, 8.4], [1.4, 2.4, 3.4], undefined, 42), hero: null,
      cast: (c) => [{ who: "tesla", at: [1.6, 0, 3.4], look: -0.5, expr: c.t > 1.4 ? "shock" : "proud", arm: c.t > 1.4 ? 0 : 0.8 }],
      act: (c) => { setSwitch(sw, 1); const on = c.t < 1.4; coilFire(c.T, on ? 0.9 : 0); if (!on) { lamps.forEach((l, i) => { l.light.intensity = i === 0 ? 4 : 0; }); lab.hemi.intensity = LAB_H * 0.22; lab.sun.intensity = LAB_S * 0.25; } },
    });
    // 17 furious: Tesla storms out with a lantern
    R.shot("furious", "night", {
      cam: cam.push([1.4, 1.5, 6.8], [1.0, 1.5, 5.8], [0.2, 1.6, 0], undefined, 42), hero: null,
      cast: (c) => [{ who: "tesla", design: T_LAMP, sx: lerp(-0.7, 0.05, smooth(c.u * 1.3)), sd: 5.6, walk: c.u < 0.75 ? 1 : 0, look: 0.6, arm: 0.75, expr: "angry" }],
      act: () => quiet(),
    });
    // 18 dynamo: the burned-out generator and its engineer
    R.shot("dynamo", "power", {
      cam: cam.push([-3.9, 1.9, 6.8], [-3.4, 1.8, 5.8], [-0.8, 1.5, -2.2], undefined, 44), hero: null,
      cast: (c) => [{ who: "engineer", at: [-2.35, 0, 1.3], look: 0.8, expr: c.t > 1.2 ? "angry" : "stern", pose: c.t > 3 ? "point" : "crossedArms" }],
      act: (c) => burn(c.T, c.t > 1.0 ? 1 : 0),
    });
    // 19 six: the town goes dark, window by window
    R.shot("six", "town", {
      cam: cam.push([0, 2.4, 9], [0, 3.0, 12.5], [0, 2.8, -8], undefined, 46), hero: null,
      act: (c) => { calm(); const k = 1 - smooth((c.t - 0.6) / 2.2); setLit(tw.group, k); tl.forEach((l) => (l.light.intensity = 18 * k)); },
    });
    // 20 gone: he walks away from the barn
    R.shot("gone", "day", {
      cam: cam.push([0.6, 1.7, -3.5], [0.6, 1.9, -4.5], [1.2, 1.5, 12], undefined, 44), hero: null,
      cast: (c) => [{ who: "tesla", at: [lerp(0.9, 1.3, c.u), 0, lerp(1.0, 3.2, c.u)], facing: "back", walk: 1, look: 0 }],
    });
    // 21 torn: the empty hill
    R.shot("torn", "hill", { cam: cam.orbit([0, 1.6, -14], 19, -14, 6, 3.4, 46), hero: null });
    // 22 end: Tesla from behind, watching his own storm
    R.shot("end", "night", {
      cam: cam.push([0.6, 1.6, 9.5], [0.2, 2.6, 13], [0, 6.6, -16], [0, 8.4, -16], 48), hero: null,
      cast: () => [{ who: "tesla", at: [-0.6, 0, 3.2], facing: "back", look: 0 }],
      act: (c) => { top.halo.visible = true; storm(c.T, c.t > 2.2 ? 1 : 0.35); }, shake: (c) => (c.t > 2.2 ? 0.03 : 0), cInf: 4,
    });
  },
};
