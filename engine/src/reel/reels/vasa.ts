// Stockholm, 10 August 1628: the warship Vasa capsizes on her maiden voyage; raised in 1961.
import * as THREE from "three";
import { ReelDef, makeEnv, room, cam, view, V, mat, glowMat, box, block, cyl, sph, post3, bar, at, grp, noInk, pulse, hash, smooth, lerp, underwater, fish, canvasTex, plane, Rings, house, crate, glowBall, table } from "../kit";
import { Particles } from "../../kit/worldsKit";

const oak = () => mat("#6a4428", { rough: 0.85 }), ochre = () => mat("#c8963c", { rough: 0.7 }), red = () => mat("#a8322a", { rough: 0.7 });
/** origin at the waterline amidships; +z = stern (toward the camera), -z = bow. Heel with rotation.z, sink with position.y. */
function vasaShip() {
  const g = new THREE.Group();
  const s = new THREE.Shape(); s.moveTo(-2.1, -9); s.lineTo(2.1, -9); s.quadraticCurveTo(2.7, -4, 2.6, 2); s.quadraticCurveTo(2.2, 8, 0, 10.5); s.quadraticCurveTo(-2.2, 8, -2.6, 2); s.quadraticCurveTo(-2.7, -4, -2.1, -9);
  const hull = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 5.2, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -1.6, 0), oak()); hull.castShadow = hull.receiveShadow = true; g.add(hull);
  const wale = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, 3.1, 0).scale(1.02, 1, 1.01), ochre()); g.add(wale);
  g.add(at(block(4.1, 3.0, 5.4, red()), 0, 3.6, 6.2), at(block(4.3, 0.3, 5.6, ochre()), 0, 6.6, 6.2), at(block(3.4, 1.3, 3.6, red()), 0, 3.6, -6.6));
  const stern = canvasTex(256, 256, (c) => { c.fillStyle = "#8a2a24"; c.fillRect(0, 0, 256, 256); c.fillStyle = "#e8c050"; for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { c.beginPath(); c.arc(32 + i * 48, 36 + j * 60, 14 - (j % 2) * 3, 0, 7); c.fill(); c.fillRect(22 + i * 48, 52 + j * 60, 20, 22); } c.fillStyle = "#3a5a9a"; c.fillRect(96, 96, 64, 64); c.fillStyle = "#e8c050"; c.fillRect(122, 96, 12, 64); c.fillRect(96, 122, 64, 12); });
  g.add(at(plane(4.1, 3.6, mat("#ffffff", { map: stern, rough: 0.7 })), 0, 4.8, 8.92));
  const lids: THREE.Mesh[] = [], guns: THREE.Mesh[] = [];
  for (const sx of [-1, 1]) for (const y of [1.2, 2.4]) for (let i = 0; i < 7; i++) {
    const z = -5 + i * 1.6, x = sx * (2.62 - 0.004 * z * z);
    g.add(at(noInk(box(0.08, 0.5, 0.55, mat("#1a1210"))), x, y, z));
    const lid = noInk(box(0.06, 0.5, 0.55, red())); lid.geometry.translate(0, -0.25, 0); lid.position.set(x + sx * 0.03, y + 0.27, z); g.add(lid); lids.push(lid);
    const gun = cyl(0.09, 0.11, 0.8, mat("#3a3a34", { metal: 0.7, rough: 0.4 }), 8); gun.rotation.z = Math.PI / 2; gun.position.set(x + sx * 0.2, y, z); g.add(gun); guns.push(gun);
  }
  const sails: THREE.Mesh[] = [];
  for (const [z, h, w] of [[0.5, 17, 6.4], [-6, 14, 5.2], [6.6, 11, 3.6]] as const) {
    g.add(at(post3(0.17, h, oak(), 8), 0, 3.4, z));
    for (const k of [0.92, 0.6]) { g.add(bar(V(-w / 2, 3.4 + h * k, z), V(w / 2, 3.4 + h * k, z), 0.07, oak(), 6)); const sl = plane(w * 0.94, h * 0.28, mat("#f2e8cf", { rough: 0.9, double: true })); sl.position.set(0, 3.4 + h * k - h * 0.15, z - 0.12); sl.castShadow = true; g.add(sl); sails.push(sl); }
    const flag = plane(1.5, 0.9, mat("#2a5aa8", { double: true })); flag.position.set(0.8, 3.4 + h + 0.3, z); g.add(flag, at(noInk(box(1.5, 0.16, 0.02, mat("#f0c830"))), 0.8, 3.4 + h + 0.3, z + 0.02), at(noInk(box(0.16, 0.9, 0.02, mat("#f0c830"))), 0.55, 3.4 + h + 0.3, z + 0.02));
    for (const sx of [-1, 1]) g.add(bar(V(0, 3.4 + h * 0.9, z), V(sx * 2.5, 3.6, z + 1.2), 0.025, mat("#2a2018"), 4));
  }
  g.add(bar(V(0, 4.2, -10), V(0, 6.6, -14.5), 0.13, oak(), 6));
  return Object.assign(g, { lids, guns, sails });
}
type Ship = ReturnType<typeof vasaShip>;
const ports = (s: Ship, open: number) => { s.lids.forEach((l, i) => { l.rotation.z = (i < 14 ? 1 : -1) * 1.9 * open; }); s.guns.forEach((gn) => (gn.visible = open > 0.5)); };

export const vasa: ReelDef = {
  id: "vasa", title: "The warship that sank in the harbour", outfit: "jungle",
  build(R) {
    R.actor("king", { outfit: "pirate", mustache: "#c89040", scarf: ["#e8c050", "#a8802a", "#ffffff"] });
    R.actor("admiral", { outfit: "general", mustache: "#6a5a4a" });
    const crowd = R.extras(12);
    // ---- Stockholm harbour: quay in front, ship stern-on behind
    const hb = R.set("harbor", makeEnv({ sky: "day", ground: "water", waterY: -1, hills: true, clouds: 5, shadowBox: 26 }));
    hb.add(block(80, 2.4, 18, mat("#a89880")), 0, -2.4, 6);
    for (let i = 0; i < 7; i++) hb.add(post3(0.2, 0.8, mat("#4a3a2c")), -12 + i * 4, 0, -2.4);
    for (let i = 0; i < 5; i++) hb.add(house(5, 5 + 3 * hash(i, 1), 5, { wall: ["#d8a05a", "#c86a4a", "#e0c890"][i % 3], roof: "#5a4438" }), (i < 3 ? -22 + i * 6 : 12 + (i - 3) * 6), 0, 9, Math.PI);
    for (let i = 0; i < 4; i++) hb.add(crate(0.8), (i % 2 ? 4.5 : -4.8) + (i > 1 ? 0.5 : 0), i > 1 ? 0.8 : 0, 0.5 - (i % 2), i);
    const ship = vasaShip(); hb.add(ship, 0, -1, -13);
    const cg = hb.add(noInk(sph(0.45, glowMat("#ff3a30", 2.2), 16)), 0, 5.6, -3.9); const cgOk = hb.add(noInk(sph(0.45, glowMat("#5af08a", 2), 16)), 0, 0.2, -3.9);
    const wind = new Particles({ count: 700, box: [V(-14, 0, -30), V(14, 16, 6)], vel: [13, -0.3, 0], jit: [3, 0.5, 0.4], size: 0.012, color: "#ffffff", opacity: 0.4, mode: "streak", streak: 0.9, near: 1.5, additive: false, seed: 63 });
    hb.group.add(wind.mesh); hb.tick((T, f) => wind.set(T, f));
    const splash = new Rings(hb.group, 4, "#ffffff", 1.3, 0.08); splash.g.position.set(0, -0.95, -13);
    hb.reset = (T) => { ship.position.set(0, -1 + 0.08 * Math.sin(T * 1.2), -13); ship.rotation.set(0, 0, 0.015 * Math.sin(T * 0.9)); ports(ship, 0); ship.sails.forEach((s) => (s.visible = false)); cg.visible = cgOk.visible = false; wind.mesh.visible = false; splash.set(-1); };
    // ---- the sea bed
    const sb = R.set("seabed", underwater({ deep: true, far: 40, floor: "#4a6a70" }));
    const wreck = vasaShip(); sb.add(wreck, 0.5, 0.9, -13, 0.25); wreck.sails.forEach((s) => (s.visible = false)); ports(wreck, 1);
    wreck.traverse((m) => { const mm = (m as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (mm && mm.color && !(mm as unknown as THREE.MeshBasicMaterial).isMeshBasicMaterial) mm.color.multiplyScalar(0.62); });
    const shoal = Array.from({ length: 7 }, (_, i) => sb.add(fish(0.5 + 0.3 * hash(i, 3), ["#c8d8e0", "#9ab8c8"][i % 2]), 0, 3, -8));
    sb.tick((T) => shoal.forEach((f, i) => { const a = T * 0.22 + i * 0.9; f.position.set(Math.cos(a) * (4 + i * 0.4), 2 + i * 0.7, -9 + Math.sin(a) * 3); f.rotation.y = -a - Math.PI / 2; f.tail.rotation.y = 0.5 * Math.sin(T * 8 + i); }));
    const probe = sb.add(bar(V(0, 0, 0), V(0, 14, 0), 0.05, mat("#c8c8c8", { metal: 0.8 })), 0, 0, 0); const cables = [-1, 1].map((sx) => sb.add(bar(V(0, 0, 0), V(0, 30, 0), 0.06, mat("#d8d8d8", { metal: 0.6 }))));
    sb.reset = () => { wreck.position.set(0.5, 0.9, -13); probe.visible = false; cables.forEach((c) => (c.visible = false)); };
    // ---- the inquiry
    const iq = R.set("inquiry", makeEnv({ sky: "indoor" }));
    room(iq, { w: 14, d: 14, h: 6, wall: "#b8a888", windows: 2, floorColor: "#b89868" }); iq.add(table(5, 1.4, 0.95, "#6a4630"), 0, 0, -4);
    for (let i = 0; i < 3; i++) iq.add(grp(at(box(0.5, 0.04, 0.36, mat("#f2ecd8")), 0, 0, 0)), -1.4 + i * 1.4, 1.02, -3.8, 0.2 * i);
    // ---- the museum
    const mu = R.set("museum", makeEnv({ sky: "indoorDark", exposure: 1.3 }));
    room(mu, { w: 24, d: 34, h: 20, wall: "#3a3a40", windows: 0, floorColor: "#8a8a88", floor: "concrete", beams: false });
    const exhibit = vasaShip(); mu.add(exhibit, 0, 1.6, -12, 0.3); exhibit.sails.forEach((s) => (s.visible = false)); ports(exhibit, 1);
    for (let i = 0; i < 4; i++) mu.add(glowBall("#ffd9a0", 0.15, 90, 30, 1.2), (i % 2 ? 6 : -6), 12, -4 - Math.floor(i / 2) * 14);
    for (let i = 0; i < 4; i++) mu.add(block(0.5, 1.6, 0.5, mat("#5a5a5e")), (i % 2 ? 2 : -2), 0, -7 - Math.floor(i / 2) * 9);

    R.label("hook", "STOCKHOLM", "10 August 1628");
    R.label("king", "64 GUNS");
    R.label("tall", "TOO TALL · TOO HEAVY");
    R.label("test", "30 MEN", "running across the deck");
    R.label("toll", "1,300 METRES", "about 30 dead");
    R.label("blame", "NOBODY PUNISHED");
    R.label("sleep", "333 YEARS", undefined, { style: "big" });
    R.label("found", "FOUND 1956", "raised 1961");
    R.label("end", "45 MILLION VISITORS");

    const STERN = cam.push([1.2, 2.2, 13], [0.4, 2.6, 10.5], [0, 7, -13], undefined, 52);
    R.shot("hook", "harbor", { cam: STERN, hero: { sx: -0.55, sd: 6.4, look: 0.5, arm: 0.9, expr: "proud" }, act: () => ship.sails.forEach((s) => (s.visible = true)) });
    R.shot("hook2", "harbor", { cam: cam.push([2, 2.4, 12], [2.6, 2.2, 13], [0, 2.5, -13], undefined, 50), hero: { sx: -0.5, sd: 5.6, look: 0.4, expr: "deadpan" },
      act: (c) => { ship.sails.forEach((s) => (s.visible = true)); ship.rotation.z = 0.75; ship.position.y = -6.5; splash.set(c.t + 1, 16, 2.6, 0.7, 0.7, true); } });
    R.shot("king", "harbor", { cam: view.two(1, 4.5, 11, -13, 48), hero: { sx: 0.62, sd: 5.2, look: -0.6, expr: "skeptic" },
      cast: (c) => [{ who: "king", sx: -0.4, sd: 6, look: 0.5, arm: 1, expr: c.t > 4 ? "evil" : "proud", pose: "point" }], act: (c) => ports(ship, smooth((c.t - 4.5) / 1.5)) });
    R.shot("tall", "harbor", { cam: STERN, hero: { sx: -0.6, sd: 6.2, look: 0.6, arm: 0.9, expr: "cringe" },
      act: (c) => { cg.visible = c.t > 1.5; cgOk.visible = c.t > 4.5; cg.scale.setScalar(1 + 0.25 * Math.sin(c.T * 6)); ship.rotation.z = 0.05 * Math.sin(c.T * 1.5); } });
    R.shot("test", "harbor", { cam: cam.push([0, 3.5, 12], [0, 4.5, 9], [0, 5, -6], undefined, 50), hero: null,
      act: (c) => { const ph = Math.sin(c.T * 2.2); ship.rotation.z = 0.12 * smooth(c.t / 3) * Math.sin(c.T * 2.2 - 0.6);
        for (let i = 0; i < 8; i++) crowd.put({ x: 1.6 * ph + (i % 4 - 1.5) * 0.35, y: 5.75 + ship.rotation.z * 1.6 * ph, z: -5.6 + Math.floor(i / 4) * 0.9, kind: "soldier", outfit: i, mode: "march", phase: c.T * 2.4 + i * 0.2, expr: "nervous", scale: 0.8, look: ph > 0 ? 1 : -1 }); } });
    R.shot("stop", "harbor", { cam: view.two(-1, 4, 10.5, -13, 48), hero: null,
      cast: (c) => [{ who: "admiral", sx: 0.3, sd: 5, look: -0.3, expr: c.t > 1.8 ? "panic" : "shock", pose: c.t > 1.8 ? "handsUp" : "default", comicFx: "exclaim" }],
      act: (c) => { ship.rotation.z = 0.2 * Math.sin(c.T * 2.2) * (1 - smooth((c.t - 2) / 3)); } });
    R.shot("sail", "harbor", { cam: cam.orbit([0, 5, -13], 26, 4, -24, 2.6, 50), hero: { sx: 0.6, sd: 6, look: -0.5, expr: "smile", arm: 0.6 },
      act: (c) => { ship.sails.forEach((s) => (s.visible = true)); ship.position.z = -13 - c.t * 0.6; for (let i = 0; i < 5; i++) crowd.put({ x: -5.5 + i * 1.1, z: -0.8 - (i % 2) * 0.7, outfit: i, mode: "stand", expr: "grin", wave: 0.5 + 0.5 * Math.sin(c.T * 5 + i) }); } });
    R.shot("salute", "harbor", { cam: cam.push([9, 2.2, -4], [8, 2.6, -6], [2.6, 1.8, -13], undefined, 40), hero: null, act: (c) => { ship.sails.forEach((s) => (s.visible = true)); ports(ship, smooth(c.t / 1.2)); }, focus: [2.6, 1.8, -13] });
    R.shot("gust", "harbor", { cam: STERN, hero: { sx: -0.6, sd: 6.2, look: 0.6, expr: "shock" },
      act: (c) => { wind.mesh.visible = true; ship.sails.forEach((s) => (s.visible = true)); ports(ship, 1); ship.rotation.z = 0.3 * pulse(c.t, 0.4, 0.8, 0.4, 1.2) + 0.5 * smooth((c.t - 4.6) / 1.6); }, shake: () => 0.02 });
    R.shot("flood", "harbor", { cam: cam.push([-1.5, 2.2, 12.5], [-0.5, 2.0, 11], [0, 3, -13], undefined, 52), hero: { sx: 0.6, sd: 6, look: -0.6, expr: "panic", pose: "handsUp" },
      act: (c) => { wind.mesh.visible = true; ship.sails.forEach((s) => (s.visible = true)); ports(ship, 1); const k = smooth(c.t / 5); ship.rotation.z = 0.5 + 0.45 * k; ship.position.y = -1 - 9 * k * k; splash.set(c.t - 0.5, 18, 2.4, 0.6, 0.9, true); }, shake: () => 0.05 });
    R.shot("toll", "harbor", { cam: cam.push([1, 2.4, 13], [1.6, 2.8, 14.5], [0, 3, -13], undefined, 50), hero: { sx: -0.55, sd: 6, look: 0.4, expr: "sad" },
      act: (c) => { ship.rotation.z = 0.2; ship.position.y = -12.5; ship.sails.forEach((s) => (s.visible = false)); splash.set(c.t, 14, 3, 1, 0.4, true); } });
    R.shot("blame", "inquiry", { cam: view.two(1, 1.7, 9, -4), hero: (c) => ({ sx: -0.6, sd: 4.6, look: 0.6, expr: c.u > 0.6 ? "deadpan" : "skeptic" }),
      act: (c) => { for (let i = 0; i < 3; i++) crowd.put({ x: -1.5 + i * 1.5, z: -5, outfit: i * 2, mode: "stand", expr: i === 1 ? "stern" : "neutral", tilt: c.u > 0.5 ? 6 * Math.sin(c.T * 2 + i) : 0 }); } });
    R.shot("sleep", "seabed", { cam: view.arc([0.5, 4, -13], 19, -16, 12, 3, 50), hero: null });
    R.shot("found", "seabed", { cam: cam.push([-1, 2, 9], [0, 3.5, 10], [0.5, 5, -13], [0.5, 9, -13], 52), hero: { sx: -0.62, sd: 6, look: 0.6, expr: "idea", arm: 0.8 },
      act: (c) => { probe.visible = c.t < 5.5; probe.position.set(0.5, lerp(14, 6.4, smooth(c.t / 2.2)), -13); const k = smooth((c.t - 6.5) / 5); wreck.position.y = 0.9 + 9 * k;
        cables.forEach((cb, i) => { cb.visible = c.t > 5.5; cb.position.set(0.5 + (i ? 2.4 : -2.4), wreck.position.y + 3, -13); }); } });
    R.shot("end", "museum", { cam: cam.orbit([0, 7, -12], 22, 14, -10, 2.4, 52), hero: { sx: 0.6, sd: 5.4, look: -0.6, expr: "proud", arm: 0.8 },
      act: (c) => { for (let i = 0; i < 4; i++) crowd.put({ x: -4.5 + i * 0.9, z: -2 - (i % 2), outfit: i + 2, mode: "stand", expr: "smile", look: 1 }); void c; } });
    void lerp;
  },
};
