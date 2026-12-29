// The Christmas truce, Western Front, December 1914.
import * as THREE from "three";
import { ReelDef, Env, makeEnv, room, cam, view, V, mat, glowMat, box, block, cyl, sph, cone, post3, bar, at, grp, noInk, pulse, hash, smooth, lerp, fx, tree, glowBall, table, Rings, scatterMesh } from "../kit";
import { soldier } from "../../kit/toon";

const BRIT = (i: number) => ({ ...soldier(i), jacket: "#8a7a4a", pants: "#7a6a40", hat: "cap", cap: "#8a7a4a", rifle: false, belt: "#5a4a30", buttons: "#c8b060" });
const GER = (i: number) => ({ ...soldier(i + 1), jacket: "#6f7f82", pants: "#5f6f72", hat: "cap", cap: "#5a6a6c", rifle: false, belt: "#2a2a2a", buttons: "#c8c8c8" });
type Front = Env & { candles: ReturnType<typeof glowBall>[]; song: Rings; flash: ReturnType<typeof glowBall>; tin: THREE.Mesh; crosses: THREE.Group };
function front(sky: "night" | "storm"): Front {
  const e = makeEnv({ sky, ground: "snow", groundColor: sky === "night" ? "#b8c4e0" : "#eef2f8", fog: sky === "night" ? ["#101a30", 24, 150] : ["#c8d0d8", 26, 150], exposure: sky === "night" ? 1.3 : 1.05, shadowBox: 26 });
  const bag = new THREE.BoxGeometry(0.8, 0.32, 0.45);
  for (const [z, n] of [[1.2, 26], [-25, 30]] as const) e.group.add(scatterMesh(bag, mat("#a89a78", { rough: 1 }), n * 2, (i) => [-12 + (i % n) * 0.9 + (i >= n ? 0.45 : 0), i >= n ? 0.5 : 0.16, z + 0.05 * hash(i, 1), 0.1 * (hash(i, 2) - 0.5), 1]));
  e.add(block(40, 0.5, 1.6, mat("#3a3028")), 0, -0.45, 2.3); e.add(block(40, 0.5, 1.6, mat("#3a3028")), 0, -0.45, -26.2);
  for (let i = 0; i < 12; i++) { const x = -11 + i * 2, z = -6 - 3 * hash(i, 3) - (i % 2) * 8; e.add(grp(post3(0.05, 1.1, mat("#4a3a2c"), 5), at(bar(V(-1, 0.9, 0), V(1, 0.7, 0), 0.012, mat("#2a2a2a")), 0, 0, 0), at(bar(V(-1, 0.5, 0), V(1, 0.6, 0), 0.012, mat("#2a2a2a")), 0, 0, 0)), x, 0, z); }
  for (let i = 0; i < 6; i++) e.add(tree(4 + 2 * hash(i, 4), "bare", undefined, i), (i % 2 ? 1 : -1) * (5 + 6 * hash(i, 5)), 0, -9 - i * 2.6);
  for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(new THREE.CircleGeometry(1.2 + hash(i, 6), 18), mat("#5a5048", { rough: 1 })); c.rotation.x = -Math.PI / 2; c.position.set(-7 + 14 * hash(i, 7), 0.03, -5 - 16 * hash(i, 8)); noInk(c); e.group.add(c); }
  const candles = Array.from({ length: 9 }, (_, i) => e.add(glowBall("#ffcf7a", 0.06, 0, 7, 0.5), -8 + i * 2, 0.95, -24.8));
  for (let i = 0; i < 4; i++) { const t = e.add(tree(1.5, "pine", "#2f6a48", i), -6.5 + i * 4.4, 0.75, -24.9); for (let k = 0; k < 4; k++) t.add(at(noInk(sph(0.05, glowMat(["#ff5a4a", "#ffd24a", "#7ac8ff"][k % 3], 3), 6)), 0.25 * Math.cos(k * 1.7), 0.6 + k * 0.22, 0.25 * Math.sin(k * 1.7))); }
  const song = new Rings(e.group, 4, "#ffe6a8", 1.4, 0.03, true); song.g.position.set(0, 2, -24);
  const flash = e.add(glowBall("#ffb060", 0.4, 0, 90, 10), 8, 2, -70);
  const tin = e.add(cyl(0.12, 0.12, 0.2, mat("#b8b8b0", { metal: 0.7, rough: 0.4 }), 10), 0, 0.12, -12);
  const crosses = e.add(grp(...[-1.6, 0, 1.6].map((x) => at(grp(post3(0.04, 1.0, mat("#6a5030"), 5), at(box(0.6, 0.08, 0.06, mat("#6a5030")), 0, 0.7, 0)), x, 0, 0))), 4.6, 0, -13);
  fx.snow(e, 900);
  const f = Object.assign(e, { candles, song, flash, tin, crosses });
  f.reset = () => { candles.forEach((c) => { c.light.intensity = 0; c.visible = false; }); song.set(-1); flash.light.intensity = 0; flash.visible = false; tin.visible = false; crosses.visible = false; };
  return f;
}

export const truce1914: ReelDef = {
  id: "truce1914", title: "The night the war stopped", outfit: "rival",
  build(R) {
    R.actor("general", { outfit: "general", mustache: "#d8d4cc" });
    const crowd = R.extras(18);
    const night = R.set("night", front("night")), day = R.set("day", front("storm"));
    const hq = R.set("hq", makeEnv({ sky: "indoor" })); room(hq, { w: 12, d: 12, h: 5.5, wall: "#9a8a70", windows: 2, floorColor: "#a88858" }); hq.add(table(3.6, 1.6, 0.95, "#5a3a26"), 0, 0, -3.4);
    hq.add(at(box(2.6, 0.02, 1.2, mat("#e8dcc0")), 0, 0.97, -3.4));
    const light = (f: Front, k: number, T: number) => f.candles.forEach((c, i) => { const on = k * 9 > i; c.visible = on; c.light.intensity = on ? 5 * (0.8 + 0.2 * Math.sin(T * 9 + i)) : 0; });
    /** british soldiers behind the near parapet, germans behind the far one; out = 0 in the trenches .. 1 meeting in the middle */
    const lines = (c: { T: number }, out: number, o: { expr?: "smile" | "grin" | "neutral" | "nervous" | "whistle" | "laugh" | "stern"; n?: number; wave?: boolean } = {}) => {
      const n = o.n ?? 5;
      for (let i = 0; i < n; i++) {
        const x = -4 + i * (8 / Math.max(1, n - 1)), walk = out > 0.02 && out < 0.98;
        crowd.put({ x: x - 0.45, y: lerp(-0.75, 0, smooth(out * 4)), z: lerp(1.6, -11.6, out), outfit: BRIT(i), mode: walk ? "march" : "stand", phase: c.T * 1.1 + i * 0.3, expr: o.expr ?? "neutral", look: 0, wave: o.wave ? 0.6 + 0.4 * Math.sin(c.T * 5 + i) : undefined });
        crowd.put({ x: x + 0.45, y: lerp(-0.6, 0, smooth(out * 4)), z: lerp(-25.6, -12.4, out), outfit: GER(i), mode: walk ? "march" : "stand", phase: c.T * 1.1 + i * 0.3 + 0.5, expr: o.expr ?? "neutral", look: 0, wave: o.wave ? 0.6 + 0.4 * Math.sin(c.T * 5 + i + 2) : undefined, scale: out < 0.5 ? 1 : 1 });
      }
    };

    R.label("war", "WESTERN FRONT", "December 1914");
    R.label("shout", "MERRY CHRISTMAS, ENGLISHMEN");
    R.label("number", "100,000", "British and German soldiers", { style: "big" });
    R.label("football", "A RATION TIN FOR A BALL");
    R.label("generals", "FRIENDLY CONTACT FORBIDDEN");
    R.label("never", "1915: A FEW   1916: NONE");

    const ACROSS = cam.push([0.8, 2.2, 11], [0.2, 2.6, 9.2], [0, 2.2, -24], undefined, 46);
    R.shot("hook", "night", { cam: ACROSS, hero: { sx: -0.6, sd: 5.6, look: 0.5, expr: "confused", facing: "front" }, act: (c) => { night.song.set(c.t - 4, 22, 3, 0.7, 0.6, true); lines(c, 0); } });
    R.shot("war", "night", { cam: view.top(13, -12, 9), hero: null, act: (c) => lines(c, 0) });
    R.shot("lights", "night", { cam: cam.push([1, 1.8, -12], [0.4, 1.9, -15], [0, 1.4, -25], undefined, 44), hero: null, act: (c) => { light(night, smooth(c.t / 5), c.T); lines(c, 0, { expr: "smile" }); }, focus: [0, 1.2, -25] });
    R.shot("carols", "night", { cam: cam.push([-0.6, 1.9, -14], [0, 1.8, -16.5], [0, 1.3, -25], undefined, 42), hero: null, act: (c) => { light(night, 1, c.T); night.song.set(c.t, 16, 2.6, 0.6, 0.7, true); lines(c, 0, { expr: "whistle" }); }, focus: [0, 1.2, -25] });
    R.shot("shout", "night", { cam: ACROSS, hero: { sx: -0.62, sd: 5.4, look: 0.5, expr: "wow", arm: 0.6 }, act: (c) => { light(night, 1, c.T); night.song.set(c.t, 22, 3, 0.8, 0.5, true); lines(c, 0, { expr: "grin", wave: true }); } });
    R.shot("out", "day", { cam: view.wide(2, 15, 3.4, -12, 48), hero: null, act: (c) => lines(c, smooth(c.t / 6.5) * 0.98, { expr: "nervous" }) });
    R.shot("gifts", "day", { cam: cam.push([2.4, 1.7, -5.6], [1.6, 1.7, -7.4], [0, 1.2, -12], undefined, 40), hero: null, act: (c) => lines(c, 1, { expr: "grin", n: 4, wave: true }), focus: [0, 1.3, -12] });
    R.shot("bury", "day", { cam: view.on([4.6, 0.9, -13], 7, 1.8, -0.5), hero: { sx: -0.62, sd: 4.6, look: 0.6, expr: "sad" }, act: (c) => { day.crosses.visible = true; lines(c, 1, { expr: "stern", n: 3 }); } });
    R.shot("number", "day", { cam: view.top(15, -12, 8), hero: null, act: (c) => lines(c, 1, { expr: "smile", n: 9, wave: true }) });
    R.shot("football", "day", { cam: view.wide(1.6, 14, 2.6, -12, 46), hero: { sx: -0.66, sd: 6, look: 0.6, expr: "laugh" },
      act: (c) => { day.tin.visible = true; const a = c.T * 1.6; day.tin.position.set(3.2 * Math.sin(a), 0.12 + 0.5 * Math.abs(Math.sin(a * 2)), -12 + 2 * Math.cos(a * 0.7)); day.tin.rotation.set(c.T * 6, 0, c.T * 4);
        for (let i = 0; i < 6; i++) crowd.put({ x: -4 + i * 1.6 + 0.6 * Math.sin(a + i), z: -11 - (i % 2) * 2.2 + 0.5 * Math.cos(a + i), outfit: i % 2 ? GER(i) : BRIT(i), mode: "march", phase: c.T * 2 + i * 0.3, expr: "laugh", look: Math.sin(a) > 0 ? 1 : -1 }); } });
    R.shot("generals", "hq", { cam: view.two(1, 1.5, 8.5, -3.4), hero: { sx: -0.62, sd: 4.6, look: 0.6, expr: "cringe" },
      cast: (c) => [{ who: "general", at: [0.3, 0, -4.4], look: -0.2, expr: "angry", comicFx: "squiggles", arm: 0.9, tap: Math.abs(Math.sin(c.T * 7)) }] });
    R.shot("back", "night", { cam: ACROSS, hero: { sx: -0.6, sd: 5.6, look: 0.4, expr: "sad" }, act: (c) => { lines(c, 0, { expr: "stern" }); const k = pulse(c.t % 2.3, 0.2, 0.05, 0.1, 0.5); night.flash.visible = k > 0.02 && c.t > 3; night.flash.light.intensity = 300 * k; }, shake: (c) => (c.t > 3 ? 0.04 * pulse(c.t % 2.3, 0.2, 0.05, 0.2, 0.4) : 0) });
    R.shot("never", "night", { cam: view.talk(1.6, 3), hero: { sx: 0, sd: 3.8, look: 0, expr: "sad" }, act: (c) => lines(c, 0) });
    R.shot("end", "night", { cam: cam.crane(0, 12, 1.8, 4.6, [0, 2, -24], 46), hero: { sx: -0.55, sd: 6, look: 0.4, expr: "smile" }, act: (c) => { light(night, 1, c.T); lines(c, 0, { expr: "smile" }); } });
    void cone; void cyl; void view; void block;
  },
};
