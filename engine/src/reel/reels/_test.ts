// Kit smoke test: all eight outfits in a row, a crowd, a bolt, rings and a label.
import { ReelDef, makeEnv, cam, tree, rock, lamp, house, Bolt, Rings, V, crate, barrel, table } from "../kit";
import type { WorldOutfit } from "../../kit/heroWorlds";
const OUTFITS: WorldOutfit[] = ["jungle", "general", "noir", "pirate", "roman", "keeper", "mason", "rival"];
export const _test: ReelDef = {
  id: "_test", title: "kit test", outfit: "jungle",
  build(R) {
    const day = R.set("day", makeEnv({ sky: "day", ground: "grass", hills: true, clouds: 5 }));
    for (let i = 0; i < 9; i++) day.add(tree(4 + (i % 3), i % 2 ? "pine" : "round", undefined, i), -14 + i * 3.5, 0, -9 - (i % 3) * 2);
    day.add(house(5, 4, 5, { lit: 0.3 }), 7, 0, -7); day.add(rock(1.4), -4, 0, -3); day.add(crate(), 3.4, 0, -1.5); day.add(barrel(), 4.3, 0, -1.2); day.add(table(), -4.5, 0, 0.5);
    OUTFITS.slice(1).forEach((o) => R.actor(o, { outfit: o }));
    const night = R.set("night", makeEnv({ sky: "night", ground: "cobble", hills: true }));
    night.add(house(6, 6, 5, { lit: 0.6 }), -5, 0, -8); night.add(house(5, 4.5, 5, { lit: 0.5, wall: "#cfa88a" }), 2, 0, -8.5); night.add(lamp(), 3, 0, -2);
    const bolt = new Bolt(night.group), rings = new Rings(night.group, 4, "#9fc0ff");
    const crowd = R.extras();
    R.label("hook", "COLORADO SPRINGS", "1899");
    R.shot("hook", "day", {
      cam: cam.push([0, 3.2, 12], [0, 3.2, 12], [0, 3.0, 0], undefined, 36),
      hero: { at: [-1.2, 3.1, 0.6], look: 0.4, arm: 0.8, expr: "grin", mustache: "#2a201a" },
      cast: () => OUTFITS.slice(1).map((o, i) => ({ who: o, at: [(i < 3 ? 0 + i * 1.2 : -1.8 + (i - 3) * 1.2), i < 3 ? 3.1 : 0.9, 0.6] as [number, number, number], expr: (["wow", "smug", "stern", "laugh", "idea", "shock", "proud"] as const)[i], look: i % 2 ? -0.4 : 0.4 })),
    });
    R.shot("dark", "night", {
      cam: cam.orbit([0, 1.6, -1], 8, -20, 15, 1.8),
      hero: (c) => ({ at: [-1.2, 0, 0], look: 0.7, arm: 0.9, expr: c.t < 2 ? "shock" : "panic", pose: c.t > 3 ? "handsUp" : "default" }),
      act: (c) => {
        if (c.t % 1.2 < 0.5) bolt.strike(V(2, 9, -6), V(2.4, 0, -4), Math.floor(c.T * 12.5), 0.8); else bolt.off();
        rings.set(c.t - 0.5, 9, 2, 0.5, 0.8, true); rings.g.position.set(2.4, 0.05, -4);
        for (let i = 0; i < 6; i++) crowd.put({ x: -4 + i * 1.3, z: -3 - (i % 2), kind: i % 2 ? "soldier" : "folk", outfit: i, mode: i % 3 ? "stand" : "stroll", phase: c.T * 1.2 + i * 0.3, expr: i % 2 ? "shock" : "nervous", look: 1 });
      },
    });
  },
};
