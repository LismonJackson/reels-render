// Boston, 15 January 1919: the molasses tank on Commercial Street bursts.
import * as THREE from "three";
import { ReelDef, makeEnv, room, cam, view, avenue, horse, V, crate, mat, glowMat, box, block, cyl, sph, torus, post3, at, grp, noInk, pulse, smooth, lerp, fx, truck } from "../kit";

const syrup = () => mat("#3b1c0a", { rough: 0.12, metal: 0.1 });
const steel = (c = "#5a4a40") => mat(c, { metal: 0.6, rough: 0.5 });
const BRICK = ["#a85a44", "#8f4a3a", "#b86a4e", "#9a5a48", "#7f4636"];
const TK = V(0, 0, -13);

export const molasses: ReelDef = {
  id: "molasses", title: "The Great Molasses Flood", outfit: "keeper",
  build(R) {
    const crowd = R.extras(6);
    // ---- the street (stage: tank at the end of the avenue)
    const st = R.set("street", makeEnv({ sky: "storm", ground: "cobble", fog: ["#aab4bc", 34, 160], exposure: 1.15 }));
    const rows = avenue(st, { palette: BRICK, half: 7.5, seed: 4, minH: 5, maxH: 9, lit: 0.12 });
    for (let i = 0; i < 6; i++) for (const x of [-6.4, -4.2]) st.add(block(0.3, 5, 0.3, steel("#3c4048")), x, 0, 2 - i * 5.5);
    const el = st.add(box(2.8, 0.5, 36, steel("#3c4048")), -5.3, 5.25, -11);
    const tank = grp(cyl(4.4, 4.4, 9, steel("#4c3a30"), 36)); const shell = tank.children[0] as THREE.Mesh; shell.position.y = 4.5;
    for (let i = 0; i < 6; i++) { const r = torus(4.43, 0.07, steel("#3a2c24"), 48); r.rotation.x = Math.PI / 2; r.position.y = 0.6 + i * 1.6; tank.add(r); }
    tank.add(at(cyl(4.5, 4.1, 0.5, steel("#3a2c24"), 36), 0, 9.2, 0)); st.add(tank, TK.x, 0, TK.z);
    const flood = new THREE.Mesh(new THREE.CircleGeometry(1, 48), syrup()); flood.rotation.x = -Math.PI / 2; flood.position.set(0, 0.06, -8); flood.receiveShadow = true; noInk(flood); st.group.add(flood);
    const wave = st.add(sph(1, syrup(), 28), 0, -5, 0); wave.scale.set(7.2, 2.4, 3);
    const drips = [0, 1, 2].map((i) => st.add(sph(0.09, syrup(), 10), -3.1 + i * 0.22, 1, -9.7 + i * 0.2));
    const lorry = st.add(truck("#3f5a4a"), 3.4, 0, -5, 0.5);
    const nag = st.add(horse("#6a4a30"), -1.8, 0, -4.4, 0.6);
    const rivets = fx.embers(st, 0, 2, -9, 4, "#c9c0b4", 180, 7);
    const thermo = grp(block(0.6, 3.6, 0.14, mat("#f2ede2")), at(noInk(sph(0.3, glowMat("#e0362c", 1.2), 14)), 0, 0.36, 0.1)); const merc = noInk(box(0.14, 1, 0.06, glowMat("#e0362c", 1.2))); merc.geometry.translate(0, 0.5, 0); merc.position.set(0, 0.5, 0.1); thermo.add(merc);
    st.add(thermo, 2.9, 0, -3.4, -0.25);
    const plates = grp(at(block(1.6, 2.6, 0.1, steel("#8a8078")), -1.3, 0, 0), at(block(1.6, 2.6, 0.2, steel("#8a8078")), 1.3, 0, 0)); st.add(plates, 0, 0, -4.6); plates.rotation.y = Math.PI / 2 - 0.5;
    /** k = 0 before the burst .. 1 fully spread */
    const spill = (k: number) => { flood.scale.setScalar(0.01 + 30 * k); flood.visible = k > 0; shell.scale.y = 1 - 0.4 * smooth(k * 3); tank.rotation.z = 0.1 * smooth(k * 4); };
    const surge = (t: number) => { wave.position.set(0, 0.2, lerp(-8, 10, smooth(t / 3.4))); wave.visible = t > 0 && t < 3.6; };
    st.reset = () => { spill(0); wave.visible = false; rivets.mesh.visible = false; plates.visible = false; thermo.visible = false; nag.position.y = 0; nag.rotation.z = 0; lorry.position.set(3.4, 0, -5); lorry.rotation.z = 0;
      rows.forEach((h) => { h.rotation.z = 0; h.position.y = 0; }); el.rotation.x = 0; el.position.y = 5.25; drips.forEach((d) => (d.visible = false)); };

    // ---- the harbor
    const hb = R.set("harbor", makeEnv({ sky: "day", ground: "water", waterY: -0.7, hills: true, clouds: 4 }));
    hb.add(block(70, 1.4, 14, mat("#9a8a78")), 0, -1.4, 3);
    for (let i = 0; i < 9; i++) hb.add(post3(0.18, 0.7, mat("#4a3a2c")), -16 + i * 4, 0, -3.4);
    for (let i = 0; i < 5; i++) hb.add(crate(0.8), (i % 2 ? 1 : -1) * (3.6 + (i % 3) * 0.9), i > 2 ? 0.8 : 0, -1 - (i % 2) * 0.8, i);
    const stain = new THREE.Mesh(new THREE.CircleGeometry(1, 40), mat("#2e1608", { rough: 0.7, opacity: 0.9 })); stain.rotation.x = -Math.PI / 2; stain.position.set(0, -0.66, -16); stain.scale.set(46, 20, 1); noInk(stain); hb.group.add(stain);
    const boat = grp(block(3.4, 0.9, 1.3, mat("#b8402c")), at(block(1.1, 0.8, 1.0, mat("#f0e8d8")), -0.5, 0.9, 0), at(post3(0.07, 1.6, mat("#2a2a2a")), 0.4, 0.9, 0)); hb.add(boat, 3, -0.9, -10, 0.4);
    hb.reset = (T) => { stain.visible = true; boat.position.x = 3 - 0.4 * Math.sin(T * 0.3); boat.rotation.z = 0.04 * Math.sin(T * 2); };

    // ---- the courtroom
    const ct = R.set("court", makeEnv({ sky: "indoor" }));
    room(ct, { w: 14, d: 14, h: 6, wall: "#c8b494", windows: 2, floorColor: "#d8b888" });
    ct.add(block(5, 1.5, 1.2, mat("#6a4630")), 0, 0, -4); ct.add(block(5.4, 0.12, 1.5, mat("#8a5e3c")), 0, 1.5, -4);
    const gavel = grp(at(cyl(0.12, 0.12, 0.36, mat("#4a2e1c"), 12), 0, 0.5, 0), post3(0.03, 0.5, mat("#4a2e1c"))); (gavel.children[0] as THREE.Mesh).rotation.z = Math.PI / 2; ct.add(gavel, 1.1, 1.62, -3.7);
    R.actor("judge", { outfit: "general", glasses: true, mustache: "#e8e4dc" });

    R.label("hook", "BOSTON", "15 January 1919");
    R.label("tank", "2.3 MILLION GALLONS");
    R.label("warm", "2°F → 41°F");
    R.label("toll", "21 KILLED", "about 150 injured", { style: "big" });
    R.label("why", "HALF AS THICK", "as the steel should have been");
    R.label("court", "$628,000", "in damages", { style: "big" });

    R.shot("hook", "street", {
      cam: view.wide(3, 15, 2.2, -8),
      hero: (c) => ({ sx: -0.5, sd: 6.5, look: 0.3, expr: c.t < 2.6 ? "stern" : "panic", pose: c.t > 2.6 ? "handsUp" : "default" }),
      act: (c) => { spill(smooth((c.t - 2) / 5)); surge(c.t - 3); }, shake: (c) => 0.05 * smooth((c.t - 2) / 2),
    });
    R.shot("hook2", "street", { cam: view.talk(), hero: { sx: 0, sd: 3.7, look: 0, expr: "deadpan" } });
    R.shot("tank", "street", { cam: cam.crane(1.2, 9.5, 1.3, 3.2, [0, 5.2, -13], 48, 8.5), hero: { sx: -0.5, sd: 6.2, look: 0.6, arm: 0.9, expr: "wow" } });
    R.shot("leak", "street", {
      cam: view.on([-3.1, 1.0, -9.8], 4.6, 1.3, -0.5), hero: { sx: 0.55, sd: 3.2, look: -0.7, arm: 0.6, expr: "skeptic" },
      act: (c) => drips.forEach((d, i) => { d.visible = true; const u = (c.T * 0.9 + i * 0.37) % 1; d.position.y = 2.2 - 2.2 * u * u; }),
    });
    R.shot("warm", "street", {
      cam: view.on([2.9, 2.0, -3.4], 5.4, 1.8, -0.4), hero: { sx: -0.55, sd: 3.6, look: 0.7, arm: 0.7, expr: "confused" },
      act: (c) => { thermo.visible = true; merc.scale.y = lerp(0.5, 2.7, smooth((c.t - 2.2) / 2)); },
    });
    R.shot("burst", "street", {
      cam: view.low(5, 9.5, -13),
      hero: (c) => ({ sx: -0.55, sd: 7, look: 0.6, expr: c.t < 1.4 ? "focus" : "shock", hatPopY: 60 * pulse(c.t, 1.4, 0.1, 0.3, 0.4), comicFx: c.t > 1.4 ? "exclaim" : "none" }),
      act: (c) => { spill(smooth((c.t - 1.4) / 5) * 0.4); rivets.mesh.visible = c.t > 1.4; }, shake: (c) => 0.09 * pulse(c.t, 1.4, 0.1, 1.5, 1.5),
    });
    R.shot("wave", "street", {
      cam: cam.push([0.5, 7, 15], [-0.5, 10, 19], [0, 1, -5], undefined, 46), hero: null,
      act: (c) => {
        spill(0.4 + 0.6 * smooth(c.t / 6)); surge((c.t * 0.6) % 3.6);
        rows.forEach((h, i) => { const k = smooth((c.t - 1 - (i % 5) * 0.9) / 1.4); h.rotation.z = (i % 2 ? 1 : -1) * 0.16 * k; h.position.y = -0.9 * k; });
        el.rotation.x = 0.1 * smooth((c.t - 3) / 1.2); el.position.y = 5.25 - 1.1 * smooth((c.t - 3) / 1.2);
        const u = smooth((c.t - 5.4) / 2.4); lorry.position.set(lerp(3.4, 11, u), 5 * Math.sin(u * Math.PI), lerp(-5, 2, u)); lorry.rotation.z = u * 5;
      }, shake: () => 0.05, focus: [0, 1, -4], cInf: 3,
    });
    R.shot("stuck", "street", {
      cam: view.arc([-1.2, 1.2, -4.4], 7.5, 18, -12, 1.8), hero: { sx: 0.6, sd: 4.2, look: -0.7, expr: "sad" },
      act: (c) => { spill(1); nag.position.y = -0.35; nag.rotation.z = 0.05 * Math.sin(c.T * 3);
        for (let i = 0; i < 3; i++) crowd.put({ x: -4.2 + i * 1.3, y: -0.3, z: -3 - i * 0.9, outfit: i + 1, mode: "stand", expr: i % 2 ? "pained" : "nervous", tilt: 6 * Math.sin(c.T * 2.5 + i), wave: 0.6 + 0.4 * Math.sin(c.T * 4 + i) }); },
    });
    R.shot("toll", "street", { cam: view.wide(2.5, 16, 3.4, -8), hero: { sx: -0.45, sd: 7, look: 0.3, expr: "sad" }, act: () => { spill(1); nag.position.y = -0.35; } });
    R.shot("clean", "harbor", { cam: view.two(1, 1.2, 10, -8), hero: { sx: -0.5, sd: 5.2, look: 0.6, arm: 0.8, expr: "exhausted" } });
    R.shot("why", "street", {
      cam: view.on([0, 1.5, -4.6], 6.4, 1.7, 0.5), hero: { sx: -0.6, sd: 3.8, look: 0.7, arm: 0.9, expr: "stern" },
      act: () => { plates.visible = true; nag.position.y = -9; lorry.position.y = -9; },
    });
    R.shot("court", "court", {
      cam: view.two(1, 1.9, 8.5, -4.2), hero: { sx: -0.55, sd: 4, look: 0.6, expr: "smug" },
      cast: (c) => [{ who: "judge", at: [-0.2, 0.3, -4.8], look: 0.2, expr: "stern", arm: c.t > 1 ? 0.8 : 0 }],
      act: (c) => { gavel.rotation.z = -0.9 * pulse(c.t, 1.0, 0.08, 0.05, 0.2) - 0.9 * pulse(c.t, 1.5, 0.08, 0.05, 0.2); },
    });
    R.shot("smell", "harbor", { cam: view.arc([0, 1.5, 3.5], 7, 20, -15, 1.9), hero: (c) => ({ at: [0, 0, 3.5], look: 0.5 * Math.sin(c.t * 0.9), expr: c.u > 0.5 ? "smile" : "confused" }), act: () => { stain.visible = false; } });
  },
};
