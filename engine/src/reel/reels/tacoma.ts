// Tacoma Narrows Bridge, 7 November 1940: "Galloping Gertie" twists apart.
import * as THREE from "three";
import { ReelDef, makeEnv, room, cam, view, V, mat, glowMat, box, block, cyl, sph, cone, post3, bar, at, grp, noInk, pulse, hash, smooth, lerp, fx, underwater, fish, canvasTex, plane, Rings, tree } from "../kit";
import { Particles } from "../../kit/worldsKit";

const steel = (c = "#6a8a80") => mat(c, { metal: 0.4, rough: 0.6 });
const L = 76, N = 38, TW = 21; // span length, deck segments, tower offset from the middle

export const tacoma: ReelDef = {
  id: "tacoma", title: "Galloping Gertie", outfit: "mason",
  build(R) {
    R.actor("editor", { outfit: "rival", glasses: true });
    const crowd = R.extras(6);
    const br = R.set("bridge", makeEnv({ sky: "storm", ground: "water", waterY: -13, hills: true, clouds: 6, fog: ["#93a0aa", 40, 190], exposure: 1.15, shadowBox: 30 }));
    // approach road on the near shore, far shore
    br.add(block(40, 14, 26, mat("#7a8a6a")), 0, -14, 23); br.add(block(7, 0.3, 26, mat("#5a5e64")), 0, -0.14, 23);
    br.add(block(60, 14, 30, mat("#6f7f62")), 0, -14, -85);
    for (let i = 0; i < 6; i++) br.add(tree(5 + 2 * hash(i, 1), "pine", "#3f6a52", i), (i % 2 ? 1 : -1) * (16 + 3 * hash(i, 2)), 0, 26 + i * 1.5);
    // the bridge runs along -z from z = 10
    const B = new THREE.Group(); B.position.set(0, 0, 10 - L / 2); B.rotation.y = Math.PI / 2; br.group.add(B);
    const segs: THREE.Group[] = [];
    for (let i = 0; i < N; i++) {
      const s = grp(box(L / N + 0.02, 0.35, 6.6, mat("#5a5e64")), at(box(L / N + 0.02, 0.9, 0.2, steel()), 0, 0.3, 3.3), at(box(L / N + 0.02, 0.9, 0.2, steel()), 0, 0.3, -3.3));
      s.position.x = -L / 2 + (i + 0.5) * (L / N); s.traverse((m) => { (m as THREE.Mesh).castShadow = true; (m as THREE.Mesh).receiveShadow = true; }); B.add(s); segs.push(s);
    }
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) B.add(at(block(1.0, 28, 1.0, steel("#5f8478")), sx * TW, -13, sz * 3.9));
      for (const y of [3, 8.5, 14]) B.add(at(box(1.0, 0.9, 8.6, steel("#5f8478")), sx * TW, y, 0));
    }
    const cabY = (x: number) => { const a = Math.abs(x); return a <= TW ? 1.6 + 12.4 * (a / TW) ** 2 : lerp(14, 0.6, (a - TW) / (L / 2 - TW)); };
    for (const sz of [-1, 1]) for (let i = 0; i < 40; i++) { const x0 = -L / 2 + (i * L) / 40, x1 = x0 + L / 40; B.add(bar(V(x0, cabY(x0), sz * 3.9), V(x1, cabY(x1), sz * 3.9), 0.09, steel("#4a5a56"), 6)); }
    const car = grp(at(block(3.2, 0.6, 1.5, mat("#3a4a6a", { rough: 0.4 })), 0, 0.3, 0), at(block(1.5, 0.5, 1.4, mat("#3a4a6a", { rough: 0.4 })), -0.2, 0.9, 0), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => at(noInk(cyl(0.3, 0.3, 0.2, mat("#1c1c1c"), 12)), x, 0.3, z * 0.75))));
    car.children.slice(2).forEach((w) => (w.rotation.x = Math.PI / 2));
    const dog = grp(at(sph(0.2, mat("#c89a5a"), 12), 0, 0.2, 0), at(sph(0.15, mat("#c89a5a"), 12), 0.16, 0.42, 0), at(box(0.06, 0.2, 0.08, mat("#8a6030")), 0.14, 0.42, 0.14), at(box(0.06, 0.2, 0.08, mat("#8a6030")), 0.14, 0.42, -0.14), at(noInk(sph(0.03, mat("#101010"), 6)), 0.3, 0.44, 0));
    dog.position.set(0.9, 1.4, 0); car.add(dog); B.add(car);
    const wind = new Particles({ count: 900, box: [V(-14, -2, -50), V(14, 14, 12)], vel: [-16, -0.4, 0], jit: [3, 0.6, 0.4], size: 0.012, color: "#e8f0f6", opacity: 0.35, mode: "streak", streak: 0.9, near: 1.5, additive: false, seed: 61 });
    br.group.add(wind.mesh);
    const splash = new Rings(br.group, 4, "#ffffff", 1.2, 0.08); splash.g.position.set(0, -12.9, -28);
    const camBox = grp(at(block(0.5, 0.36, 0.3, mat("#2a2a2a")), 0, 1.3, 0), at(cyl(0.1, 0.12, 0.3, mat("#1a1a1a"), 10), 0, 1.48, 0.25), ...[0, 2.1, 4.2].map((a) => bar(V(0, 1.3, 0), V(Math.cos(a) * 0.45, 0, Math.sin(a) * 0.45), 0.02, mat("#5a4030"))));
    (camBox.children[1] as THREE.Mesh).rotation.x = Math.PI / 2; br.add(camBox, 2.6, 0, 14, Math.PI); camBox.visible = false;
    /** heave = vertical gallop (m), tw = twist (rad), drop = seconds since the centre span let go (or < 0) */
    const move = (T: number, heave: number, tw: number, drop = -1) => {
      segs.forEach((s, i) => {
        const x = s.position.x, u = clamp(( x + TW) / (2 * TW));
        const inSpan = Math.abs(x) < TW ? 1 : 0;
        let y = inSpan * heave * Math.sin(u * Math.PI * 3) * Math.sin(T * 2.6), rot = inSpan * tw * Math.sin(u * Math.PI * 2) * Math.sin(T * 2.9);
        if (drop > 0 && Math.abs(x) < 13) { const d = Math.max(0, drop - Math.abs(x) * 0.04); y -= 9 * d * d; rot += d * (hash(i, 5) - 0.5) * 2.5; s.rotation.z = d * (hash(i, 6) - 0.5); } else s.rotation.z = 0;
        s.position.y = Math.max(-13.5, y); s.rotation.x = rot; s.visible = s.position.y > -13.4;
      });
    };
    const clamp = (x: number) => Math.max(0, Math.min(1, x));
    const ride = (x: number) => { const i = Math.max(0, Math.min(N - 1, Math.floor((x + L / 2) / (L / N)))); car.position.set(x, segs[i].position.y + 0.2, 1.4 * Math.cos(segs[i].rotation.x)); car.rotation.x = segs[i].rotation.x; car.visible = segs[i].visible; };
    br.reset = (T) => { move(T, 0, 0); ride(-6); wind.mesh.visible = false; splash.set(-1); dog.visible = true; camBox.visible = false; };
    br.tick((T, f) => wind.set(T, f));

    // classroom
    const cl = R.set("class", makeEnv({ sky: "indoor" }));
    room(cl, { w: 14, d: 14, h: 6, wall: "#cfd8cc", windows: 2, floorColor: "#c8a878" });
    const board = canvasTex(512, 320, (g) => { g.fillStyle = "#24443a"; g.fillRect(0, 0, 512, 320); g.strokeStyle = "#f0f0e8"; g.lineWidth = 5; g.beginPath(); g.moveTo(110, 60); g.quadraticCurveTo(110, 150, 150, 160); g.quadraticCurveTo(190, 150, 190, 60); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(150, 160); g.lineTo(150, 240); g.moveTo(115, 240); g.lineTo(185, 240); g.stroke();
      g.beginPath(); for (let x = 250; x < 470; x += 4) g.lineTo(x, 150 + 46 * Math.sin((x - 250) * 0.09)); g.stroke(); for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(250, 150, 30 + i * 22, -0.6, 0.6); g.stroke(); } });
    cl.add(grp(block(6.4, 3.8, 0.14, mat("#6a4a30")), at(plane(6, 3.4, mat("#ffffff", { map: board, rough: 0.9 })), 0, 1.9, 0.08)), 0, 1.1, -6.6);
    cl.add(block(3, 0.9, 1.2, mat("#8a6240")), 0, 0, -3.4);
    const model = grp(box(2.4, 0.12, 0.9, mat("#5a5e64")), at(box(2.4, 0.3, 0.06, steel()), 0, 0.1, 0.45), at(box(2.4, 0.3, 0.06, steel()), 0, 0.1, -0.45)); cl.add(model, 0, 1.7, -3.4);
    const arrows = [0, 1, 2, 3].map((i) => { const a = noInk(grp(at(cyl(0.03, 0.03, 0.7, glowMat("#7fd0ff", 1.6), 6), 0, 0, 0), at(cone(0.1, 0.24, glowMat("#7fd0ff", 1.6), 8), 0, 0.46, 0))); a.rotation.x = -Math.PI / 2; cl.add(a, -0.9 + i * 0.6, 1.7, -1.8); return a; });

    // the reef
    const rf = R.set("reef", underwater({ far: 30 }));
    for (let i = 0; i < 9; i++) { const g = box(4 + 3 * hash(i, 1), 0.4, 0.4, steel("#4a6a62")); rf.add(g, -3 + 6 * hash(i, 2), 0.3 + 2.2 * hash(i, 3), -8 - 8 * hash(i, 4)); g.rotation.set(0.5 * (hash(i, 5) - 0.5), hash(i, 6) * 3, 0.7 * (hash(i, 7) - 0.5)); }
    for (let i = 0; i < 12; i++) rf.add(grp(at(cone(0.12 + 0.1 * hash(i, 8), 0.9 + hash(i, 9), mat(i % 2 ? "#c85a6a" : "#5ab88a", { flat: true }), 6), 0, 0.5, 0)), -6 + 12 * hash(i, 10), 0, -3 - 10 * hash(i, 11));
    const shoal = Array.from({ length: 9 }, (_, i) => rf.add(fish(0.45 + 0.3 * hash(i, 12), ["#f0a040", "#e86a5a", "#f0d060"][i % 3]), 0, 2, -6));
    rf.tick((T) => shoal.forEach((f, i) => { const a = T * (0.25 + 0.1 * hash(i, 13)) + i * 0.9; f.position.set(Math.cos(a) * (3 + i * 0.35), 1.4 + 0.5 * i * 0.5 + 0.3 * Math.sin(T + i), -7 + Math.sin(a) * 3.2); f.rotation.y = -a - Math.PI / 2; f.tail.rotation.y = 0.5 * Math.sin(T * 9 + i); }));

    R.label("open", "1 JULY 1940", "third longest suspension bridge on Earth");
    R.label("slim", "8 FT GIRDERS", "the plan had 25 ft trusses");
    R.label("gertie", "GALLOPING GERTIE");
    R.label("day", "7 NOVEMBER", "wind about 40 mph");
    R.label("only", "TUBBY", "the only life lost");
    R.label("myth", "NOT RESONANCE");
    R.label("flutter", "AEROELASTIC FLUTTER");
    R.label("end", "TODAY: A REEF", "about 180 ft down");

    const ALONG = cam.push([0.6, 2.6, 21], [-0.4, 3.2, 18.5], [0, 3.5, -30], undefined, 46);
    R.shot("hook", "bridge", { cam: cam.push([13, 4, 22], [10, 5, 20], [0, 1, -24], undefined, 46), hero: { sx: -0.55, sd: 5.6, look: 0.7, expr: "shock", arm: 0.8 }, act: (c) => { move(c.T, 0.3, 0.55); ride(-6); wind.mesh.visible = true; }, shake: () => 0.03 });
    R.shot("open", "bridge", { cam: ALONG, hero: { sx: -0.5, sd: 5.4, look: 0.5, arm: 0.8, expr: "proud" } });
    R.shot("slim", "bridge", { cam: view.on([3.3, 1.3, 5], 6, 1.7, 0.2), hero: { sx: -0.6, sd: 4.4, look: 0.7, arm: 0.9, expr: "skeptic" } });
    R.shot("gertie", "bridge", { cam: cam.push([4.5, 1.6, 20], [3.2, 1.8, 17], [0, 1, -26], undefined, 44), hero: { sx: 0.6, sd: 4.6, look: -0.6, expr: "confused" },
      act: (c) => { move(c.T, 0.9, 0); ride(-6); for (let i = 0; i < 2; i++) crowd.put({ x: -1.5 + i * 2.2, y: segs[4 + i].position.y + 0.2, z: 4 - i * 2.5, outfit: i * 2, mode: "stand", expr: "nervous", tilt: 5 * Math.sin(c.T * 2.6 + i) }); } });
    R.shot("drive", "bridge", { cam: ALONG, hero: { sx: 0.55, sd: 5, look: -0.4, expr: "cringe" }, act: (c) => { move(c.T, 0.7, 0); ride(lerp(-L / 2 + 3, 6, c.u)); } });
    R.shot("day", "bridge", { cam: cam.push([-9, 3, 22], [-7, 3.6, 20], [0, 3, -24], undefined, 46), hero: (c) => ({ sx: 0.5, sd: 5.2, look: -0.6, expr: "stern", hatPopY: 20 * pulse(c.t, 1, 0.2, 0.3, 0.4) }), act: (c) => { wind.mesh.visible = true; move(c.T, 0.5, 0.05); ride(-6); } });
    R.shot("twist", "bridge", { cam: (c) => ({ ...ALONG(c), roll: 0.05 * Math.sin(c.T * 2.9) }), hero: { sx: -0.55, sd: 5.2, look: 0.5, expr: "shock" }, act: (c) => { wind.mesh.visible = true; move(c.T, 0.2, 0.6 * smooth(c.t / 2.5)); ride(-6); }, shake: () => 0.025 });
    R.shot("car", "bridge", { cam: cam.push([2.5, 1.5, 15], [1.8, 1.5, 12.5], [0, 1.0, 0], undefined, 40), hero: null,
      cast: (c) => [{ who: "editor", at: [-1.2, segs[N - 5].position.y + 0.2, lerp(-2, 5, c.u)], pose: "sneak", expr: "panic", look: 0.2, walk: 0.6 }],
      act: (c) => { wind.mesh.visible = true; move(c.T, 0.2, 0.55); ride(-14); }, shake: () => 0.03 });
    R.shot("tubby", "bridge", { cam: (c) => { const p = new THREE.Vector3(); dog.getWorldPosition(p); return { pos: [p.x + 2.4, p.y + 0.9, p.z + lerp(5.5, 4.2, c.u)], look: [p.x, p.y, p.z], fov: 36 }; }, hero: null, act: (c) => { wind.mesh.visible = true; move(c.T, 0.15, 0.4); ride(-14); dog.rotation.y = 0.4 * Math.sin(c.T * 2); }, cInf: 9 });
    R.shot("fall", "bridge", { cam: cam.push([15, 3, 16], [17, 1.5, 14], [0, -3, -26], [0, -8, -26], 46), hero: null, act: (c) => { wind.mesh.visible = true; move(c.T, 0.2, 0.6, c.t - 0.7); ride(-2); splash.set(c.t - 2.2, 14, 2.4, 0.5, 0.9); }, shake: (c) => 0.06 * pulse(c.t, 0.7, 0.1, 1.2, 1) });
    R.shot("only", "bridge", { cam: cam.push([6, 2.4, 22], [5, 2.2, 20], [0, -2, -24]), hero: { sx: -0.5, sd: 4.6, look: 0.4, expr: "sad" }, act: (c) => { move(c.T, 0, 0, 9); car.visible = false; splash.set(c.t, 16, 3, 0.9, 0.5, true); } });
    R.shot("film", "bridge", { cam: view.on([2.6, 1.5, 14], 6, 1.7, -0.3), hero: { sx: -0.62, sd: 4.6, look: 0.7, arm: 0.8, expr: "idea" }, act: (c) => { camBox.visible = true; move(c.T, 0, 0, 9); car.visible = false; crowd.put({ x: 3.6, z: 14.6, outfit: 2, mode: "stand", expr: "shock", look: -1 }); } });
    R.shot("myth", "class", { cam: view.two(1, 2.6, 8.5, -6.6), hero: (c) => ({ sx: -0.55, sd: 4.4, look: 0.6, arm: 0.8, expr: c.u > 0.6 ? "deadpan" : "smug" }), act: () => arrows.forEach((a) => (a.visible = false)) });
    R.shot("flutter", "class", { cam: view.on([0, 1.8, -3.4], 5.6, 1.9, 0.3), hero: { sx: -0.64, sd: 4.2, look: 0.7, arm: 0.9, expr: "idea" },
      act: (c) => { const k = smooth(c.t / 6); model.rotation.x = (0.1 + 0.6 * k) * Math.sin(c.T * (3 + 2 * k)); arrows.forEach((a, i) => { a.visible = true; a.position.z = -1.6 - ((c.T * 1.4 + i * 0.3) % 1.2); }); } });
    R.shot("end", "reef", { cam: view.arc([0, 1.8, -10], 13, -20, 16, 2), hero: { sx: -0.55, sd: 5, look: 0.6, expr: "smile", arm: 0.6 } });
    void fx; void sph; void post3;
  },
};
