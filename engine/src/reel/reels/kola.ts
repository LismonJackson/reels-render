// The Kola Superdeep Borehole: 12,262 m, the deepest hole ever dug.
import * as THREE from "three";
import { ReelDef, Reel, makeEnv, cam, view, V, mat, glowMat, box, block, cyl, sph, cone, torus, bar, at, grp, noInk, pulse, hash, smooth, lerp, glowBall, spaceEnv, canvasTex, plane, fx, Rings } from "../kit";

const KM = 2; // world units per kilometre in the cross-section
function site(R: Reel, name: string, ruin: boolean) {
  const e = R.set(name, makeEnv({ sky: ruin ? "dusk" : "day", ground: "snow", hills: true, clouds: ruin ? 2 : 5 }));
  const steel = mat(ruin ? "#6a4a3a" : "#8a96a4", { metal: 0.5, rough: ruin ? 0.9 : 0.5 }), wall = mat(ruin ? "#7a7068" : "#b8c4cc", { rough: 0.9 });
  e.add(grp(block(5, ruin ? 7 : 12, 5, wall), at(block(8, 3.4, 5, wall), 5.6, 0, 0.4), at(block(3.4, 2.6, 4, wall), -4, 0, 0.6)), 0.6, 0, -15);
  const top = V(0, 9.5, -7); for (const [x, z] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) { e.group.add(bar(V(x, 0, -7 + z), top, 0.09, steel)); e.group.add(bar(V(x * 0.55, 4.3, -7 + z * 0.55), V(-x * 0.55, 4.3, -7 + z * 0.55), 0.05, steel), bar(V(x * 0.55, 4.3, -7 + z * 0.55), V(x * 0.55, 4.3, -7 - z * 0.55), 0.05, steel)); }
  const pipe = e.add(cyl(0.1, 0.1, 9.5, mat("#d8d8d8", { metal: 0.7, rough: 0.3 }), 10), 0, 4.75, -7); const collar = e.add(cyl(0.5, 0.6, 0.35, mat("#4a4a50", { metal: 0.6 }), 18), 0, 0.17, -7);
  const snow = fx.snow(e, ruin ? 900 : 380);
  return Object.assign(e, { pipe, collar, snow });
}

export const kola: ReelDef = {
  id: "kola", title: "The deepest hole ever dug", outfit: "mason",
  build(R) {
    const crowd = R.extras(4);
    const st = site(R, "site", false), ru = site(R, "ruin", true);
    const mud = st.add(grp(cyl(1.5, 1.6, 0.5, mat("#5a4a3a"), 20), at(noInk(cyl(1.4, 1.4, 0.06, mat("#7a5a3a", { rough: 0.3 }), 20)), 0, 0.26, 0)), 2.6, 0.25, -3.6); const bubbles = Array.from({ length: 9 }, () => { const b = noInk(sph(0.16, mat("#b89868", { rough: 0.2 }), 10)); mud.add(b); return b; });
    st.reset = () => { mud.visible = false; st.pipe.visible = true; };
    const cap = ru.add(grp(cyl(0.75, 0.75, 0.12, mat("#7a4a30", { metal: 0.6, rough: 0.8 }), 20), ...Array.from({ length: 8 }, (_, i) => at(cyl(0.07, 0.07, 0.1, mat("#4a3020", { metal: 0.6 }), 6), 0.6 * Math.cos(i * 0.785), 0.1, 0.6 * Math.sin(i * 0.785)))), 0, 0.36, -7); const hell = ru.add(glowBall("#ff4020", 0.01, 0, 12, 10), 0, 0.8, -7); const scream = new Rings(ru.group, 3, "#ff6a4a", 1.4, 0.04); scream.g.position.set(0, 0.5, -7);
    ru.reset = () => { ru.pipe.visible = false; cap.visible = true; hell.visible = false; hell.light.intensity = 0; scream.set(-1); };
    // ---- the cross-section: 1 km = 2 units, surface at y = 0
    const cut = R.set("cut", makeEnv({ sky: "indoorDark", ground: "none", dust: false, exposure: 1.2 }));
    const H = 15 * KM, tex = canvasTex(256, 1024, (g) => { const bands = ["#8a7a6a", "#7a6a5c", "#86705e", "#6e6058", "#7c6658", "#665850", "#74584e", "#5e4c48", "#6a4840", "#5a3c38", "#643430", "#582a28"]; bands.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * 86, 256, 87); }); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${hash(i, 1) > 0.5 ? "255,240,220" : "20,10,10"},${0.05 + 0.1 * hash(i, 2)})`; g.fillRect(hash(i, 3) * 256, hash(i, 4) * 1024, 2 + 5 * hash(i, 5), 1 + 3 * hash(i, 6)); }
      g.font = "bold 20px sans-serif"; g.fillStyle = "rgba(255,255,255,0.8)"; for (let k = 2; k <= 14; k += 2) { const y = k / 15 * 1024; g.fillRect(0, y - 1, 34, 3); g.fillText(k + " km", 40, y + 7); } });
    cut.add(noInk(plane(7.5, H, new THREE.MeshBasicMaterial({ map: tex, color: "#c8c8c8" }))), 0, -H / 2, -8); cut.add(noInk(plane(40, 14, new THREE.MeshBasicMaterial({ color: "#9fc4e0" }))), 0, 7, -8.2); cut.add(noInk(plane(7.5, 0.3, new THREE.MeshBasicMaterial({ color: "#f4f8fc" }))), 0, 0.1, -7.95);
    cut.add(grp(...[-0.5, 0.5].map((x) => bar(V(x, 0, 0), V(0, 1.6, 0), 0.04, mat("#3a3a40")))), 0.6, 0.2, -7.9);
    const tri = (w: number, h: number, col: string, o = 0.5) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, -h); return noInk(new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: o }))); };
    cut.add(tri(2.6, 8.849 * KM, "#ffffff", 0.4), -2.2, 0, -7.9); cut.add(tri(1.5, 10.9 * KM, "#3a8ad8", 0.55), 2.6, 0, -7.9);
    const tag = (t: string, x: number, y: number, col = "#ffffff", w = 3.2) => cut.add(noInk(plane(w, w / 4, new THREE.MeshBasicMaterial({ map: canvasTex(384, 96, (g) => { g.clearRect(0, 0, 384, 96); g.font = "900 44px sans-serif"; g.fillStyle = col; g.textAlign = "center"; g.strokeStyle = "rgba(0,0,0,0.8)"; g.lineWidth = 8; g.strokeText(t, 192, 62); g.fillText(t, 192, 62); }), transparent: true }))), x, y, -7.8);
    tag("EVEREST", -2.2, -3.2); tag("8.8 km", -2.2, -4.1, "#ffe14d", 2.6); tag("OCEAN TRENCH", 2.3, -5.4, "#bfe4ff"); tag("10.9 km", 2.4, -6.3, "#ffe14d", 2.6);
    const hole = cut.add(noInk(box(0.16, 1, 0.02, new THREE.MeshBasicMaterial({ color: "#0a0a0c" }))), 0.6, 0, -7.85); const bit = cut.add(noInk(cone(0.2, 0.45, glowMat("#ffd24a", 1.6), 10)), 0.6, 0, -7.8); bit.rotation.x = Math.PI;
    const drops = Array.from({ length: 12 }, (_, i) => cut.add(noInk(sph(0.1 + 0.08 * hash(i, 7), glowMat("#58c8ff", 1.6), 10)), 1.3 + 1.6 * hash(i, 8), -(3.4 + 2.4 * hash(i, 9)) * KM, -7.8));
    const fossils = Array.from({ length: 7 }, (_, i) => cut.add(grp(noInk(torus(0.16, 0.035, glowMat("#f4f0d8", 1.3), 16)), noInk(sph(0.05, glowMat("#f4f0d8", 1.3), 6))), -2.4 + 0.55 * i + 0.2 * hash(i, 10), -6 * KM + 0.5 * Math.sin(i * 2.2), -7.8));
    const lens = cut.add(noInk(torus(0.9, 0.05, glowMat("#ffffff", 1.6), 40)), -1.2, -6 * KM, -7.75);
    const dash = cut.add(grp(...Array.from({ length: 9 }, (_, i) => at(noInk(box(0.5, 0.06, 0.02, new THREE.MeshBasicMaterial({ color: "#ffffff" }))), -3.3 + i * 0.82, 0, 0))), 0, -7 * KM, -7.8); const bas = tag("BASALT?", -1.7, -7 * KM + 0.5, "#ffffff", 2.6); const cross = cut.add(grp(...[0.5, -0.5].map((r) => { const b = noInk(box(2.5, 0.09, 0.02, glowMat("#ff4a3a", 1.6))); b.rotation.z = r * 0.5; return b; })), -1.7, -7 * KM + 0.5, -7.7); const gran = tag("GRANITE", 1.9, -7 * KM - 0.6, "#ffb090", 2.6);
    const heat = cut.add(glowBall("#ff5a2a", 0.01, 0, 14, 16), 0.6, -12.262 * KM, -7.4); const thermo = cut.add(grp(noInk(box(0.34, 3.2, 0.05, new THREE.MeshBasicMaterial({ color: "#f4f4f4" }))), at(noInk(sph(0.34, new THREE.MeshBasicMaterial({ color: "#e0261c" }), 14)), 0, -1.7, 0.02)), -2.2, -12.262 * KM + 2.2, -7.7); const merc = noInk(box(0.16, 1, 0.06, new THREE.MeshBasicMaterial({ color: "#e0261c" }))); thermo.add(merc);
    const mark = tag("12,262 m", 2.2, -12.262 * KM, "#ffe14d", 2.8);
    const dig = (km: number) => { const d = km * KM; hole.scale.y = Math.max(0.01, d); hole.position.y = -d / 2; bit.position.y = -d - 0.2; };
    cut.reset = (T) => { dig(12.262); bit.rotation.y = T * 14; [...drops, ...fossils, lens, dash, bas, cross, gran, thermo, mark].forEach((o) => (o.visible = false)); heat.visible = false; heat.light.intensity = 0; };
    const at_km = (km: number, dz = 4.2, fov = 46) => cam.push([0.2, -km * KM + 0.6, dz], [0, -km * KM, dz - 0.9], [0, -km * KM, -8], undefined, fov);
    // ---- the whole planet
    const gl = R.set("globe", spaceEnv());
    const sect = canvasTex(512, 512, (g) => { g.clearRect(0, 0, 512, 512); const L: [number, string][] = [[250, "#6a4a3a"], [246, "#d8602a"], [140, "#f0a030"], [58, "#fff2c0"]]; for (const [r, c] of L) { g.fillStyle = c; g.beginPath(); g.arc(256, 256, r, 0, 7); g.fill(); } g.strokeStyle = "#2a1a10"; g.lineWidth = 3; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.stroke(); });
    const earth = gl.add(noInk(plane(5.4, 5.4, new THREE.MeshBasicMaterial({ map: sect, transparent: true, fog: false }))), 0, 6.4, -9); const pin = gl.add(grp(noInk(box(0.05, 0.9, 0.02, glowMat("#ff3a2a", 2))), at(noInk(cone(0.14, 0.3, glowMat("#ff3a2a", 2), 8)), 0, -0.55, 0)), 0, 9.9, -8.9); (pin.children[1] as THREE.Mesh).rotation.x = Math.PI;
    const apple = gl.add(grp(sph(2.3, mat("#d8302a", { rough: 0.35 }), 32), at(cyl(0.07, 0.1, 0.9, mat("#5a3a20"), 8), 0, 2.5, 0), at(sph(0.5, mat("#4a9a3a"), 12), 0.5, 2.7, 0)), 0, 6.2, -9); (apple.children[2] as THREE.Mesh).scale.set(1, 0.25, 0.5);
    gl.reset = () => { earth.visible = pin.visible = true; apple.visible = false; };

    R.label("hook", "KOLA PENINSULA", "the Russian Arctic");
    R.label("why", "1970");
    R.label("deep", "12,262 m", undefined, { style: "big", dt: 3.2 });
    R.label("water", "WATER", "3 to 6 km down");
    R.label("fossil", "FOSSIL PLANKTON", "6 km down");
    R.label("heat", "180 °C", undefined, { style: "big" });
    R.label("stop", "TARGET: 15 km", "stopped in 1992");
    R.label("third", "⅓ OF THE CRUST");
    R.label("apple", "0.2 %", "of the way to the centre", { style: "big" });
    R.label("legend", "THE “WELL TO HELL”", "a hoax");
    R.label("end", "THE RECORD", "since 1979");

    const RIG = view.low(5.4, 10, -7, 50);
    R.shot("hook", "site", { cam: RIG, hero: { sx: -0.64, sd: 5.8, look: 0.5, arm: 0.9, expr: "wow" }, act: (c) => { st.pipe.rotation.y = c.T * 9; } });
    R.shot("why", "site", { cam: view.two(1, 2.2, 10, -6), hero: { sx: -0.66, sd: 5.6, look: 0.6, expr: "smile", arm: 0.6 }, act: (c) => { st.pipe.rotation.y = c.T * 9; for (let i = 0; i < 3; i++) crowd.put({ x: 1.6 + i * 0.9, z: -4.6 - (i % 2) * 0.6, outfit: i * 2 + 1, mode: "stand", expr: i ? "neutral" : "grin", look: -1, wave: i === 0 ? 0.5 : undefined }); } });
    R.shot("drill", "site", { cam: cam.push([1.8, 1.4, -2.4], [1.4, 1.2, -3.4], [0, 1.4, -7], undefined, 42), hero: null, act: (c) => { st.pipe.rotation.y = c.T * 16; st.pipe.position.x = 0.02 * Math.sin(c.T * 50); }, shake: () => 0.05 });
    R.shot("deep", "cut", { cam: (c) => { const km = lerp(0.2, 12.262, smooth(c.t / 5.2)); return { pos: [0.2, -km * KM + 1.2, 5.6], look: [0, -km * KM + 0.4, -8], fov: 50 }; }, hero: null, act: (c) => { dig(lerp(0.2, 12.262, smooth(c.t / 5.2))); mark.visible = c.t > 5.0; } });
    R.shot("water", "cut", { cam: at_km(4.6), hero: null, act: (c) => drops.forEach((o, i) => { o.visible = true; o.scale.setScalar(smooth((c.t - 0.3 - i * 0.12) / 0.4) * (1 + 0.15 * Math.sin(c.T * 4 + i))); }) });
    R.shot("fossil", "cut", { cam: at_km(6, 3.2, 44), hero: null, act: (c) => { fossils.forEach((o, i) => { o.visible = true; o.rotation.z = c.T * 0.6 + i; }); lens.visible = true; lens.position.x = -1.6 + 1.6 * Math.sin(c.T * 0.7); } });
    R.shot("basalt", "cut", { cam: at_km(7), hero: null, act: (c) => { dash.visible = bas.visible = true; cross.visible = c.t > 2.6; gran.visible = c.t > 3.4; cross.scale.setScalar(1 + 0.3 * pulse(c.t, 2.6, 0.08, 0.1, 0.3)); } });
    R.shot("mud", "site", { cam: view.on([2.6, 0.6, -3.6], 5.6, 2.0, 0.3, 42), hero: { sx: -0.64, sd: 4.6, look: 0.6, expr: "cringe" }, act: (c) => { mud.visible = true; bubbles.forEach((b, i) => { const ph = (c.T * (0.9 + 0.5 * hash(i, 11)) + i * 0.37) % 1; b.position.set(1.0 * Math.cos(i * 2.4) * (0.4 + 0.6 * hash(i, 12)), 0.28, 1.0 * Math.sin(i * 2.4) * (0.4 + 0.6 * hash(i, 13))); b.scale.setScalar(ph < 0.85 ? 0.3 + 1.6 * ph : 0.01); }); } });
    R.shot("heat", "cut", { cam: at_km(11.6, 4.6, 48), hero: null, act: (c) => { heat.visible = thermo.visible = true; heat.light.intensity = 60 + 30 * Math.sin(c.T * 5); heat.halo.scale.setScalar(1.6 + 0.3 * Math.sin(c.T * 5)); const k = smooth(c.t / 3); merc.scale.y = 0.2 + 2.7 * k; merc.position.y = -1.5 + (0.2 + 2.7 * k) / 2; }, shake: () => 0.02 });
    R.shot("stop", "site", { cam: RIG, hero: { sx: -0.64, sd: 5.8, look: 0.5, expr: "sad" }, act: (c) => { st.pipe.rotation.y = 9 * Math.min(c.T, c.T - c.t + 1.5) ; } });
    R.shot("third", "globe", { cam: cam.push([0, 8.6, -3], [0, 9.2, -5], [0, 9.2, -9], undefined, 40), hero: null, act: (c) => { pin.position.y = 9.9 - 0.25 * smooth(c.t / 2); } });
    R.shot("apple", "globe", { cam: view.low(6.3, 10, -9, 46), hero: (c) => ({ sx: -0.64, sd: 6.4, look: 0.5, arm: 0.7, expr: c.t > 5 ? "laugh" : "idea" }), act: (c) => { const a = c.t > 5; apple.visible = a; earth.visible = pin.visible = !a; apple.rotation.y = c.T * 0.5; } });
    R.shot("legend", "ruin", { cam: view.low(3.4, 9, -7, 50), hero: (c) => ({ sx: -0.64, sd: 5.6, look: 0.5, expr: c.u > 0.75 ? "deadpan" : "whisper" }), act: (c) => { const k = c.u < 0.75 ? 1 : 0; cap.visible = !k; hell.visible = !!k; hell.light.intensity = k * (50 + 30 * Math.sin(c.T * 9)); hell.halo.scale.setScalar(1 + 0.3 * Math.sin(c.T * 9)); if (k) scream.set(c.t, 6, 1.8, 0.6, 0.7, true); } });
    R.shot("end", "ruin", { cam: view.on([0, 0.5, -7], 5.2, 1.9, 0.5, 42), hero: (c) => ({ sx: -0.6, sd: 4.2, look: 0.6, expr: c.u > 0.6 ? "proud" : "smile", arm: 0.5 }) });
    void box;
  },
};
