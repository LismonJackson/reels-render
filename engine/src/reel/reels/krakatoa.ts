// Krakatoa, 27 August 1883: the eruption heard 4,800 km away.
import * as THREE from "three";
import { ReelDef, Env, makeEnv, cam, view, avenue, V, mat, glowMat, box, block, cyl, sph, cone, torus, post3, at, grp, noInk, pulse, hash, smooth, lerp, fx, tree, house, glowBall, Rings, spaceEnv, globe, paintEarth, truck, canvasTex, plane, lamp } from "../kit";

const rockM = (c = "#5a4a42") => mat(c, { flat: true, rough: 1 });
const VOL = V(0, 0, -30);

export const krakatoa: ReelDef = {
  id: "krakatoa", title: "The loudest sound in recorded history", outfit: "keeper",
  build(R) {
    R.actor("munch", { outfit: "rival", mustache: "#5a4030" });
    const crowd = R.extras(8);
    // ---- the Sunda Strait: beach in front, the island behind
    const strait = (sky: "day" | "storm"): Env & { peak: THREE.Mesh; glow: ReturnType<typeof glowBall>; wave: THREE.Mesh; front: THREE.Mesh; huts: THREE.Group[]; ship: THREE.Group } => {
      const e = makeEnv({ sky, ground: "water", waterY: -0.6, hills: false, clouds: sky === "day" ? 5 : 8, fog: sky === "day" ? undefined : ["#6a6260", 26, 150], shadowBox: 30 });
      e.add(block(90, 2, 16, mat("#e0cc98")), 0, -2, 6);
      const peak = e.add(cone(10, 11, rockM(), 20), VOL.x, 5.5 - 0.6, VOL.z); e.add(cone(6, 5, rockM("#4f4038"), 14), VOL.x - 9, 1.9, VOL.z + 2); e.add(cone(5, 4, rockM("#64544a"), 14), VOL.x + 9.5, 1.4, VOL.z - 1);
      for (let i = 0; i < 8; i++) e.add(tree(4 + 2 * hash(i, 1), "palm", "#3f8a4a", i), (i % 2 ? 1 : -1) * (4.6 + 4 * hash(i, 2)), 0, 2 - i * 0.6);
      const huts = [-6.4, 6.2].map((x, i) => e.add(house(3.6, 2.6, 3.4, { wall: "#c8a070", roof: "#7a5a3a" }), x, 0, 1 - i));
      const glow = e.add(glowBall("#ff7a30", 0.8, 0, 60, 8), VOL.x, 10.6, VOL.z);
      const wave = e.add(noInk(new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 90, 20, 1, false, 0, Math.PI), mat("#2f7f96", { rough: 0.2 }))), 0, -5, 0); wave.rotation.z = Math.PI / 2; wave.rotation.y = 0;
      const front = noInk(new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), new THREE.MeshBasicMaterial({ color: "#fff0d0", transparent: true, opacity: 0.3, depthWrite: false, fog: false }))); front.position.set(VOL.x, 8, VOL.z); e.group.add(front);
      const ship = e.add(grp(block(5, 1.2, 1.6, mat("#3a3a40")), at(block(2, 0.9, 1.2, mat("#e8e0d0")), -0.4, 1.2, 0), at(cyl(0.22, 0.26, 1.6, mat("#b8402c"), 10), 0.2, 2.9, 0), at(post3(0.05, 2.4, mat("#4a3a2c")), 1.8, 1.2, 0)), 7, -0.8, -12, 0.5);
      fx.smoke(e, VOL.x, 10, VOL.z, { spread: 1.6, height: 26, rise: 1.6, count: 320, opacity: sky === "day" ? 0.12 : 0.3, color: sky === "day" ? "#8a8480" : "#3a3432" });
      return Object.assign(e, { peak, glow, wave, front, huts, ship });
    };
    const calm = R.set("calm", strait("day")), st = R.set("storm", strait("storm"));
    const lava = fx.embers(st, VOL.x, 10, VOL.z, 3, "#ff8a30", 260, 16);
    /** t = seconds since the explosion (negative = before) */
    const blow = (t: number) => { const k = smooth(t / 1.5); st.peak.scale.set(1 + 0.25 * k, 1 - 0.78 * k, 1 + 0.25 * k); st.peak.position.y = 4.9 * (1 - 0.78 * k); st.glow.light.intensity = 200 + 600 * pulse(t, 0, 0.1, 0.4, 2); st.glow.position.y = 10.6 * (1 - 0.7 * k);
      st.front.visible = t > 0 && t < 3; st.front.scale.setScalar(2 + 22 * Math.max(0, t)); (st.front.material as THREE.MeshBasicMaterial).opacity = 0.45 * Math.max(0, 1 - t / 3); st.exposure = 1.05 + 1.8 * pulse(t, 0, 0.05, 0.15, 1); };
    const tsunami = (u: number) => { st.wave.visible = u > 0; st.wave.position.set(0, -0.8, lerp(-22, 3, u)); st.wave.scale.set(1 + 5 * Math.sin(Math.min(1, u) * Math.PI * 0.6), 1, 3); st.huts.forEach((h) => { h.position.y = -3.2 * smooth((u - 0.86) / 0.14); }); };
    st.reset = () => { blow(-1); tsunami(0); st.wave.visible = false; lava.mesh.visible = true; st.exposure = 1.05; st.ship.position.set(7, -0.8, -12); st.ship.rotation.z = 0; };
    calm.reset = () => { calm.wave.visible = false; calm.front.visible = false; calm.glow.light.intensity = 30; calm.peak.scale.set(1, 1, 1); calm.peak.position.y = 4.9; calm.ship.visible = false; };
    // ---- the globe
    const sp = R.set("globe", spaceEnv());
    const E = V(0, 5, -11), RE = 4.2; const earth = sp.add(globe(RE, paintEarth), E.x, E.y, E.z);
    const AX = new THREE.Vector3(0.35, -0.1, 0.93).normalize(); // direction from Earth's centre to the eruption, facing us
    const dot = sp.add(glowBall("#ff5030", 0.12, 8, 6, 1.2), E.x + AX.x * RE, E.y + AX.y * RE, E.z + AX.z * RE);
    const ring = noInk(new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 8, 80), glowMat("#ffe0a0", 2.6))); ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), AX); sp.group.add(ring);
    /** th = angle travelled from the eruption (rad): PI = the far side of the planet */
    const sweep = (th: number) => { ring.visible = th > 0; ring.position.copy(E).addScaledVector(AX, RE * Math.cos(th) * 1.01); ring.scale.setScalar(Math.max(0.02, RE * Math.abs(Math.sin(th)) * 1.01)); };
    sp.reset = (T) => { sweep(0); dot.core.scale.setScalar(1 + 0.4 * Math.sin(T * 8)); void earth; };
    // ---- a faraway harbour (Perth, Rodrigues)
    const far = R.set("far", makeEnv({ sky: "day", ground: "water", waterY: -0.7, hills: true, clouds: 5 }));
    far.add(block(80, 2, 16, mat("#b8a890")), 0, -2, 5); for (let i = 0; i < 4; i++) far.add(house(4.4, 4 + 2 * hash(i, 3), 4.5, { wall: ["#e8dcc0", "#d8b890"][i % 2], roof: "#8a4a36" }), (i % 2 ? 1 : -1) * (6.5 + Math.floor(i / 2) * 5), 0, 3);
    const sound = new Rings(far.group, 5, "#ffffff", 1.2, 0.03, true); sound.g.position.set(0, 5, -60);
    far.reset = () => sound.set(-1);
    // ---- red skies: New York and Oslo
    const ny = R.set("ny", makeEnv({ sky: "dusk", ground: "cobble", exposure: 1.2, clouds: 4, fog: ["#a8503c", 26, 170] }));
    avenue(ny, { lit: 0.5, seed: 31, minH: 7, maxH: 13, palette: ["#8a5a4a", "#7a4a40", "#9a6a52"], flat: true }); for (const x of [-5.4, 5.4]) ny.add(lamp(3.6, "#ffd28a", 10), x, 0, -6);
    const engine = ny.add(grp(truck("#c8281e"), at(box(2.6, 0.12, 0.5, mat("#c8a040", { metal: 0.6 })), -0.5, 1.2, 0), at(noInk(sph(0.14, glowMat("#ffd040", 3), 8)), 1.4, 1.95, 0)), -20, 0, -4);
    const os = R.set("oslo", makeEnv({ sky: "dusk", ground: "water", waterY: -1.5, hills: true, clouds: 5, fog: ["#b8503c", 30, 180] }));
    os.add(block(8, 0.3, 40, mat("#8a6a4a")), 0, -0.3, -6); for (const s of [-1, 1]) { os.add(box(0.12, 0.12, 40, mat("#5a4030")), s * 3.6, 1.05, -6); for (let i = 0; i < 12; i++) os.add(post3(0.06, 1.05, mat("#5a4030"), 6), s * 3.6, 0, 12 - i * 3.4); }
    const art = canvasTex(256, 320, (g) => { for (let y = 0; y < 320; y += 6) { g.strokeStyle = y < 150 ? ["#e8502a", "#f0a030", "#c83a2a"][(y / 6) % 3 | 0] : ["#2a4a8a", "#3a5a7a", "#1c2a4a"][(y / 6) % 3 | 0]; g.lineWidth = 7; g.beginPath(); for (let x = 0; x <= 256; x += 8) g.lineTo(x, y + 9 * Math.sin(x * 0.04 + y * 0.05)); g.stroke(); } g.fillStyle = "#e8d8a8"; g.beginPath(); g.ellipse(128, 200, 26, 38, 0, 0, 7); g.fill(); g.fillStyle = "#1a1a1a"; g.beginPath(); g.ellipse(128, 212, 8, 14, 0, 0, 7); g.fill(); g.fillRect(104, 236, 48, 84); });
    os.add(grp(...[-0.5, 0.5].map((x) => at(post3(0.04, 1.9, mat("#6a4a30"), 5), x, 0, 0)), at(post3(0.04, 1.9, mat("#6a4a30"), 5), 0, 0, -0.6), at(plane(1.0, 1.25, mat("#ffffff", { map: art, rough: 0.9 })), 0, 1.5, 0.06)), 1.3, 0, -1.8, -0.4);

    R.label("where", "SUNDA STRAIT", "between Java and Sumatra");
    R.label("sound", "PERTH", "3,110 km away");
    R.label("far", "RODRIGUES", "4,800 km away");
    R.label("db", "180 dB", "160 km from the volcano", { style: "big" });
    R.label("wave", "3½ TIMES", "around the planet", { style: "big" });
    R.label("tsunami", "46 METRES");
    R.label("toll", "36,417", "people killed, at least", { style: "big" });
    R.label("energy", "200 MEGATONS");
    R.label("fire", "NEW YORK");
    R.label("scream", "THE SCREAM", "Edvard Munch, 1893");
    R.label("end", "ANAK KRAKATAU", "Child of Krakatoa");

    R.shot("hook", "storm", { cam: view.wide(7, 16, 2.2, -28, 50), hero: (c) => ({ sx: -0.55, sd: 6.6, look: 0.5, expr: c.t > 3 ? "panic" : "stern", pose: c.t > 3 ? "handsUp" : "default", hatPopY: 50 * pulse(c.t, 3, 0.1, 0.3, 0.3) }),
      act: (c) => blow(c.t - 3), shake: (c) => 0.1 * pulse(c.t, 3, 0.1, 1.5, 2) });
    R.shot("where", "calm", { cam: view.two(1, 4.5, 11, -28, 46), hero: { sx: -0.55, sd: 5.8, look: 0.6, arm: 0.8, expr: "smile" } });
    R.shot("bang", "storm", { cam: cam.push([0.6, 2.2, 14], [-0.4, 3, 17], [0, 6, -30], undefined, 50), hero: null, act: (c) => blow(c.t - 0.8), shake: (c) => 0.1 * pulse(c.t, 0.8, 0.1, 2, 2), focus: [0, 5, -30], cInf: 3 });
    R.shot("sound", "far", { cam: view.two(1, 3, 10, -10), hero: { sx: -0.55, sd: 5.4, look: 0.6, expr: "confused" },
      act: (c) => { sound.set(c.t, 26, 2.4, 0.5, 0.7, true); for (let i = 0; i < 2; i++) crowd.put({ x: 1.2 + i * 1.2, z: -1.5 - i, outfit: i * 2, mode: "stand", expr: "nervous", look: 0, wave: 0.9 }); } });
    R.shot("far", "globe", { cam: view.low(5, 10, -11, 50), hero: { sx: -0.6, sd: 6.6, look: 0.5, arm: 0.8, expr: "wow" }, act: (c) => sweep(lerp(0.05, 0.75, smooth(c.u))) });
    R.shot("db", "storm", { cam: cam.push([10, 2, -2], [9, 2.4, -4], [7, 1.5, -12], undefined, 42), hero: null,
      act: (c) => { blow(4 + c.t); st.ship.rotation.z = 0.12 * Math.sin(c.T * 3); for (let i = 0; i < 2; i++) crowd.put({ x: 6.2 + i * 1.1, y: 0.4, z: -11.6 - i * 0.5, outfit: i, mode: "stand", expr: "pained", tilt: 8 * Math.sin(c.T * 5 + i), wave: 1, scale: 0.8 }); }, shake: () => 0.04, focus: [7, 1.5, -12] });
    R.shot("wave", "globe", { cam: view.arc([E.x, E.y, E.z], 15, -16, 16, 3.4, 48), hero: null, act: (c) => sweep((c.t * 1.9) % (Math.PI * 2) > Math.PI ? Math.PI * 2 - ((c.t * 1.9) % (Math.PI * 2)) : (c.t * 1.9) % (Math.PI * 2)), focus: [E.x, E.y, E.z] });
    R.shot("tsunami", "storm", { cam: view.wide(3, 15, 2.6, -14, 50), hero: (c) => ({ sx: -0.6, sd: 6.6, look: 0.4, expr: "panic", pose: "handsUp", walk: c.u > 0.5 ? 1 : 0 }), act: (c) => { blow(9); tsunami(smooth(c.t / 6)); }, shake: (c) => 0.05 * smooth(c.t / 4) });
    R.shot("toll", "storm", { cam: view.wide(3, 16, 4, -16, 48), hero: null, act: () => { blow(9); tsunami(0); st.huts.forEach((h) => (h.position.y = -3.2)); lava.mesh.visible = false; } });
    R.shot("energy", "storm", { cam: view.low(7, 11, -30, 52), hero: { sx: -0.55, sd: 6.6, look: 0.5, expr: "shock", arm: 0.8 }, act: (c) => blow((c.t % 4) - 0.6), shake: (c) => 0.06 * pulse(c.t % 4, 0.6, 0.1, 1, 1) });
    R.shot("sky", "oslo", { cam: view.low(8, 10, -30, 50), hero: { sx: -0.5, sd: 6, look: 0.3, expr: "wow" } });
    R.shot("fire", "ny", { cam: view.two(1, 2.4, 10, -6), hero: (c) => ({ sx: -0.6, sd: 5.2, look: lerp(-0.8, 0.8, smooth(c.u * 1.4)), expr: "confused" }),
      act: (c) => { engine.position.x = -16 + c.t * 5.5; engine.position.y = 0.06 * Math.abs(Math.sin(c.T * 14)); } });
    R.shot("scream", "oslo", { cam: view.on([1.3, 1.5, -1.8], 5, 1.7, -0.4), hero: null, cast: (c) => [{ who: "munch", at: [0.1, 0, -1.2], look: 0.7, arm: 0.8, expr: c.u > 0.5 ? "shock" : "focus", tap: Math.abs(Math.sin(c.T * 4)) }] });
    R.shot("end", "calm", { cam: view.two(-1, 4, 11, -28, 46), hero: { sx: 0.55, sd: 5.8, look: -0.6, arm: 0.8, expr: "whisper" }, act: () => { calm.peak.scale.set(0.45, 0.42, 0.45); calm.peak.position.y = 1.7; calm.glow.position.y = 4.2; } });
    void torus; void cyl;
  },
};
