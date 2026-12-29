// Object sheet: every new object of a story on a plain floor beside a 1.85 m grey figure, one object per second of "time".
//   node tools/reel_render.mjs objsheet --stills 0.5,1.5,2.5,3.5,4.5,5.5 --q draft
// The fraction of the second animates the object (the switch closes, the pump handle moves, the dynamo starts to smoke).
import * as THREE from "three";
import type { World, WAssets } from "../kit/worldsKit";
import { makeEnv, horse, gallop, cyl, sph, mat, at, V } from "../reel/kit";
import { knifeSwitch, setSwitch, waterPump, setPump, dynamo, setDynamo, butterfly, flap, shodHorse, crateStack } from "../reel/objects";

export const OBJ_NAMES = ["knife switch", "hand water pump", "dynamo", "horse", "shipping crates", "butterflies"];

export function makeObjSheet(_a: WAssets): World {
  const root = new THREE.Group();
  const env = makeEnv({ sky: "day", ground: "concrete" }); env.group.visible = true; root.add(env.group);
  const fog = new THREE.Fog(env.fog[0], env.fog[1], env.fog[2]);
  const GAP = 14, X = (i: number) => i * GAP;
  const dummy = (x: number, z = -0.4) => { const m = mat("#b8b4ac", { rough: 1 }); const b = cyl(0.19, 0.16, 1.42, m, 12); b.position.set(x, 0.71, z); const h = sph(0.215, m, 14); h.position.set(x, 1.635, z); env.add(b); env.add(h); };
  const sw = env.add(knifeSwitch(), X(0), 0, 0); dummy(X(0) - 1.0);
  const pump = env.add(waterPump(), X(1), 0, 0); dummy(X(1) - 1.3);
  const dyn = env.add(dynamo(), X(2), 0, 0); dummy(X(2) - 1.95, 0.9);
  const hs = env.add(shodHorse(horse("#8a5a36")), X(3), 0, 0); dummy(X(3) - 1.75, 0.9);
  env.add(crateStack(), X(4), 0, 0); dummy(X(4) - 1.4);
  const flies = [0, 1, 2].map((k) => env.add(butterfly(["#e8a23a", "#f2f2ea", "#d9603a"][k]), X(5), 1.3, 0)); dummy(X(5) - 0.75, -0.2);
  flies.forEach((f) => (f.halo.visible = true));
  // [look-at height, camera distance, camera height, side offset]
  const VIEW: [number, number, number, number][] = [[1.25, 4.2, 1.6, 1.6], [0.9, 4.4, 1.5, 1.7], [1.25, 10.8, 2.5, 3.6], [1.2, 11.6, 1.9, 2.4], [0.8, 5.2, 1.7, 2.0], [1.35, 2.6, 1.5, 0.6]];
  return {
    root, fog, bloom: { intensity: 0.5, threshold: 0.85, radius: 0.6 }, exposure: env.exposure,
    update(t, cam) {
      const i = Math.max(0, Math.min(OBJ_NAMES.length - 1, Math.floor(t))), u = t - Math.floor(t), v = VIEW[i];
      setSwitch(sw, u * 1.4); setPump(pump, 0.5 + 0.5 * Math.sin(t * 6)); setDynamo(dyn, t, u > 0.3 ? 1 : 0); gallop(hs, t, 9);
      flies.forEach((f, k) => { f.position.set(X(5) + 0.28 * Math.cos(t * 2 + k * 2.1), 1.3 + 0.16 * Math.sin(t * 3 + k), 0.22 * Math.sin(t * 2 + k * 2.1)); f.rotation.y = -t * 2 - k * 2.1; flap(f, t, k); });
      env.ticks.forEach((f) => f(t, fog));
      cam.fov = 38; cam.updateProjectionMatrix();
      cam.position.set(X(i) + v[3], v[2], v[1]); cam.lookAt(X(i) + (i === 3 ? 0.1 : -0.2), v[0], 0);
      return { focus: V(X(i), v[0], 0), cInf: 40 };
    },
  };
}
void at;
