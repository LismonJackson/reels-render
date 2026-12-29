// Bath County, Kentucky, 3 March 1876: the Kentucky meat shower.
import * as THREE from "three";
import { ReelDef, makeEnv, room, cam, view, V, mat, glowMat, box, block, cyl, sph, post3, bar, at, grp, noInk, pulse, hash, smooth, lerp, fx, tree, house, fence, glowBall, table, bird, crate } from "../kit";

export const meatshower: ReelDef = {
  id: "meatshower", title: "The day it rained meat in Kentucky", outfit: "jungle",
  build(R) {
    R.actor("doc", { outfit: "rival", glasses: true, mustache: "#4a3a2a" });
    const crowd = R.extras(8);
    const farm = R.set("farm", makeEnv({ sky: "day", ground: "grass", hills: true, clouds: 5 }));
    farm.add(house(6, 3.6, 5, { wall: "#e8dcc0", roof: "#7a4a36" }), -5.5, 0, -13); farm.add(house(5, 4.4, 6, { wall: "#a8402c", roof: "#4a3a34", door: false }), 7, 0, -17);
    farm.add(fence(V(-14, 0, -8), V(14, 0, -8), 1.1)); for (let i = 0; i < 8; i++) farm.add(tree(5 + 3 * hash(i, 1), "round", undefined, i), -18 + i * 5.2, 0, -24 - 3 * hash(i, 2));
    farm.add(grp(at(sph(0.6, mat("#2a2a2c", { metal: 0.5, rough: 0.6 }), 16), 0, 0.75, 0), ...[0, 2.1, 4.2].map((a) => bar(V(Math.cos(a) * 0.3, 2.0, Math.sin(a) * 0.3), V(Math.cos(a) * 0.9, 0, Math.sin(a) * 0.9), 0.03, mat("#3a3a3a")))), 1.6, 0, -4.4);
    farm.add(glowBall("#ff9a40", 0.16, 8, 5, 0.8), 1.6, 0.2, -4.4); fx.smoke(farm, 1.6, 1.3, -4.4, { spread: 0.25, height: 3, opacity: 0.12, count: 80 });
    const meatM = mat("#a83a34", { rough: 0.5 }), fatM = mat("#d88a7a", { rough: 0.5 });
    const chunks = Array.from({ length: 40 }, (_, i) => farm.add(box(0.2 + 0.12 * hash(i, 3), 0.1, 0.18 + 0.1 * hash(i, 4), i % 4 ? meatM : fatM), 0, -5, 0));
    /** k = how hard it is raining (0..1); landed = pieces already lying on the grass (0..1) */
    const rain = (T: number, k: number, landed = 0) => chunks.forEach((c, i) => {
      const x = -6 + 12 * hash(i, 5), z = -11 + 11 * hash(i, 6);
      if (i < 40 * landed * 0.5) { c.visible = true; c.position.set(x * 0.8, 0.05, z); c.rotation.set(0, i, 0); return; }
      const u = (T * (0.35 + 0.2 * hash(i, 7)) + hash(i, 8)) % 1; c.visible = i < 40 * k; c.position.set(x, 13 * (1 - u * u), z); c.rotation.set(T * 3 + i, i, T * 2);
    });
    const birds = Array.from({ length: 7 }, (_, i) => farm.add(bird("vulture"), 0, 20, -8));
    const circle = (T: number, y = 13, r = 6, show = true) => birds.forEach((b, i) => { const a = T * 0.5 + (i / 7) * Math.PI * 2; b.visible = show; b.position.set(Math.cos(a) * r, y + 0.6 * Math.sin(T + i), -8 + Math.sin(a) * r * 0.7); b.rotation.y = -a - Math.PI / 2; b.wings.forEach((w, j) => (w.rotation.x = (j ? -1 : 1) * 0.25 * Math.sin(T * 3 + i))); b.legs.forEach((l) => (l.rotation.z = 1.4)); });
    farm.reset = (T) => { rain(T, 0); circle(T, 13, 6, false); };
    // ---- the laboratory
    const lab = R.set("lab", makeEnv({ sky: "indoor" }));
    room(lab, { w: 13, d: 13, h: 5.5, wall: "#c8c0a8", windows: 2, floorColor: "#b89868" }); lab.add(table(3.4, 1.2, 0.95, "#6a4630"), 0, 0, -3.4);
    lab.add(grp(block(0.5, 0.08, 0.4, mat("#2a2a2a")), at(post3(0.035, 0.6, mat("#b8862c", { metal: 0.8 })), -0.1, 0.08, 0), at(cyl(0.07, 0.06, 0.5, mat("#b8862c", { metal: 0.8, rough: 0.3 }), 12), 0.04, 0.55, 0)), -0.5, 0.98, -3.3).children[2].rotation.z = -0.4;
    const vial = lab.add(grp(cyl(0.11, 0.11, 0.42, mat("#cfe8e0", { rough: 0.1, opacity: 0.6 }), 14), at(cyl(0.07, 0.07, 0.16, meatM, 10), 0, -0.1, 0), at(cyl(0.12, 0.12, 0.06, mat("#7a5a3a"), 12), 0, 0.24, 0)), 0.7, 1.2, -3.3);
    const jelly = lab.add(sph(0.22, mat("#7ac86a", { rough: 0.15, opacity: 0.75 }), 16), 1.2, 1.2, -3.1); const spot = lab.add(glowBall("#fff2c0", 0.01, 0, 6, 0.01), 0.7, 2.2, -2.9);
    for (let i = 0; i < 4; i++) lab.add(crate(0.7), (i % 2 ? 4.6 : -4.8), i > 1 ? 0.7 : 0, -5 + (i % 2) * 0.4, i);
    lab.reset = () => { jelly.visible = false; spot.light.intensity = 0; };

    R.label("crouch", "OLYMPIA SPRINGS, KENTUCKY", "3 March 1876");
    R.label("area", "100 × 50 YARDS");
    R.label("taste", "LAMB?  DEER?");
    R.label("nostoc", "NOSTOC?");
    R.label("micro", "LUNG · MUSCLE · CARTILAGE");
    R.label("vulture", "VULTURES", undefined, { style: "big" });
    R.label("end", "TRANSYLVANIA UNIVERSITY", "Lexington, Kentucky");

    R.shot("hook", "farm", { cam: view.two(1, 2.6, 10, -8), hero: (c) => ({ sx: -0.58, sd: 5.4, look: 0.3, expr: c.t > 2.4 ? "shock" : "smile", hatPopY: 40 * pulse(c.t, 2.4, 0.1, 0.3, 0.3) }), act: (c) => rain(c.T, smooth((c.t - 2) / 1.5)) });
    R.shot("hook2", "farm", { cam: view.talk(), hero: { sx: 0, sd: 3.8, look: 0, expr: "deadpan" }, act: (c) => rain(c.T, 1, 0.5) });
    R.shot("crouch", "farm", { cam: view.on([1.6, 1.3, -4.4], 6.2, 1.7, 0.5), hero: null,
      act: (c) => { rain(c.T, smooth((c.t - 4.5) / 2), 0); crowd.put({ x: 0.5, z: -4.2, outfit: 1, mode: "stand", expr: c.t > 5 ? "shock" : "smile", look: 1, wave: c.t > 5 ? 1 : 0.3 + 0.2 * Math.sin(c.T * 3) }); } });
    R.shot("area", "farm", { cam: view.top(16, -6, 6), hero: null, act: (c) => rain(c.T, 1, smooth(c.u * 1.4)) });
    R.shot("taste", "farm", { cam: view.two(-1, 1.5, 9, -4), hero: { sx: 0.62, sd: 5, look: -0.6, expr: "cringe" },
      act: (c) => { rain(c.T, 0, 1); for (let i = 0; i < 2; i++) crowd.put({ x: -1.6 + i * 1.3, z: -3 - i * 0.5, outfit: i * 2, mode: "stand", expr: c.t > 2.2 ? (i ? "lick" : "smile_closed") : "nervous", look: i ? -1 : 1, wave: 0.2 }); } });
    R.shot("smell", "farm", { cam: view.two(1, 1.5, 9, -4), hero: { sx: -0.6, sd: 5, look: 0.6, expr: "cringe" }, act: (c) => { rain(c.T, 0, 1); crowd.put({ x: 1.4, z: -3.2, outfit: 4, mode: "stand", expr: "pained", tilt: 6 * Math.sin(c.T * 3), wave: 0.9 }); } });
    R.shot("news", "farm", { cam: view.arc([0, 1.4, -4], 9, -14, 14, 1.9), hero: { sx: -0.5, sd: 5, look: 0.4, expr: "smile", arm: 0.7 }, act: (c) => rain(c.T, 0, 1) });
    R.shot("nostoc", "lab", { cam: view.two(1, 1.5, 8.5, -3.4), hero: { sx: -0.62, sd: 4.6, look: 0.6, expr: "skeptic" },
      cast: () => [{ who: "doc", at: [1.9, 0, -4.2], look: -0.5, expr: "smug", arm: 0.8 }], act: (c) => { jelly.visible = true; jelly.scale.setScalar(1 + 0.3 * Math.sin(c.T * 2)); } });
    R.shot("micro", "lab", { cam: view.on([0, 1.3, -3.3], 4.6, 1.7, 0.3, 38), hero: null,
      cast: (c) => [{ who: "doc", at: [-1.5, 0, -4.1], look: 0.7, expr: c.t > 3 ? "shock" : "focus", arm: 0.5, hatPopY: 30 * pulse(c.t, 3, 0.1, 0.2, 0.3) }], act: () => { spot.light.intensity = 10; } });
    R.shot("how", "farm", { cam: view.low(9, 9, -8, 50), hero: { sx: -0.5, sd: 6, look: 0.2, expr: "confused", pose: "handsUp" }, act: (c) => rain(c.T, 0, 1) });
    R.shot("vulture", "farm", { cam: view.low(11, 9, -8, 52), hero: { sx: -0.55, sd: 6.4, look: 0.4, expr: "idea", arm: 0.9 }, act: (c) => { rain(c.T, 0, 1); circle(c.T); } });
    R.shot("vomit", "farm", { cam: cam.push([0, 9, 4], [0, 10.5, 2], [0, 13, -8], undefined, 40), hero: null, act: (c) => { circle(c.T * 0.6, 13, 5); rain(c.T, smooth((c.t - 2.5) / 3) * 0.5); }, focus: [0, 13, -8] });
    R.shot("flock", "farm", { cam: view.wide(7, 15, 2.2, -8, 52), hero: { sx: -0.6, sd: 6.6, look: 0.3, expr: "laugh" }, act: (c) => { circle(c.T, 13, 6); rain(c.T, 1, 0.4); } });
    R.shot("sure", "farm", { cam: view.talk(), hero: { sx: 0, sd: 3.8, look: 0, expr: "skeptic", pose: "handsUp" }, act: (c) => rain(c.T, 0, 1) });
    R.shot("end", "lab", { cam: view.on([0.7, 1.25, -3.3], 4.2, 1.6, -0.4, 36), hero: { sx: 0.66, sd: 3.4, look: -0.7, expr: "proud", arm: 0.8 }, act: () => { spot.light.intensity = 14; } });
    void glowMat; void lerp;
  },
};
