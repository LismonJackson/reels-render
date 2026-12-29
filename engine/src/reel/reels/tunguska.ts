// Tunguska, 30 June 1908: an airburst flattens the taiga and leaves no crater.
import * as THREE from "three";
import { ReelDef, makeEnv, cam, view, avenue, V, mat, glowMat, block, cone, sph, blob, at, grp, noInk, pulse, hash, smooth, lerp, fx, tree, house, glowBall, Rings, lamp } from "../kit";

const C = V(0, 0, -14), BURST = V(0, 11, -14);
type Tr = { g: THREE.Group; bare: THREE.Group; r: number; ax: THREE.Vector3 };

export const tunguska: ReelDef = {
  id: "tunguska", title: "The explosion that left no crater", outfit: "rival",
  build(R) {
    R.actor("kulik", { outfit: "jungle", glasses: true, mustache: "#3a2a20" });
    const crowd = R.extras(6);
    // ---- the taiga (one forest, used standing and flattened)
    const tg = R.set("taiga", makeEnv({ sky: "golden", ground: "grass", groundColor: "#8aa862", hills: true, clouds: 3, shadowBox: 30 }));
    const trees: Tr[] = [];
    for (let i = 0; i < 64; i++) {
      const a = hash(i, 1) * 6.283, r = 1.5 + 24 * Math.sqrt(hash(i, 2)), x = C.x + Math.cos(a) * r, z = C.z + Math.sin(a) * r * 0.9;
      if (z > -4 && Math.abs(x) < 3.4) continue;
      const h = 4 + 3.5 * hash(i, 3), g = tree(h, "pine", "#356848", i), b = tree(h, "bare", undefined, i);
      tg.add(g, x, 0, z); tg.add(b, x, 0, z); b.visible = false; trees.push({ g, bare: b, r, ax: new THREE.Vector3(Math.sin(a), 0, -Math.cos(a)) });
    }
    /** k = 0 standing .. 1 the whole forest is down; the middle stays upright but stripped */
    const fell = (k: number) => trees.forEach((t) => { const u = smooth((k * 30 - t.r) / 3); if (t.r < 5) { t.g.visible = u < 0.5; t.bare.visible = !t.g.visible; } else { t.g.visible = true; t.bare.visible = false; t.g.quaternion.setFromAxisAngle(t.ax, u * 1.47); } });
    const ball = tg.add(glowBall("#ffe9b0", 0.7, 0, 80, 9), 0, 60, 0);
    const trail = noInk(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.55, 1, 10).translate(0, 0.5, 0), glowMat("#ffb060", 2.6, 0.7))); tg.group.add(trail);
    const front = noInk(new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.MeshBasicMaterial({ color: "#fff2c8", transparent: true, opacity: 0.25, depthWrite: false, fog: false }))); front.position.copy(BURST); tg.group.add(front);
    const rings = new Rings(tg.group, 4, "#fff2d0", 1.5, 0.05); rings.g.position.set(C.x, 0.08, C.z);
    const tent = tg.add(grp(at(cone(1.6, 2.6, mat("#c8a070", { flat: true }), 9), 0, 1.3, 0), at(cone(0.5, 0.9, mat("#3a2a20"), 6), 0, 0.45, 1.25)), 1.6, 0, -3.2);
    const rock = tg.add(blob(0.8, mat("#5a5048", { flat: true, rough: 1 }), 1), 0, 60, 0);
    /** the object flying in: u 0..1 along its path, ending at the burst point */
    const fly = (u: number, show = true) => { const p = V(lerp(-46, BURST.x, u), lerp(34, BURST.y, u), lerp(-40, BURST.z, u)); ball.position.copy(p); ball.light.intensity = show ? 260 : 0; ball.visible = show && u < 1; trail.visible = show && u < 1 && u > 0.02; trail.position.copy(p); trail.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), V(-46 - BURST.x, 34 - BURST.y, -40 - BURST.z).normalize()); trail.scale.set(1, 9, 1); };
    /** t = seconds since the burst */
    const burst = (t: number) => { const on = t > 0; front.visible = on && t < 2.2; front.scale.setScalar(0.5 + 16 * t); (front.material as THREE.MeshBasicMaterial).opacity = 0.5 * Math.max(0, 1 - t / 2.2); rings.set(t, 30, 2.4, 0.35, 0.9); tg.exposure = 1 + 2.2 * pulse(t, 0, 0.05, 0.1, 0.9); if (on) fell(smooth(t / 2.6)); };
    tg.reset = () => { fell(0); fly(0, false); front.visible = false; rings.set(-1); tg.exposure = 1; rock.visible = false; tent.rotation.z = 0; };

    // ---- a trading post far away
    const vg = R.set("village", makeEnv({ sky: "golden", ground: "dirt", groundColor: "#b89a6a", hills: true, clouds: 3 }));
    const huts = [-5.2, 0.2, 5.6].map((x, i) => vg.add(house(4.6, 3.2, 4.4, { wall: "#8a6240", roof: "#5a4034", lit: 0 }), x, 0, -8 - (i % 2) * 2));
    for (let i = 0; i < 9; i++) vg.add(tree(5 + 3 * hash(i, 4), "pine", "#356848", i), -16 + i * 4, 0, -17 - 3 * hash(i, 5));
    const glass = fx.embers(vg, 0.2, 1.2, -5.6, 3.2, "#dff4ff", 160, 3); vg.add(block(0.7, 0.5, 0.7, mat("#7a5a3a")), 2.6, 0, -3.2);
    vg.reset = () => { glass.mesh.visible = false; vg.exposure = 1; huts.forEach((h) => (h.rotation.z = 0)); };

    // ---- a city on the other side of the continent, at midnight
    const ct = R.set("city", makeEnv({ sky: "dusk", ground: "cobble", exposure: 1.35, clouds: 3 }));
    avenue(ct, { lit: 0.4, seed: 12, minH: 5, maxH: 9 }); for (const x of [-5, 5]) ct.add(lamp(3.4, "#ffd28a", 4), x, 0, -6);

    R.label("where", "TUNGUSKA", "30 June 1908");
    R.label("blast", "10–15 MEGATONS");
    R.label("trees", "2,150 km²", "of forest flattened", { style: "big" });
    R.label("far", "200 km AWAY");
    R.label("wait", "19 YEARS", undefined, { style: "big" });
    R.label("kulik", "1927", "Leonid Kulik's expedition");
    R.label("why", "50–60 METRES WIDE");
    R.label("end", "NO FRAGMENT FOUND");

    R.shot("hook", "taiga", { cam: view.low(9, 10, -14, 50), hero: (c) => ({ sx: -0.55, sd: 6.6, look: 0.5, expr: c.t > 2.6 ? "shock" : "smile", hatPopY: 50 * pulse(c.t, 2.6, 0.1, 0.3, 0.4) }),
      act: (c) => { fly(smooth(c.t / 2.6), true); burst(c.t - 2.6); }, shake: (c) => 0.08 * pulse(c.t, 2.6, 0.1, 1, 1.2) });
    R.shot("hook2", "taiga", { cam: view.top(18, -14, 8), hero: null, act: () => fell(1) });
    R.shot("where", "taiga", { cam: cam.push([1.2, 1.7, 10], [0.4, 1.9, 8.4], [0, 6, -14], [-6, 11, -18], 48), hero: { sx: -0.55, sd: 5.6, look: 0.6, arm: 0.8, expr: "smile" },
      act: (c) => { fly(smooth((c.t - 5.5) / 5) * 0.8, c.t > 5.5); } });
    R.shot("blast", "taiga", { cam: view.wide(7, 17, 2.4, -14, 50), hero: { sx: -0.6, sd: 7, look: 0.5, expr: "panic", pose: "handsUp" },
      act: (c) => { fly(0.8 + 0.2 * smooth(c.t / 0.5), c.t < 0.5); burst(c.t - 0.5); }, shake: (c) => 0.1 * pulse(c.t, 0.5, 0.1, 1.5, 2) });
    R.shot("trees", "taiga", { cam: cam.push([0, 20, 6], [0, 26, 9], [0, 0, -14], undefined, 46), hero: null, act: (c) => { fell(smooth(c.t / 4)); rings.set(c.t, 30, 4, 0.8, 0.6); } });
    R.shot("far", "village", { cam: view.two(1, 2, 9.5, -8), hero: (c) => ({ sx: -0.55, sd: 5.2, look: 0.6, expr: c.t > 1.2 ? "shock" : "smile", hatPopY: 40 * pulse(c.t, 1.2, 0.1, 0.2, 0.3) }),
      act: (c) => { glass.mesh.visible = c.t > 1.2 && c.t < 4.5; vg.exposure = 1 + 1.2 * pulse(c.t, 1.0, 0.1, 0.2, 0.8); crowd.put({ x: 2.6, y: c.t > 1.3 ? 0 : 0.5, z: -3.2, outfit: 2, mode: c.t > 1.3 ? "fall" : "sit", expr: c.t > 1.3 ? "shock" : "neutral", tilt: c.t > 1.3 ? 50 : 0 }); },
      shake: (c) => 0.07 * pulse(c.t, 1.2, 0.1, 0.8, 1) });
    R.shot("people", "taiga", { cam: view.two(1, 1.8, 10, -6), hero: { sx: -0.6, sd: 5.4, look: 0.6, expr: "sad" }, act: () => { fell(1); tent.rotation.z = 0.5; } });
    R.shot("glow", "city", { cam: view.low(8, 10, -12), hero: { sx: -0.55, sd: 6.4, look: 0.3, expr: "wow", arm: 0.6 }, act: (c) => { for (let i = 0; i < 3; i++) crowd.put({ x: 1.4 + i * 1.1, z: -2 - i * 1.2, outfit: i, mode: "stand", expr: "shock", look: 0 }); void c; } });
    R.shot("wait", "taiga", { cam: view.arc([0, 1.5, -12], 16, -20, 20, 3.4, 46), hero: null, act: () => fell(1) });
    R.shot("kulik", "taiga", { cam: view.two(-1, 2, 10, -10), hero: { sx: 0.6, sd: 5.2, look: -0.6, expr: "smile" },
      cast: (c) => [{ who: "kulik", sx: lerp(-1.1, -0.35, smooth(c.u * 1.3)), sd: 6.4, walk: c.u < 0.75 ? 1 : 0, look: 0.5, expr: "focus" }], act: () => fell(1) });
    R.shot("centre", "taiga", { cam: view.low(5, 9, -14), hero: null, cast: (c) => [{ who: "kulik", sx: -0.5, sd: 6.2, look: 0.6, expr: c.t > 1.5 ? "confused" : "wow", arm: 0.7 }], act: () => fell(1) });
    R.shot("why", "taiga", { cam: view.wide(8, 18, 2.6, -14, 52), hero: { sx: -0.62, sd: 7, look: 0.6, arm: 0.9, expr: "idea" },
      act: (c) => { const u = smooth(c.t / 6); rock.visible = u < 1; rock.position.set(lerp(-26, BURST.x, u), lerp(30, BURST.y, u), BURST.z); rock.rotation.set(c.T, c.T * 0.7, 0); burst(c.t - 6); } });
    R.shot("air", "taiga", { cam: cam.push([0.5, 5, 14], [-0.5, 7, 17], [0, 5, -14], undefined, 50), hero: null, act: (c) => { burst((c.t % 4.5) - 0.6); if (c.t % 4.5 < 0.6) fell(0); } });
    R.shot("end", "taiga", { cam: view.two(1, 2.2, 10, -10), hero: (c) => ({ sx: -0.5, sd: 5, look: 0.2, expr: c.u > 0.5 ? "whisper" : "stern", arm: 0.4 }), act: () => fell(1) });
    void sph;
  },
};
