// Dagen H, 3 September 1967: Sweden switches from driving on the left to driving on the right.
import * as THREE from "three";
import { ReelDef, Env, makeEnv, cam, view, avenue, V, mat, glowMat, box, block, cyl, sph, post3, bar, at, grp, noInk, pulse, hash, smooth, lerp, tree, house, truck, canvasTex, plane, lamp, scatterMesh } from "../kit";

const COLS = ["#c8402c", "#3a6a9a", "#e8c040", "#5a8a5a", "#e8e4d8", "#7a5a8a"];
const hTex = () => canvasTex(128, 128, (g) => { g.fillStyle = "#f0c820"; g.beginPath(); g.moveTo(64, 4); g.lineTo(124, 64); g.lineTo(64, 124); g.lineTo(4, 64); g.closePath(); g.fill(); g.strokeStyle = "#1a1a1a"; g.lineWidth = 6; g.stroke(); g.fillStyle = "#1a1a1a"; g.fillRect(42, 36, 12, 56); g.fillRect(74, 36, 12, 56); g.fillRect(42, 58, 44, 12); });
type Road = Env & { cars: (THREE.Group & { dir: number; z0: number })[]; sign: THREE.Group };
function road(sky: "day" | "night" | "golden"): Road {
  const e = makeEnv({ sky, ground: "grass", groundColor: sky === "night" ? "#4a6a4a" : "#9ac070", hills: true, clouds: sky === "night" ? 0 : 4, shadowBox: 24 });
  const tar = e.add(plane(8, 110, mat("#5a5e66", { rough: 0.85 })), 0, 0.02, -40); tar.rotation.x = -Math.PI / 2; tar.receiveShadow = true; noInk(tar);
  e.group.add(scatterMesh(new THREE.BoxGeometry(0.16, 0.02, 2.2), mat("#f2f2e8"), 22, (i) => [0, 0.04, 10 - i * 5, 0, 1]));
  for (const s of [-1, 1]) e.group.add(scatterMesh(new THREE.BoxGeometry(0.14, 0.02, 110), mat("#f2f2e8"), 1, () => [s * 3.7, 0.04, -40, 0, 1]));
  for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1; e.add(house(4.6, 3.4, 4.4, { wall: i % 3 ? "#b8402c" : "#e8c860", roof: "#3a3a40", lit: sky === "night" ? 0.6 : 0, seed: i }), s * 9.5, 0, -4 - Math.floor(i / 2) * 11, -s * Math.PI / 2); e.add(tree(5 + 2 * hash(i, 2), i % 3 ? "round" : "pine", undefined, i), s * (6.6 + hash(i, 3)), 0, -9.5 - Math.floor(i / 2) * 11); }
  if (sky === "night") for (let i = 0; i < 4; i++) e.add(lamp(4.2, "#ffd9a0", 16), (i % 2 ? 1 : -1) * 4.6, 0, -2 - i * 9);
  const cars = Array.from({ length: 6 }, (_, i) => Object.assign(e.add(truck(COLS[i], i === 4 ? "van" : "car"), 0, 0, 0), { dir: i % 2 ? 1 : -1, z0: -6 - i * 9 }));
  const sign = e.add(grp(post3(0.05, 2.4, mat("#888888")), at(plane(1.0, 1.0, mat("#ffffff", { map: hTex(), opacity: 0.99, double: true })), 0, 2.7, 0)), -4.6, 0, -1.5);
  return Object.assign(e, { cars, sign });
}
/** side -1 = keep left, +1 = keep right (fractions = mid-swap); speed in m/s; T is time */
const traffic = (r: Road, T: number, side: number, speed: number, travelled?: number) => r.cars.forEach((c) => {
  const d = travelled ?? T * speed; let z = c.z0 + c.dir * d; z = ((((z + 62) % 76) + 76) % 76) - 62;
  c.position.set(-c.dir * side * 1.85 * -1 * -1, 0.02 * Math.abs(Math.sin(T * 12 + c.z0)), z); c.position.x = (c.dir < 0 ? 1 : -1) * side * 1.85; c.rotation.y = c.dir < 0 ? Math.PI / 2 : -Math.PI / 2;
});

export const dagenh: ReelDef = {
  id: "dagenh", title: "The day Sweden switched sides", outfit: "mason",
  build(R) {
    const crowd = R.extras(8);
    const day = R.set("day", road("day")), night = R.set("night", road("night")), dawn = R.set("dawn", road("golden"));
    // props on the day set
    const barrier = day.add(grp(post3(0.1, 1.1, mat("#f2f2f2")), at(box(7.4, 0.14, 0.14, mat("#d8302a")), 3.6, 1.1, 0)), -3.8, 0, -14); barrier.visible = false;
    const flags = [["#2a5aa8", "#f0c830", -5.2], ["#c8302a", "#2a3a8a", 5.2]].map(([a, b, x]) => day.add(grp(post3(0.05, 4, mat("#dddddd")), at(plane(1.5, 1, mat(a as string, { double: true })), 0.8, 3.5, 0), at(noInk(box(1.5, 0.2, 0.03, mat(b as string))), 0.8, 3.5, 0.02), at(noInk(box(0.2, 1, 0.03, mat(b as string))), 0.55, 3.5, 0.02)), x as number, 0, -14));
    const urn = day.add(grp(block(0.9, 1.0, 0.7, mat("#e8e4d8")), at(box(0.5, 0.03, 0.1, mat("#1a1a1a")), 0, 1.01, 0)), 0.2, 0, -3); urn.visible = false;
    const carton = day.add(grp(block(0.5, 0.9, 0.5, mat("#f2f2ee")), at(plane(0.42, 0.42, mat("#ffffff", { map: hTex(), opacity: 0.99 })), 0, 0.5, 0.26)), 0.9, 0, -2.6); carton.visible = false; carton.scale.setScalar(1.5);
    const bus = day.add(grp(block(7, 2.2, 2.2, mat("#3a6a9a", { rough: 0.5 })), at(box(6.6, 0.7, 2.24, mat("#9fc8e0", { rough: 0.1 })), 0, 1.6, 0), ...[-1, 1].map((s) => at(box(0.9, 1.6, 0.06, mat("#f0c820")), 1.8, 1.0, s * 1.12)), ...[-2.4, 2.4].flatMap((x) => [-1, 1].map((z) => at(noInk(cyl(0.42, 0.42, 0.3, mat("#1c1c1c"), 14)), x, 0.3, z * 1.0)))), -1.85, 0.12, -40, Math.PI / 2); bus.children.slice(4).forEach((w) => (w.rotation.x = Math.PI / 2)); bus.visible = false;
    const arrow = day.add(grp(post3(0.05, 2.2, mat("#888888")), at(box(1.3, 0.5, 0.06, mat("#2a5aa8")), 0, 2.3, 0), at(noInk(box(0.7, 0.12, 0.02, mat("#ffffff"))), 0, 2.3, 0.04), at(noInk(box(0.28, 0.12, 0.02, mat("#ffffff"))), 0.3, 2.38, 0.04)), 4.6, 0, -3); arrow.visible = false;
    const train = day.add(grp(...[0, 1, 2].map((i) => at(block(2.4, 2.6, 7, mat("#3a8a5a", { rough: 0.5 })), 0, 0.4, -i * 7.4)), ...[0, 1, 2].map((i) => at(box(2.44, 0.8, 6, mat("#bfe0f0", { rough: 0.1 })), 0, 2.1, -i * 7.4))), -1.85, 0, -40); train.visible = false;
    day.reset = (T) => { [barrier, urn, carton, bus, arrow, train].forEach((o) => (o.visible = false)); flags.forEach((f) => (f.visible = false)); day.cars.forEach((c) => (c.visible = true)); traffic(day, T, -1, 7); day.sign.visible = false; };
    night.reset = (T) => { traffic(night, T, -1, 0, 0); night.sign.visible = true; };
    dawn.reset = (T) => { traffic(dawn, T, 1, 6); dawn.sign.visible = true; };

    R.label("hook", "3 SEPTEMBER 1967", "05:00");
    R.label("vote", "83%", "voted to stay on the left", { style: "big" });
    R.label("prep", "350,000 SIGNS");
    R.label("night", "DAGEN H", "H for right-hand traffic");
    R.label("stop", "04:50", undefined, { style: "big" });
    R.label("go", "05:00", undefined, { style: "big" });
    R.label("result", "157", "minor accidents on the day", { style: "big" });
    R.label("fade", "6 WEEKS");
    R.label("end", "THE METRO STILL RUNS ON THE LEFT");

    const DOWN = cam.push([0.4, 2.6, 12], [-0.3, 3.2, 14], [0, 1, -12], undefined, 46);
    R.shot("hook", "dawn", { cam: DOWN, hero: { sx: -0.62, sd: 6, look: 0.5, arm: 0.8, expr: "wow" }, act: (c) => { const k = smooth((c.t - 3.6) / 1.6); traffic(dawn, c.T, lerp(-1, 1, k), 0, 0); } });
    R.shot("why", "day", { cam: cam.push([0.5, 6, 6], [0, 8, 4], [0, 0, -14], undefined, 46), hero: null,
      act: (c) => { barrier.visible = true; flags.forEach((f) => (f.visible = true)); day.cars.forEach((car) => { const d = c.T * 5; let z = car.z0 + car.dir * d; z = ((((z + 62) % 76) + 76) % 76) - 62; const k = smooth((-14 - z) / 5 + 0.5) * 2 - 1; car.position.set((car.dir < 0 ? 1 : -1) * 1.85 * k, 0, z); car.rotation.y = car.dir < 0 ? Math.PI / 2 : -Math.PI / 2; }); barrier.rotation.z = 1.2; } });
    R.shot("cars", "day", { cam: cam.push([-1.2, 1.5, 9], [-1.6, 1.6, 7.6], [-1, 1, -8], undefined, 42), hero: { sx: 0.7, sd: 4.6, look: -0.6, expr: "cringe" },
      act: (c) => { day.cars.forEach((car, i) => { car.visible = i < 3; }); const [van, on, me] = [day.cars[0], day.cars[1], day.cars[2]];
        van.position.set(-1.85, 0, -14 - c.t * 0.6); van.rotation.y = Math.PI / 2; const out = pulse(c.t, 1.2, 0.8, 1.2, 0.5); me.position.set(-1.85 + 3.6 * out, 0, -6 - c.t * 0.9); me.rotation.y = Math.PI / 2; on.position.set(1.85, 0, -46 + c.t * 9); on.rotation.y = -Math.PI / 2; },
      shake: (c) => 0.06 * pulse(c.t, 3.1, 0.1, 0.3, 0.4) });
    R.shot("vote", "day", { cam: view.on([0.2, 1.1, -3], 5.6, 1.7, 0.4), hero: { sx: -0.62, sd: 4.4, look: 0.6, expr: "skeptic", arm: 0.6 },
      act: (c) => { urn.visible = true; traffic(day, c.T, -1, 3); for (let i = 0; i < 3; i++) crowd.put({ x: 1.5 + i * 0.9, z: -3.2 - i * 0.5, outfit: i, mode: "stand", expr: "stern", look: -1, wave: i === 0 ? 0.3 : undefined }); } });
    R.shot("anyway", "day", { cam: view.talk(), hero: { sx: 0, sd: 3.8, look: 0, expr: "deadpan", pose: "handsUp" }, act: (c) => traffic(day, c.T, -1, 5) });
    R.shot("prep", "day", { cam: view.on([4.6, 2.2, -3], 6, 1.8, -0.5), hero: { sx: -0.6, sd: 4.6, look: 0.7, arm: 0.9, expr: "focus", tap: 1 }, act: (c) => { arrow.visible = true; arrow.children.slice(1).forEach((p) => void p); arrow.rotation.y = Math.PI * smooth((c.t - 2.6) / 1.2); traffic(day, c.T, -1, 5); } });
    R.shot("bus", "day", { cam: cam.push([5, 2, 4], [4, 2.2, 2], [-1.85, 1.4, -6], undefined, 46), hero: { sx: 0.62, sd: 4.6, look: -0.7, expr: "idea", arm: 0.7 }, act: (c) => { day.cars.forEach((car) => (car.visible = false)); bus.visible = true; bus.position.z = -10 + c.t * 0.9; } });
    R.shot("song", "day", { cam: view.on([0.9, 1.2, -2.6], 5.2, 1.6, 0.4), hero: (c) => ({ sx: -0.62, sd: 4.2, look: 0.5, expr: c.t > 4 ? "laugh" : "smile", arm: 0.6, tap: Math.abs(Math.sin(c.T * 5)) }), act: (c) => { carton.visible = true; carton.rotation.y = 0.3 * Math.sin(c.T * 1.3); traffic(day, c.T, -1, 4); } });
    R.shot("night", "night", { cam: DOWN, hero: { sx: -0.6, sd: 6, look: 0.4, expr: "whisper" }, act: (c) => traffic(night, c.T, -1, 2.5 * (1 - smooth(c.t / 3)), 2.5 * Math.min(c.t, 3) * (1 - 0.5 * smooth(c.t / 3))) });
    R.shot("stop", "night", { cam: cam.push([0, 7, 8], [0, 10, 6], [0, 0, -12], undefined, 46), hero: null, act: (c) => traffic(night, c.T, lerp(-1, 1, smooth((c.t - 4.5) / 3.5)), 0, 6) });
    R.shot("go", "dawn", { cam: DOWN, hero: { sx: -0.62, sd: 6, look: 0.5, expr: "proud", arm: 0.8 }, act: (c) => traffic(dawn, c.T, 1, 0, 6 + 5 * c.t * smooth(c.t / 2)) });
    R.shot("result", "day", { cam: view.two(1, 1.6, 10, -8), hero: { sx: -0.62, sd: 5, look: 0.5, expr: "confused", arm: 0.5 }, act: (c) => { traffic(day, c.T, 1, 3); day.sign.visible = true; } });
    R.shot("why2", "day", { cam: cam.push([3, 1.4, 6], [2.6, 1.5, 4.6], [1.85, 1, -4], undefined, 40), hero: null, act: (c) => { traffic(day, c.T, 1, 1.2); day.sign.visible = true; crowd.put({ x: 4.2, z: -2, outfit: 2, mode: "stand", expr: "nervous", look: -1 }); } });
    R.shot("fade", "day", { cam: DOWN, hero: { sx: -0.62, sd: 6, look: 0.5, expr: "deadpan" }, act: (c) => { traffic(day, c.T, 1, 4 + 6 * smooth(c.u)); day.sign.visible = true; } });
    R.shot("end", "day", { cam: cam.push([2.6, 2.2, 8], [3.2, 2.4, 10], [-1.2, 1.6, -10], undefined, 46), hero: { sx: 0.6, sd: 5, look: -0.6, expr: "smug", arm: 0.8 }, act: (c) => { day.cars.forEach((car) => (car.visible = false)); train.visible = true; train.position.z = -46 + c.t * 7; } });
    void V; void bar; void glowMat; void sph; void avenue; void view;
  },
};
