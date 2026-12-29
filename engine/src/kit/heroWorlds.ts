// The V2 hero (bean head, plum-black ink, brass/cyan goggles, azure striped scarf) in three costumes for the
// "same hero, different channel" showcase of video 41 (WorldsV3Scene.tsx):
//   jungle  – bush hat with the goggles on its band, khaki field shirt, big pack + bedroll, neck bandana, machete
//   general – peaked cap with the goggles on its band, olive tunic, gold shoulder boards, ribbon bar + medals, pointer
//   noir    – aviator cap + goggles (as in V2), tan trench coat with collar up, scarf, black umbrella
//   roman   – laurel wreath with the goggles on the forehead, white tunic with red clavi, toga over the left shoulder, sandals, open-palm gesture
//   pirate  – tricorn hat with the goggles on its front, long red-brown frock coat with gold trim and cuffs, scarf, brass spyglass
// Same design space as heroV2.ts: 600 x 1000 units, centre x 300, sole at y 970 (the card in cast.ts / SU).
import { Pen, INK, SKIN as SKIN0, mul, blobPts, Blob } from "./toon";

type P2 = [number, number];
export type WorldOutfit = "jungle" | "general" | "noir" | "pirate" | "roman" | "keeper" | "mason" | "rival" | "custom";
export type Viseme = "_" | "A" | "O" | "E" | "S" | "M";

export const EXPRESSIONS = [
  "smile", "grin", "smug", "stern", "wow",
  "focus", "laugh", "shock", "angry", "sad",
  "confused", "skeptic", "panic", "whisper", "proud",
  "exhausted", "idea", "evil", "cringe", "deadpan",
] as const;
export type HeroExpr = (typeof EXPRESSIONS)[number];

export type WorldHeroOpts = {
  outfit: WorldOutfit;
  t: number;            // seconds (idle bob, scarf flutter, walk cycle)
  walk?: number;        // 0 = stand, 1 = full walk cycle
  look?: number;        // -1 .. 1: where the face looks (screen left .. right)
  blink?: number;       // 0 open .. 1 shut
  expr?: HeroExpr;      // 20 distinct hard-snappable cartoon expressions
  vis?: Viseme;         // mouth shape while talking
  arm?: number;         // 0..1 the gesture arm
  tap?: number;         // small extra emphasis motion 0..1
  light?: number;       // canvas angle the key light comes FROM
  scarfDir?: number;    // -1 = scarf tail blows to screen left, 1 = right
  mustache?: string;    // optional handlebar mustache hex colour (e.g. "#f4f2ec" for old master)
  glasses?: boolean;    // optional thick round spectacles (e.g. boss/inspector character)
  scarf?: [string, string, string]; // optional custom scarf palette [main, darkStripe, goldStripe]
  facing?: "front" | "back";        // v3.0: turn away to walk through doors, inspect props, or face explosions!
  pose?: "default" | "crossedArms" | "point" | "handsUp" | "sneak"; // v3.0: expressive full-body poses
  hatPopY?: number;                 // v3.0: px upward pop of hat on shock/explosion beats (0..90)
  comicFx?: "none" | "squiggles" | "spark" | "exclaim"; // v3.0: 2D hand-drawn comic accents beside head
  design?: HeroDesign;              // outfit "custom": a character drawn for one story (see reel/characters.ts)
};

/** Where the parts of the figure are on the 600 x 1000 design canvas at this moment (they move with the idle bob, the walk and the pose). */
export type Geo = {
  sole: number; torsoBot: number; chin: number; hc: number; hipY: number;   // y of the soles, hem of the torso, chin, head centre, hips
  lk: number; gs: number;            // look -1..1, gesture side (-1 = screen left, 1 = right)
  light: number; t: number; arm: number; tap: number; walk: number;
  lSh: [number, number]; rSh: [number, number]; handL: [number, number]; handR: [number, number];   // handR is the gesture hand
  tp: [number, number][]; hp: [number, number][];      // outline of the torso and of the head
  facing: "front" | "back"; pose: string;
};
/** A character of its own. Each hook draws one layer with the Pen; all are optional except the torso. Colours are plain hex strings. */
export type HeroDesign = {
  id: string;                         // unique name: part of the sprite cache key
  skin?: string; hand?: string;       // face colour; hand colour (default: the dark mitten of the house style)
  hatShadow?: boolean;                // a soft shadow across the forehead, for characters with a brimmed hat
  mustache?: string; glasses?: boolean;   // the rig's handlebar moustache (colour) and round spectacles
  legs?: string; legW?: number; boots?: string;
  sleeve?: string;
  torsoShape?: Partial<Blob>;         // a = half width (96), b = half height (132)
  under?: (p: Pen, g: Geo) => void;   // over the legs, under arms and torso: skirt, coat tails, cape, backpack
  torso: (p: Pen, g: Geo) => void;    // the garment: fill g.tp, then details (p.clip(g.tp, ...) keeps them inside)
  neck?: (p: Pen, g: Geo) => void;    // collar, tie, scarf
  prop?: (p: Pen, g: Geo) => void;    // the thing in the gesture hand (g.handR), default pose only
  hair?: (p: Pen, g: Geo) => void;    // hair and hat, over the head, before the face
  beard?: (p: Pen, g: Geo) => void;   // under the mouth
  face?: (p: Pen, g: Geo) => void;    // last: glasses, monocle, pipe
};

const rad = (d: number) => (d * Math.PI) / 180;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const curve = (a: P2, k: P2, b: P2, n = 10): P2[] => {
  const c: P2 = [2 * k[0] - (a[0] + b[0]) / 2, 2 * k[1] - (a[1] + b[1]) / 2];
  const out: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, s = 1 - t;
    out.push([s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]]);
  }
  return out;
};

const AZURE = "#1BB3FF", AZ_DARK = "#0c6ca8", GOLD = "#ffe066";

export function drawWorldHero(p: Pen, o: WorldHeroOpts) {
  const {
    outfit, t, walk = 0, look = 0, blink = 0, expr = "smile", vis = "_", arm = 0, tap = 0,
    light = -Math.PI * 0.72, facing = "front", pose = "default", hatPopY = 0, comicFx = "none",
  } = o;
  const scMain = o.scarf?.[0] ?? (outfit === "mason" ? "#cc342c" : outfit === "rival" ? "#2ca35a" : AZURE);
  const scDark = o.scarf?.[1] ?? (outfit === "mason" ? "#7e1c16" : outfit === "rival" ? "#166235" : AZ_DARK);
  const scGold = o.scarf?.[2] ?? GOLD;
  const g = p.g;
  const D = outfit === "custom" ? o.design : undefined, SKIN = D?.skin ?? SKIN0;
  if (outfit === "custom" && !D) throw new Error('outfit "custom" needs a design');
  const SLEEVE = outfit === "mason" ? "#2c3f58" : outfit === "rival" ? "#344048" : D?.sleeve ?? "#241726";
  const sole = 970, ow = 13.5, thick = light + Math.PI;
  const speaking = vis !== "_";

  const bob = walk > 0 ? Math.abs(Math.sin(t * 5.6)) * 12 * walk : Math.sin(t * 2.6) * 4;
  const torsoBot = sole - 305 + bob - (outfit === "noir" ? -40 : 0);
  const chin = torsoBot - 245 - (outfit === "noir" ? 40 : 0);
  const hc = chin - 110;
  const hipY = torsoBot - 28;
  const lk = Math.max(-1, Math.min(1, look));
  const G: Geo = { sole, torsoBot, chin, hc, hipY, lk, gs: 1, light, t, arm, tap, walk, lSh: [215, chin + 42], rSh: [385, chin + 42], handL: [168, chin + 245], handR: [432, chin + 245], tp: [], hp: [], facing, pose };

  // ---------------- legs + boots ----------------
  const legCol = D ? D.legs ?? "#252936" : outfit === "general" ? "#2f3a22" : outfit === "noir" ? "#1d2230" : outfit === "roman" ? "#f3c9a0" : outfit === "keeper" ? "#212e3b" : "#252936";
  const legW = D ? D.legW ?? 18 : outfit === "general" ? 22 : 18;
  const drawBoot = (fx: number, fy: number, dir: number, ang = 0) => {
    p.rot = [rad(ang), fx, fy];
    if (outfit === "roman") {
      // caligae-style sandal: bare foot, leather sole, straps crossing up the shin
      p.poly([[fx - 16 * dir, fy - 18], [fx + 14 * dir, fy - 20], [fx + 48 * dir, fy - 2], [fx + 50 * dir, fy + 10], [fx - 20 * dir, fy + 10]], "#f3c9a0", 9);
      p.stroke([[fx - 22 * dir, fy + 12], [fx + 52 * dir, fy + 12]], 9, "#5a3418");
      for (let k = 0; k < 3; k++) p.stroke([[fx - 15 * dir, fy - 6 - k * 22], [fx + 14 * dir, fy - 16 - k * 22]], 6, "#7a4a24");
      p.stroke([[fx + 6 * dir, fy - 2], [fx + 34 * dir, fy + 2]], 6, "#7a4a24");
    } else if (outfit === "general") {
      // tall polished jackboot with a white shine
      p.poly([[fx - 22 * dir, fy - 120], [fx + 20 * dir, fy - 120], [fx + 22 * dir, fy - 16], [fx + 54 * dir, fy - 6], [fx + 56 * dir, fy + 16], [fx - 24 * dir, fy + 16]], "#16181d", 11);
      p.stroke([[fx - 6 * dir, fy - 104], [fx - 4 * dir, fy - 40]], 7, "#6c7488");
    } else {
      const col = D ? D.boots ?? "#2a1f1c" : outfit === "jungle" ? "#6b4526" : outfit === "keeper" ? "#222930" : "#2a1f1c";
      p.poly([[fx - 20 * dir, fy - 60], [fx + 18 * dir, fy - 60], [fx + 22 * dir, fy - 14], [fx + 52 * dir, fy - 4], [fx + 54 * dir, fy + 16], [fx - 24 * dir, fy + 16]], col, 11);
      p.stroke([[fx - 22 * dir, fy + 14], [fx + 52 * dir, fy + 14]], 10, "#241726");
      if (outfit === "keeper") {
        p.stroke([[fx - 20 * dir, fy - 56], [fx + 18 * dir, fy - 56]], 12, "#e8b828"); // yellow rubber boot cuff
        p.stroke([[fx - 10 * dir, fy - 42], [fx - 8 * dir, fy - 12]], 5, "#607080");
      }
      if (outfit === "jungle") {
        p.stroke([[fx - 22 * dir, fy - 62], [fx + 20 * dir, fy - 62]], 14, "#e8dcc0"); // rolled socks
        p.stroke([[fx + 4 * dir, fy - 44], [fx + 16 * dir, fy - 40]], 5, "#f5e6cc");
        p.stroke([[fx + 6 * dir, fy - 30], [fx + 18 * dir, fy - 26]], 5, "#f5e6cc");
      }
    }
    p.rot = null;
  };
  {
    const isSneak = pose === "sneak";
    const s = Math.sin(t * (isSneak ? 6.8 : 5.6)) * (isSneak ? Math.max(0.85, walk) : walk);
    const lfx = 262 + s * (isSneak ? 72 : 58), rfx = 338 - s * (isSneak ? 72 : 58);
    const lift = isSneak ? 56 : 28;
    const lfy = sole - 20 - Math.max(0, s) * lift, rfy = sole - 20 - Math.max(0, -s) * lift;
    const stance = outfit === "general" ? 10 : 0;
    const kneeOff = isSneak ? 28 : 6;
    p.stroke(curve([272, hipY], [(272 + lfx) / 2 + kneeOff, (hipY + lfy) / 2 - (isSneak ? 22 : 0)], [lfx - stance, lfy]), legW, legCol);
    p.stroke(curve([328, hipY], [(328 + rfx) / 2 + kneeOff, (hipY + rfy) / 2 - (isSneak ? 22 : 0)], [rfx + stance, rfy]), legW, legCol);
    drawBoot(lfx - stance, lfy, -1, -s * (isSneak ? 18 : 10));
    drawBoot(rfx + stance, rfy, 1, s * (isSneak ? 18 : 10));
    if (outfit === "jungle") {
      // khaki shorts under the shirt hem
      p.poly([[226, hipY - 30], [374, hipY - 30], [386, hipY + 58], [312, hipY + 62], [300, hipY + 30], [288, hipY + 62], [214, hipY + 58]], "#b9a26c", 10);
    }
  }

  const sway = Math.sin(t * 2.1) * 1.5 + (speaking ? Math.sin(t * 9.5) * 1.8 : 0);
  p.rot = [rad(sway + (walk > 0 ? 3 : 0)), 300, hipY];

  // ---------------- behind the torso: scarf tail, pack, umbrella shaft ----------------
  const w1 = Math.sin(t * 8.5) * 22, w2 = Math.cos(t * 7.2) * 28;
  const scarfDir = o.scarfDir ?? -1; // fixed wind side: never flips when the head turns
  if (outfit !== "general" && !D) {
    const len = outfit === "jungle" ? 0.55 : 1.0;
    const stx0 = 300 + scarfDir * 44, sty0 = chin + 28;
    const tail: P2[] = [
      [stx0, sty0 - 22], [stx0 + scarfDir * 115 * len, sty0 - 8 + w1 * len], [stx0 + scarfDir * 225 * len, sty0 + 24 + w2 * len],
      [stx0 + scarfDir * 212 * len, sty0 + 82 + w2 * len], [stx0 + scarfDir * 108 * len, sty0 + 48 + w1 * len], [stx0, sty0 + 26],
    ];
    p.poly(tail, scMain, 11);
    p.clip(tail, () => {
      for (let k = 0; k < 4; k++) {
        const sx = stx0 + scarfDir * (45 + k * 48) * len;
        p.stroke([[sx, sty0 - 60], [sx - scarfDir * 14, sty0 + 130]], 16, k % 2 === 0 ? scDark : scGold);
      }
    });
    p.poly(tail, null, 11);
  }
  if (outfit === "jungle") {
    // big field pack behind the torso (shows on both sides) + rolled bedroll above the shoulders
    p.poly([[176, chin + 20], [424, chin + 20], [440, torsoBot - 40], [404, torsoBot + 6], [196, torsoBot + 6], [160, torsoBot - 40]], "#56663a", 12);
    p.stroke([[172, chin + 120], [428, chin + 120]], 10, "#3d4a28");
    p.ell(300, chin + 2, 150, 34, "#cbb88a", 11);
    p.stroke([[214, chin - 26], [214, chin + 30]], 9, "#7a4a28");
    p.stroke([[386, chin - 26], [386, chin + 30]], 9, "#7a4a28");
    // side pouch + canteen
    p.poly([[148, torsoBot - 120], [186, torsoBot - 120], [190, torsoBot - 50], [146, torsoBot - 50]], "#4a5830", 9);
  }

  if (D?.under) { D.under(p, G); p.rot = null; }

  // ---------------- arms ----------------
  const lSh: P2 = [215, chin + 42], rSh: P2 = [385, chin + 42];
  const armCol = "#241726";
  const drawArm = (pts: [P2, P2, P2], col = armCol, w = 16) => {
    p.stroke(curve(pts[0], pts[1], pts[2]), w, col);
    p.dot(pts[2][0], pts[2][1], w, armCol);
  };
  const gs = outfit === "general" ? (lk < -0.45 ? -1 : 1) : lk >= 0 ? 1 : -1; // gesture side follows the look (the general keeps pointing at his tank)
  let handL: P2 = [168, chin + 245], handR: P2 = [432, chin + 245];
  if (pose === "handsUp") {
    // Both arms thrown wildly up in shock/panic!
    handL = [155, hc + 10];
    handR = [445, hc + 10];
    p.band(curve(lSh, [145, chin + 60], handL), SLEEVE, 24, 9, "round");
    p.band(curve(rSh, [455, chin + 60], handR), SLEEVE, 24, 9, "round");
    p.dot(handL[0], handL[1], 17, "#241726");
    p.dot(handR[0], handR[1], 17, "#241726");
  } else if (pose === "point") {
    // Dramatic outstretched pointing arm on gesture side + fist on hip
    const sh = gs > 0 ? rSh : lSh;
    const bs = gs > 0 ? lSh : rSh;
    handR = [300 + gs * 255, chin + 46 - tap * 18];
    p.band(curve(sh, [300 + gs * 195, chin + 76], handR), SLEEVE, 24, 9, "round");
    p.ell(handR[0] + gs * 12, handR[1], 18, 12, SKIN, 7);
    handL = [300 - gs * 116, torsoBot - 88];
    p.band(curve(bs, [300 - gs * 168, chin + 136], handL), SLEEVE, 24, 9, "round");
    p.dot(handL[0], handL[1], 16, "#241726");
  } else if (pose === "crossedArms") {
    handL = [250, chin + 140];
    handR = [350, chin + 140];
  } else if (D) {
    // gesture arm rises with `arm`; the other hangs at the side
    const a = arm, sh = gs > 0 ? rSh : lSh, bs = gs > 0 ? lSh : rSh;
    handR = [300 + gs * lerp(150, 226, a), lerp(chin + 228, chin + 40, a) - tap * 24];
    p.band(curve(sh, [300 + gs * lerp(176, 200, a), lerp(chin + 146, chin + 96, a)], handR), SLEEVE, 25, 9, "round");
    p.dot(handR[0], handR[1], 17, D.hand ?? "#241726");
    handL = [300 - gs * 150, chin + 236];
    p.band(curve(bs, [300 - gs * 176, chin + 142], handL), SLEEVE, 25, 9, "round");
    p.dot(handL[0], handL[1], 16, D.hand ?? "#241726");
  } else if (outfit === "jungle") {
    // right hand: machete hanging -> raised to the shoulder (arm), left hand on the pack strap
    const a = arm;
    handR = [lerp(440, 470, a), lerp(chin + 238, chin - 30, a) + tap * -18];
    drawArm([rSh, [lerp(458, 492, a), lerp(chin + 150, chin + 90, a)], handR]);
    handL = [244, chin + 92];
    drawArm([lSh, [170, chin + 150], handL]);
  } else if (outfit === "general") {
    // pointer arm toward the look side, the other hand behind the back
    const a = arm;
    const px = 300 + gs * lerp(150, 228, a), py = lerp(chin + 150, chin + 10, a) - tap * 26;
    const sh = gs > 0 ? rSh : lSh;
    handR = [px, py];
    drawArm([sh, [300 + gs * lerp(150, 175, a), lerp(chin + 120, chin + 70, a)], handR]);
    const bs = gs > 0 ? lSh : rSh;
    handL = [300 - gs * 70, chin + 190];
    drawArm([bs, [300 - gs * 140, chin + 140], handL]);
  } else if (outfit === "roman") {
    // open-palm gesture toward the look side: hangs (arm 0) -> raised out to the side (arm 1); other hand holds the toga fold
    const a = arm;
    const sh = gs > 0 ? rSh : lSh;
    handR = [300 + gs * lerp(140, 236, a), lerp(chin + 232, chin + 70, a) - tap * 16];
    drawArm([sh, [300 + gs * lerp(170, 196, a), lerp(chin + 140, chin + 120, a)], handR], "#f3c9a0", 19);
    const bs = gs > 0 ? lSh : rSh;
    handL = [300 - gs * 70, torsoBot - 110];
    drawArm([bs, [300 - gs * 150, chin + 150], handL], "#f3c9a0", 19);
  } else if (outfit === "pirate") {
    // spyglass hand on the look side: hangs low (arm 0) -> raised to the eye (arm 1); the other fist on the hip
    const a = arm;
    const sh = gs > 0 ? rSh : lSh;
    handR = [300 + gs * lerp(150, 92, a), lerp(chin + 230, chin - 40, a)];
    drawArm([sh, [300 + gs * lerp(176, 168, a), lerp(chin + 140, chin + 60, a)], handR], "#7a2c1e", 20);
    const bs = gs > 0 ? lSh : rSh;
    handL = [300 - gs * 118, torsoBot - 92];
    drawArm([bs, [300 - gs * 168, chin + 130], handL], "#7a2c1e", 20);
  } else if (outfit === "keeper") {
    // bright yellow oilskin sleeves (band with ink outline): gesture hand raises glowing brass lantern; other hand on hip
    const a = arm;
    const sh = gs > 0 ? rSh : lSh;
    handR = [300 + gs * lerp(156, 224, a), lerp(chin + 216, chin + 24, a) - tap * 22];
    p.band(curve(sh, [300 + gs * lerp(176, 200, a), lerp(chin + 142, chin + 92, a)], handR), "#e6b422", 26, 9, "round");
    p.dot(handR[0], handR[1], 17, "#241726");
    const bs = gs > 0 ? lSh : rSh;
    handL = [300 - gs * 124, torsoBot - 86];
    p.band(curve(bs, [300 - gs * 172, chin + 134], handL), "#e6b422", 26, 9, "round");
    p.dot(handL[0], handL[1], 16, "#241726");
  } else if (outfit === "mason") {
    // heavy navy work sleeves: gesture hand raises stone-mason's wooden mallet; other hand rests confidently on belt
    const a = arm;
    const sh = gs > 0 ? rSh : lSh;
    handR = [300 + gs * lerp(150, 228, a), lerp(chin + 210, chin + 34, a) - tap * 26];
    p.band(curve(sh, [300 + gs * lerp(172, 198, a), lerp(chin + 140, chin + 92, a)], handR), "#2c3f58", 25, 9, "round");
    p.dot(handR[0], handR[1], 17, "#241726");
    const bs = gs > 0 ? lSh : rSh;
    handL = [300 - gs * 116, torsoBot - 88];
    p.band(curve(bs, [300 - gs * 168, chin + 136], handL), "#2c3f58", 25, 9, "round");
    p.dot(handL[0], handL[1], 16, "#241726");
  } else if (outfit === "rival") {
    // expressive cocky apprentice sleeves: points/yanks enthusiastically on gesture side; other hand swings up on panic/shock
    const a = arm;
    const sh = gs > 0 ? rSh : lSh;
    handR = [300 + gs * lerp(152, 240, a), lerp(chin + 218, chin + 20, a) - tap * 24];
    p.band(curve(sh, [300 + gs * lerp(174, 206, a), lerp(chin + 144, chin + 96, a)], handR), "#344048", 24, 9, "round");
    p.dot(handR[0], handR[1], 17, "#241726");
    const bs = gs > 0 ? lSh : rSh;
    const panicLift = expr === "panic" || expr === "shock" || expr === "cringe" ? 1 : 0;
    handL = [300 - gs * lerp(120, 210, panicLift), lerp(torsoBot - 88, chin + 28, panicLift)];
    p.band(curve(bs, [300 - gs * 172, lerp(chin + 136, chin + 92, panicLift)], handL), "#344048", 24, 9, "round");
    p.dot(handL[0], handL[1], 16, "#241726");
  } else {
    // umbrella hand raised beside the head (left), right hand in the coat pocket
    handL = [lerp(170, 176, arm), chin + 6];
    drawArm([lSh, [lerp(170, 176, arm) - 6, chin + 74], handL]);
    handR = [362, torsoBot - 70];
    drawArm([rSh, [418, chin + 130], handR]);
  }

  if (outfit === "pirate") {
    // frock coat skirts: long flared tails down to the knees, split in the middle, gold edge
    const fl = Math.sin(t * 2.3) * 6;
    const skirtL: P2[] = [[214, torsoBot - 70], [298, torsoBot - 60], [292, torsoBot + 150], [190 + fl, torsoBot + 160], [176 + fl, torsoBot + 60]];
    const skirtR: P2[] = [[302, torsoBot - 60], [386, torsoBot - 70], [424 - fl, torsoBot + 60], [410 - fl, torsoBot + 160], [308, torsoBot + 150]];
    for (const sk of [skirtL, skirtR]) { p.gradFill(sk, "#8e3424", "#4e1a14", light, 0.25); p.poly(sk, null, 11); }
    p.stroke([[194 + fl, torsoBot + 150], [290, torsoBot + 142]], 7, "#d9a93a");
    p.stroke([[310, torsoBot + 142], [406 - fl, torsoBot + 150]], 7, "#d9a93a");
  }

  if (outfit === "roman") {
    // tunic skirt to the knees: white wool, red hem band, soft folds
    const fl = Math.sin(t * 2.3) * 4 + walk * Math.sin(t * 5.6) * 8;
    const sk: P2[] = [[206, torsoBot - 70], [394, torsoBot - 70], [410 - fl, torsoBot + 92], [300, torsoBot + 102], [190 + fl, torsoBot + 92]];
    p.gradFill(sk, "#fbf6ea", "#cfc6b4", light, 0.25);
    p.clip(sk, () => {
      p.stroke([[180, torsoBot + 86], [300, torsoBot + 96], [420, torsoBot + 86]], 14, "#b8322a");
      for (const x of [246, 300, 352]) p.stroke([[x, torsoBot - 30], [x + (x - 300) * 0.25, torsoBot + 90]], 4, "rgba(120,100,80,0.35)");
      p.stroke([[276, torsoBot - 70], [270, torsoBot + 100]], 12, "#b8322a");
      p.stroke([[324, torsoBot - 70], [330, torsoBot + 100]], 12, "#b8322a");
    });
    p.poly(sk, null, 11);
  }

  if (outfit === "keeper") {
    // flared yellow oilskin rain slicker hem down past the thighs
    const fl = Math.sin(t * 2.5) * 6;
    const slicker: P2[] = [[206, torsoBot - 68], [394, torsoBot - 68], [418 - fl, torsoBot + 114], [300, torsoBot + 122], [182 + fl, torsoBot + 114]];
    p.gradFill(slicker, "#f0c230", "#a67812", light, 0.25);
    p.clip(slicker, () => {
      p.stroke([[300, torsoBot - 70], [300, torsoBot + 124]], 8, "#7e580d");
      p.stroke([[184 + fl, torsoBot + 106], [416 - fl, torsoBot + 106]], 10, "#c89618");
    });
    p.poly(slicker, null, 11);
  }

  // ---------------- torso ----------------
  const T: Blob = { a: outfit === "noir" ? 104 : outfit === "pirate" ? 102 : 96, b: outfit === "noir" ? 172 : outfit === "pirate" ? 140 : 132, nTop: 2.1, nBot: outfit === "noir" ? 3.2 : 2.6, egg: outfit === "noir" ? 0.22 : 0.14, asym: 0.04 * gs, rot: 0, noise: 0.006, seed: 9, ...(D?.torsoShape ?? {}) };
  const tp = blobPts(300, torsoBot - T.b, T);
  G.gs = gs; G.handL = handL; G.handR = handR; G.tp = tp;
  if (D) {
    D.torso(p, G); p.rot = null;
  } else if (outfit === "jungle") {
    p.gradFill(tp, "#d2bb83", "#8e7848", light, 0.25);
    p.clip(tp, () => {
      p.stroke([[300, chin + 40], [300, torsoBot + 10]], 7, "#8a7240");
      // chest pockets with flaps
      for (const x of [230, 322]) {
        p.poly([[x, chin + 92], [x + 50, chin + 92], [x + 50, chin + 152], [x, chin + 152]], "#c2a96f", 7);
        p.poly([[x - 2, chin + 86], [x + 52, chin + 86], [x + 52, chin + 108], [x + 25, chin + 118], [x - 2, chin + 108]], "#b39a60", 7);
      }
      // pack straps over the shoulders
      p.band([[232, chin - 10], [246, torsoBot - 30]], "#6a4424", 22, 4);
      p.band([[368, chin - 10], [354, torsoBot - 30]], "#6a4424", 22, 4);
      p.stroke([[190, torsoBot - 16], [410, torsoBot - 16]], 18, "#5a3a20");
      p.poly([[284, torsoBot - 28], [316, torsoBot - 28], [316, torsoBot - 4], [284, torsoBot - 4]], "#c9a24a", 5);
    });
  } else if (outfit === "general") {
    p.gradFill(tp, "#6f7d45", "#3a4421", light, 0.25);
    p.clip(tp, () => {
      // lapels + collar tabs
      p.poly([[262, chin - 4], [300, chin + 70], [338, chin - 4], [352, chin + 30], [300, chin + 96], [248, chin + 30]], "#5c6a36", 7);
      p.poly([[262, chin + 6], [282, chin + 6], [282, chin + 30], [262, chin + 30]], "#c23a3a", 5);
      p.poly([[318, chin + 6], [338, chin + 6], [338, chin + 30], [318, chin + 30]], "#c23a3a", 5);
      // double row of gold buttons
      for (let k = 0; k < 4; k++) for (const x of [276, 324]) p.ell(x, chin + 112 + k * 34, 8, 8, "#f2c84b", 4);
      // ribbon bar (left chest as seen = screen right when facing us)
      const rx = 316, ry = chin + 62;
      const rib = ["#c23a3a", "#2d6fd1", "#f2c84b", "#2f8a4c", "#ffffff", "#c23a3a"];
      rib.forEach((c, i) => p.poly([[rx + (i % 3) * 18, ry + Math.floor(i / 3) * 12], [rx + (i % 3) * 18 + 17, ry + Math.floor(i / 3) * 12], [rx + (i % 3) * 18 + 17, ry + Math.floor(i / 3) * 12 + 11], [rx + (i % 3) * 18, ry + Math.floor(i / 3) * 12 + 11]], c, 3));
      // hanging medals
      for (let k = 0; k < 3; k++) {
        const mx = 236 + k * 24, my = chin + 74;
        p.poly([[mx - 7, my - 14], [mx + 7, my - 14], [mx + 7, my + 8], [mx - 7, my + 8]], ["#c23a3a", "#2d6fd1", "#2f8a4c"][k], 3);
        p.ell(mx, my + 20, 11, 11, "#f2c84b", 4);
        p.dot(mx - 3, my + 16, 3, "#fff6c8");
      }
      // belt
      p.stroke([[190, torsoBot - 40], [410, torsoBot - 40]], 22, "#3a2616");
      p.poly([[286, torsoBot - 54], [314, torsoBot - 54], [314, torsoBot - 26], [286, torsoBot - 26]], "#f2c84b", 5);
      // shoulder sash cord (aiguillette)
      p.stroke(curve([370, chin + 26], [330, chin + 120], [372, chin + 150]), 6, "#f2c84b");
    });
  } else if (outfit === "roman") {
    // white tunic with two red clavi, toga draped over the left shoulder (screen right) with a purple-red border, belt cord
    p.gradFill(tp, "#fcf8ee", "#cdc3b0", light, 0.25);
    p.clip(tp, () => {
      p.stroke([[276, chin - 10], [272, torsoBot + 10]], 12, "#b8322a");
      p.stroke([[324, chin - 10], [328, torsoBot + 10]], 12, "#b8322a");
      const toga: P2[] = [[300, chin - 14], [410, chin + 6], [414, torsoBot + 20], [300, torsoBot + 20], [200, torsoBot - 10], [196, torsoBot - 120]];
      p.gradFill(toga, "#f4ecd8", "#bfb39a", light, 0.3);
      p.stroke([[198, torsoBot - 116], [300, chin - 12]], 16, "#8e1f3a");
      p.stroke([[332, chin - 14], [412, chin + 10]], 14, "#8e1f3a");
      for (let k = 0; k < 4; k++) p.stroke([[236 + k * 34, torsoBot - 70 + k * 6], [340 + k * 16, chin + 40 + k * 20]], 4, "rgba(120,100,80,0.4)");
      p.poly(toga, null, 6);
      p.stroke([[190, torsoBot - 44], [300, torsoBot - 40]], 8, "#a8803c");
    });
  } else if (outfit === "pirate") {
    // frock coat: deep red-brown, cream shirt + waistcoat in the open front, gold buttons, wide leather belt, baldric
    p.gradFill(tp, "#9a3a28", "#521c14", light, 0.25);
    p.clip(tp, () => {
      p.poly([[262, chin - 6], [338, chin - 6], [330, torsoBot - 20], [270, torsoBot - 20]], "#e9dcc0", 7);
      p.poly([[270, chin + 60], [330, chin + 60], [326, torsoBot - 20], [274, torsoBot - 20]], "#c99a3a", 6);
      for (let k = 0; k < 4; k++) p.ell(300, chin + 84 + k * 30, 6, 6, "#7a5418", 3);
      // coat front edges with gold trim
      p.stroke([[262, chin - 6], [252, torsoBot + 10]], 9, "#d9a93a");
      p.stroke([[338, chin - 6], [348, torsoBot + 10]], 9, "#d9a93a");
      for (let k = 0; k < 4; k++) for (const x of [238, 362]) p.ell(x, chin + 70 + k * 38, 8, 8, "#f2c84b", 4);
      // baldric across the chest + belt with a big buckle
      p.band([[226, chin + 10], [372, torsoBot - 40]], "#4a2a16", 24, 4);
      p.stroke([[190, torsoBot - 40], [410, torsoBot - 40]], 26, "#3a2214");
      p.poly([[280, torsoBot - 58], [320, torsoBot - 58], [320, torsoBot - 22], [280, torsoBot - 22]], "#f2c84b", 6);
      p.poly([[290, torsoBot - 48], [310, torsoBot - 48], [310, torsoBot - 32], [290, torsoBot - 32]], "#3a2214", 0);
    });
  } else if (outfit === "keeper") {
    // yellow oilskin slicker coat: storm flap, brass clasps, patch pockets, wet sheen streaks
    p.gradFill(tp, "#f4c838", "#b38114", light, 0.25);
    p.clip(tp, () => {
      p.stroke([[300, chin + 34], [300, torsoBot + 12]], 9, "#8a600e");
      for (let k = 0; k < 4; k++) {
        const cy = chin + 84 + k * 42;
        p.stroke([[282, cy], [318, cy]], 9, "#3a2a16");
        p.ell(280, cy, 7, 7, "#ffe066", 4);
        p.ell(320, cy, 7, 7, "#ffe066", 4);
      }
      for (const x of [216, 336]) {
        p.poly([[x, torsoBot - 82], [x + 48, torsoBot - 82], [x + 50, torsoBot - 24], [x - 2, torsoBot - 24]], "#dfa81e", 7);
        p.stroke([[x - 2, torsoBot - 80], [x + 50, torsoBot - 80]], 10, "#b88412");
      }
      for (let k = 0; k < 4; k++) p.stroke([[226 + k * 46, chin + 56 + (k % 2) * 24], [228 + k * 46, chin + 108 + (k % 2) * 24]], 5, "rgba(255,250,220,0.42)");
    });
  } else if (outfit === "mason") {
    // master stone-builder navy work coat + brown leather craftsman apron + brass pocket chain
    p.gradFill(tp, "#354c6b", "#1c2a3e", light, 0.25);
    p.clip(tp, () => {
      p.poly([[236, chin + 70], [364, chin + 70], [380, torsoBot + 10], [220, torsoBot + 10]], "#8a5a32", 8);
      p.band([[248, chin - 4], [254, chin + 78]], "#6b4220", 16, 4);
      p.band([[352, chin - 4], [346, chin + 78]], "#6b4220", 16, 4);
      p.stroke([[196, torsoBot - 36], [404, torsoBot - 36]], 18, "#4c2c16");
      p.poly([[282, torsoBot - 50], [318, torsoBot - 50], [318, torsoBot - 22], [282, torsoBot - 22]], "#e8be4a", 5);
      p.stroke(curve([316, torsoBot - 34], [346, torsoBot - 10], [374, torsoBot - 34]), 5, "#f2cf58");
    });
  } else if (outfit === "rival") {
    // cocky apprentice charcoal work jacket with tan lapels, brass gear pin, and forest-green stripe trim
    p.gradFill(tp, "#3d4a54", "#20282e", light, 0.25);
    p.clip(tp, () => {
      p.poly([[256, chin - 4], [300, chin + 78], [344, chin - 4], [362, chin + 34], [300, chin + 104], [238, chin + 34]], "#c99d66", 7);
      p.stroke([[300, chin + 92], [300, torsoBot + 12]], 8, "#1b2228");
      for (let k = 0; k < 3; k++) p.ell(300, chin + 122 + k * 38, 7, 7, "#d9b454", 4);
      p.ell(346, chin + 102, 16, 16, "#e8be4a", 5);
      p.ell(346, chin + 102, 6, 6, "#3d4a54", 3);
      p.stroke([[192, torsoBot - 34], [408, torsoBot - 34]], 18, "#261c14");
      p.poly([[284, torsoBot - 46], [316, torsoBot - 46], [316, torsoBot - 22], [284, torsoBot - 22]], "#44b86a", 5);
    });
  } else {
    // trench coat: long, belted, wet sheen
    p.gradFill(tp, "#b79660", "#6b5233", light, 0.25);
    p.clip(tp, () => {
      p.stroke([[300, chin + 30], [306, torsoBot + 20]], 7, "#5d4628");
      for (let k = 0; k < 3; k++) for (const x of [270, 334]) p.ell(x, chin + 90 + k * 46, 7, 7, "#3a2a18", 3);
      p.stroke([[190, torsoBot - 150], [410, torsoBot - 150]], 22, "#7c6037");
      p.poly([[284, torsoBot - 166], [316, torsoBot - 166], [316, torsoBot - 134], [284, torsoBot - 134]], "#3a2a18", 5);
      // coat skirt split + rain sheen streaks
      p.stroke([[300, torsoBot - 120], [300, torsoBot + 20]], 6, "#5d4628");
      for (let k = 0; k < 5; k++) p.stroke([[224 + k * 36, chin + 60 + (k % 2) * 40], [226 + k * 36, chin + 120 + (k % 2) * 40]], 4, "rgba(255,255,255,0.35)");
    });
  }
  p.inkRing(tp, ow, thick);

  // collars / neckwear in front
  if (D) {
    if (D.neck) { D.neck(p, G); p.rot = null; }
  } else if (outfit === "noir") {
    // upturned trench collar + scarf collar
    p.poly([[204, chin - 30], [252, chin + 6], [244, chin + 76], [196, chin + 40]], "#a08151", 10);
    p.poly([[396, chin - 30], [348, chin + 6], [356, chin + 76], [404, chin + 40]], "#a08151", 10);
  }
  if (D) {
    // a character of its own wears what its design drew, not the house scarf
  } else if (outfit === "general") {
    // ascot in the signature stripes + gold shoulder boards with fringe
    const asc: P2[] = [[270, chin - 4], [330, chin - 4], [318, chin + 44], [300, chin + 58], [282, chin + 44]];
    p.poly(asc, AZURE, 8);
    p.clip(asc, () => { p.stroke([[292, chin - 8], [288, chin + 60]], 10, GOLD); p.stroke([[310, chin - 8], [306, chin + 60]], 10, AZ_DARK); });
    p.poly(asc, null, 8);
    for (const sgn of [-1, 1]) {
      const cx = 300 + sgn * 92;
      p.poly([[cx - 40, chin + 6], [cx + 40, chin + 6], [cx + 44 * 1, chin + 30], [cx - 44, chin + 30]].map(([x, y]) => [sgn > 0 ? x : x, y] as P2), "#e9bd3c", 8);
      for (let k = 0; k < 7; k++) p.stroke([[cx - 36 + k * 12, chin + 30], [cx - 36 + k * 12, chin + 48]], 5, "#d4a52a");
    }
  } else {
    const colPoly: P2[] = outfit === "jungle"
      ? [[232, chin - 2], [368, chin - 2], [352, chin + 40], [300, chin + 88], [248, chin + 40]]   // neck bandana
      : [[220, chin - 2], [380, chin - 2], [392, chin + 48], [208, chin + 48]];
    p.poly(colPoly, scMain, 11);
    p.clip(colPoly, () => {
      p.stroke([[258, chin - 8], [262, chin + 90]], 14, scDark);
      p.stroke([[302, chin - 8], [300, chin + 90]], 14, scGold);
      p.stroke([[346, chin - 8], [340, chin + 90]], 14, scDark);
    });
    p.poly(colPoly, null, 11);
    if (outfit === "noir") {
      const flap: P2[] = [[328, chin + 34], [378, chin + 34], [392 + w1 * 0.2, chin + 158], [336 + w1 * 0.2, chin + 158]];
      p.poly(flap, AZURE, 10);
      p.stroke([[334, chin + 84], [384, chin + 84]], 12, GOLD);
      p.stroke([[336, chin + 120], [388, chin + 120]], 12, AZ_DARK);
      p.poly(flap, null, 10);
    }
  }

  // ---------------- props in the hands (in front of the torso) ----------------
  if (pose === "crossedArms") {
    // Smug deadpan crossed arms folded firmly across the chest (classic "I told you so" silhouette!)
    const slCol = outfit === "keeper" ? "#e6b422" : SLEEVE;
    p.band(curve([204, chin + 64], [248, chin + 142], [358, chin + 126]), slCol, 28, 9, "round");
    p.band(curve([396, chin + 64], [352, chin + 146], [242, chin + 132]), slCol, 28, 9, "round");
    p.dot(238, chin + 132, 14, "#241726");
    p.dot(362, chin + 126, 14, "#241726");
  } else if (pose === "handsUp" || pose === "point") {
    // Hands already drawn in pose branch above
  } else if (D) {
    if (D.prop) { D.prop(p, G); p.rot = null; }
  } else if (outfit === "jungle") {
    // machete: dark grip in the fist, long steel blade along the forearm direction
    const [hx, hy] = handR;
    const ang = lerp(rad(100), rad(-62), arm);
    const L = 250, dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx;
    p.band([[hx - dx * 30, hy - dy * 30], [hx + dx * 34, hy + dy * 34]], "#2b1d14", 20, 4, "round");
    const b0: P2 = [hx + dx * 34, hy + dy * 34], b1: P2 = [hx + dx * L, hy + dy * L];
    const blade: P2[] = [[b0[0] + nx * 12, b0[1] + ny * 12], [b1[0] + nx * 26, b1[1] + ny * 26], [b1[0] + dx * 20 + nx * 6, b1[1] + dy * 20 + ny * 6], [b1[0] - nx * 6, b1[1] - ny * 6], [b0[0] - nx * 12, b0[1] - ny * 12]];
    p.gradFill(blade, "#e9eef3", "#8a95a3", light, 0.3);
    p.poly(blade, null, 8);
    p.stroke([[b0[0] + nx * 6 + dx * 20, b0[1] + ny * 6 + dy * 20], [b1[0] + nx * 16 - dx * 10, b1[1] + ny * 16 - dy * 10]], 5, "#ffffff");
    // brass guard and pommel either side of the fist, so the hand visibly closes round a handle
    p.band([[b0[0] + nx * 24, b0[1] + ny * 24], [b0[0] - nx * 24, b0[1] - ny * 24]], "#c8922e", 11, 4, "round");
    p.dot(hx - dx * 32, hy - dy * 32, 10, "#c8922e");
    p.dot(hx, hy, 19, INK);
  } else if (outfit === "general") {
    // wooden pointer with a white tip, from the fist outward-up
    const [hx, hy] = handR;
    const ang = gs > 0 ? lerp(rad(-10), rad(-32), arm) - tap * 0.12 : Math.PI - (lerp(rad(-10), rad(-32), arm) - tap * 0.12);
    const L = 280;
    const e: P2 = [hx + Math.cos(ang) * L, hy + Math.sin(ang) * L];
    p.band([[hx - Math.cos(ang) * 20, hy - Math.sin(ang) * 20], e], "#8b5a2b", 10, 4, "round");
    p.band([[e[0] - Math.cos(ang) * 26, e[1] - Math.sin(ang) * 26], e], "#f4efe2", 10, 4, "round");
    p.dot(hx, hy, 17, INK);
  } else if (outfit === "roman") {
    const [hx, hy] = handR;
    p.ell(hx + gs * 6, hy - 4, 20, 24, "#f3c9a0", 8);
    for (let k = 0; k < 4; k++) p.stroke([[hx + gs * (4 + k * 8), hy - 18], [hx + gs * (10 + k * 10), hy - 40 - (k === 1 || k === 2 ? 6 : 0)]], 9, "#f3c9a0");
    p.stroke([[hx - gs * 14, hy - 6], [hx - gs * 26, hy - 22]], 9, "#f3c9a0");
  } else if (outfit === "pirate") {
    // brass spyglass: hangs along the leg (arm 0), up to the eye pointing at the look side (arm 1)
    const [hx, hy] = handR;
    const ang = gs > 0 ? lerp(rad(95), rad(-8), arm) : Math.PI - lerp(rad(95), rad(-8), arm);
    const dx = Math.cos(ang), dy = Math.sin(ang);
    p.band([[hx - dx * 40, hy - dy * 40], [hx + dx * 70, hy + dy * 70]], "#c8922e", 22, 4, "butt");
    p.band([[hx + dx * 70, hy + dy * 70], [hx + dx * 150, hy + dy * 150]], "#e0b04a", 28, 4, "butt");
    p.band([[hx + dx * 150, hy + dy * 150], [hx + dx * 172, hy + dy * 172]], "#8a5a1a", 32, 4, "butt");
    p.stroke([[hx + dx * 76 - dy * 6, hy + dy * 76 + dx * 6], [hx + dx * 146 - dy * 6, hy + dy * 146 + dx * 6]], 5, "#fff2c0");
    p.dot(hx, hy, 18, INK);
  } else if (outfit === "keeper") {
    // glowing brass oil lantern dangling from handR
    const [hx, hy] = handR;
    const savedRot = p.rot;
    const swing = Math.sin(t * 3.8) * 0.14;
    p.rot = [swing, hx, hy];
    p.stroke(curve([hx - 24, hy + 26], [hx, hy - 14], [hx + 24, hy + 26]), 8, "#3a2814");
    p.poly([[hx - 28, hy + 26], [hx + 28, hy + 26], [hx + 16, hy + 10], [hx - 16, hy + 10]], "#c9922c", 7);
    p.ell(hx, hy + 68, 38, 42, "rgba(255,210,95,0.45)", 0);
    p.poly([[hx - 24, hy + 28], [hx + 24, hy + 28], [hx + 28, hy + 98], [hx - 28, hy + 98]], "#ffe382", 8);
    p.ell(hx, hy + 62, 13, 18, "#fffbe0", 0);
    p.stroke([[hx - 24, hy + 28], [hx - 28, hy + 98]], 6, "#8a5a18");
    p.stroke([[hx + 24, hy + 28], [hx + 28, hy + 98]], 6, "#8a5a18");
    p.poly([[hx - 34, hy + 98], [hx + 34, hy + 98], [hx + 38, hy + 116], [hx - 38, hy + 116]], "#b57c22", 8);
    p.rot = savedRot;
    p.dot(hx, hy, 17, INK);
  } else if (outfit === "mason") {
    // wooden stone-mason mallet held in handR
    const [hx, hy] = handR;
    const ang = gs > 0 ? lerp(rad(25), rad(-48), arm) - tap * 0.35 : Math.PI - (lerp(rad(25), rad(-48), arm) - tap * 0.35);
    const dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx;
    const h0: P2 = [hx - dx * 28, hy - dy * 28], h1: P2 = [hx + dx * 132, hy + dy * 132];
    p.band([h0, h1], "#8c5c32", 18, 5, "round");
    const mHead: P2[] = [
      [h1[0] - dx * 24 + nx * 46, h1[1] - dy * 24 + ny * 46],
      [h1[0] + dx * 32 + nx * 42, h1[1] + dy * 32 + ny * 42],
      [h1[0] + dx * 32 - nx * 42, h1[1] + dy * 32 - ny * 42],
      [h1[0] - dx * 24 - nx * 46, h1[1] - dy * 24 - ny * 46],
    ];
    p.gradFill(mHead, "#c99658", "#7c5228", light, 0.25);
    p.poly(mHead, null, 9);
    p.dot(hx, hy, 18, INK);
  } else if (outfit === "rival") {
    // expressive open pointing/grabbing hand on handR
    const [hx, hy] = handR;
    p.ell(hx + gs * 6, hy - 2, 18, 20, SKIN, 8);
    p.dot(hx, hy, 15, INK);
  } else {
    // umbrella: J-handle in the left fist beside the head, shaft straight up, canopy right over the cap
    const [hx, hy] = handL;
    const tilt = rad(lerp(4, 10, arm));
    const rimY = hc - 156;
    const shaftTop: P2 = [hx + 40, rimY - 96];
    p.rot = [tilt, hx, hy];
    p.stroke(curve([hx + 4, hy + 34], [hx - 4, hy + 74], [hx + 24, hy + 72]), 12, "#2a1a10"); // J hook under the fist
    p.band([[hx + 2, hy + 36], shaftTop], "#1c1c22", 8, 3);
    p.rot = null;
    p.dot(hx, hy, 17, INK);
    // canopy (drawn last so it sits over the head)
    umbrellaCanopy = { cx: hx + 52, cy: rimY, tilt, px: hx, py: hy };
  }

  // ---------------- head (with subtle hat-brim cast shadow for grounded 3D volume!) ----------------
  const H: Blob = { a: 118, b: 111, nTop: 1.75, nBot: 2.3, egg: -0.05, asym: 0.05 * lk, rot: 0, noise: 0.008, seed: 2 };
  const hp = blobPts(300, hc, H);
  p.shadedFill(hp, SKIN, mul(SKIN, [0.94, 0.85, 0.82]), light, H.a);
  if (facing !== "back" && hatPopY < 8 && (!D || D.hatShadow)) {
    p.clip(hp, () => {
      p.ell(300, hc - 86, 128, 34, "rgba(42,26,38,0.16)", 0);
    });
  }
  p.inkRing(hp, ow, thick);

  // ---------------- headwear + goggles (with optional comic hatPopY spring offset!) ----------------
  const hcHat = hc - Math.max(0, hatPopY);
  const goggles = (y: number, scale = 1) => {
    if (facing === "back") return;
    for (const gx of [254, 346]) {
      const x = 300 + (gx - 300) * scale;
      p.ell(x, y, 42 * scale, 34 * scale, "#b8823c", 10);
      p.ell(x, y, 30 * scale, 23 * scale, "#49c6ff", 6);
      p.stroke([[x - 14 * scale, y - 8 * scale], [x + 4 * scale, y - 14 * scale]], 7, "#ffffff");
    }
    p.stroke([[300 - 6 * scale, y], [300 + 6 * scale, y]], 12, INK);
  };
  if (hatPopY > 2) {
    p.stroke([[258, hc - 72], [258, hc - 72 - hatPopY * 0.55]], 5, INK);
    p.stroke([[342, hc - 72], [342, hc - 72 - hatPopY * 0.55]], 5, INK);
  }
  const savedHatShift = hcHat - hc;
  g.save();
  if (savedHatShift !== 0) g.translate(0, savedHatShift);
  G.hp = hp;
  if (D) {
    if (D.hair) { D.hair(p, G); p.rot = null; }
  } else if (outfit === "jungle") {
    // bush hat: wide soft brim, crown with a band, goggles resting on the band
    p.poly(ellPts(300, hc - 74, 176, 34, -0.04), "#c8ad72", 12);
    const crown: P2[] = [];
    for (let i = 0; i <= 20; i++) { const a = Math.PI + (Math.PI * i) / 20; crown.push([300 + 112 * Math.cos(a), hc - 80 + 86 * Math.sin(a)]); }
    p.gradFill(crown, "#d6bc80", "#9a8150", light, 0.3);
    p.poly(crown, null, 12);
    p.stroke([[190, hc - 96], [410, hc - 96]], 22, "#6b4526");
    p.poly(ellPts(300, hc - 74, 176, 34, -0.04), null, 12);
    goggles(hc - 104, 0.86);
  } else if (outfit === "general") {
    // peaked cap: tall crown, gold-rimmed band, black visor, emblem; goggles on the band
    const crown: P2[] = [[194, hc - 82], [168, hc - 150], [214, hc - 184], [386, hc - 184], [432, hc - 150], [406, hc - 82]];
    p.gradFill(crown, "#6f7d45", "#3a4421", light, 0.3);
    p.poly(crown, null, 12);
    p.poly([[192, hc - 112], [408, hc - 112], [406, hc - 80], [194, hc - 80]], "#2b331a", 10);
    p.stroke([[192, hc - 114], [408, hc - 114]], 6, "#f2c84b");
    const vis2: P2[] = [[200, hc - 84], [400, hc - 84], [372, hc - 52], [300, hc - 44], [228, hc - 52]];
    p.poly(vis2, "#121418", 10);
    p.stroke([[236, hc - 62], [296, hc - 52]], 5, "#5a6273");
    // emblem: gold laurel oval + red star-ish centre (shape only)
    p.ell(300, hc - 150, 26, 22, "#f2c84b", 7);
    p.ell(300, hc - 150, 11, 11, "#c23a3a", 4);
    goggles(hc - 96, 0.78);
  } else if (outfit === "roman") {
    // goggles pushed up on the forehead, laurel wreath around the crown: two rows of leaves meeting at the front
    goggles(hc - 62, 0.82);
    for (const sgn of [-1, 1]) {
      for (let k = 0; k < 7; k++) {
        const ang = Math.PI * (0.5 + sgn * (0.12 + k * 0.105));
        const x = 300 + Math.cos(ang) * 116, y = hc - 40 - Math.sin(ang) * 62;
        const rot = (ang - Math.PI / 2) * 1.0 + sgn * 0.9;
        p.ell(x, y, 22, 9, k % 2 ? "#5f8f2e" : "#78a83a", 5, 0, 360, rot * 57.3);
        p.ell(x + Math.cos(ang) * 4, y + 12, 20, 8, k % 2 ? "#78a83a" : "#4d7a24", 5, 0, 360, (rot + sgn * 0.6) * 57.3);
      }
    }
    p.dot(300, hc - 108, 9, "#d9a93a");
  } else if (outfit === "pirate") {
    // tricorn: low crown, three upturned brim wings (left, right, front point), gold braid on the edge, goggles on the front
    const crown: P2[] = [];
    for (let i = 0; i <= 20; i++) { const a = Math.PI + (Math.PI * i) / 20; crown.push([300 + 104 * Math.cos(a), hc - 92 + 70 * Math.sin(a)]); }
    p.gradFill(crown, "#2e2420", "#14100e", light, 0.3);
    p.poly(crown, null, 12);
    const brim: P2[] = [[150, hc - 150], [196, hc - 104], [300, hc - 92], [404, hc - 104], [450, hc - 150], [440, hc - 76], [362, hc - 52], [300, hc - 36], [238, hc - 52], [160, hc - 76]];
    p.gradFill(brim, "#3a2c26", "#18120f", light, 0.25);
    p.poly(brim, null, 12);
    p.stroke([[160, hc - 80], [238, hc - 56], [300, hc - 40], [362, hc - 56], [440, hc - 80]], 9, "#d9a93a");
    p.stroke([[152, hc - 146], [198, hc - 108], [300, hc - 96], [402, hc - 108], [448, hc - 146]], 7, "#d9a93a");
    // a small skull-and-bones shape on the crown is letters-free: just a white cockade disc
    p.ell(388, hc - 116, 15, 15, "#efe6d2", 5);
    goggles(hc - 70, 0.8);
  } else if (outfit === "keeper") {
    // classic yellow sou'wester storm hat: wide sloping rain brim, curved crown, goggles perched on front
    const brim: P2[] = [[116, hc - 44], [176, hc - 90], [300, hc - 98], [424, hc - 90], [484, hc - 44], [452, hc - 26], [362, hc - 48], [300, hc - 54], [238, hc - 48], [148, hc - 26]];
    p.gradFill(brim, "#f2c332", "#a87a14", light, 0.28);
    p.poly(brim, null, 12);
    const crown: P2[] = [];
    for (let i = 0; i <= 20; i++) { const a = Math.PI + (Math.PI * i) / 20; crown.push([300 + 112 * Math.cos(a), hc - 78 + 90 * Math.sin(a)]); }
    p.gradFill(crown, "#f6cc44", "#b88616", light, 0.3);
    p.poly(crown, null, 12);
    p.stroke([[188, hc - 84], [412, hc - 84]], 18, "#263442");
    goggles(hc - 92, 0.84);
  } else if (outfit === "mason") {
    // classic blue-gray striped master craftsman cap with ear flaps + goggles
    const cap: P2[] = [];
    for (let i = 0; i <= 22; i++) { const a = Math.PI + (Math.PI * i) / 22; cap.push([300 + 118 * Math.cos(a), hc - 52 + 100 * Math.sin(a)]); }
    p.gradFill(cap, "#5b7494", "#2c3d54", light, 0.28);
    p.clip(cap, () => {
      for (let k = -4; k <= 4; k++) p.stroke([[300 + k * 28, hc - 160], [300 + k * 28, hc - 40]], 8, "rgba(255,255,255,0.22)");
    });
    p.poly(cap, null, 12);
    p.poly([[184, hc - 60], [416, hc - 60], [398, hc - 34], [202, hc - 34]], "#233042", 10);
    goggles(hc - 86, 0.82);
  } else if (outfit === "rival") {
    // bright emerald-striped engineer/apprentice cap with slanted visor + goggles
    const cap: P2[] = [];
    for (let i = 0; i <= 22; i++) { const a = Math.PI + (Math.PI * i) / 22; cap.push([300 + 114 * Math.cos(a), hc - 54 + 92 * Math.sin(a)]); }
    p.gradFill(cap, "#32a45c", "#186234", light, 0.28);
    p.clip(cap, () => {
      for (let k = -4; k <= 4; k++) p.stroke([[300 + k * 26, hc - 155], [300 + k * 26, hc - 44]], 9, "#e8f2e6");
    });
    p.poly(cap, null, 12);
    p.poly([[184, hc - 58], [430, hc - 68], [418, hc - 36], [198, hc - 34]], "#16261d", 10);
    goggles(hc - 84, 0.8);
  } else {
    // V2 aviator cap + goggles on the forehead
    const capPts: P2[] = [];
    for (let i = 0; i <= 24; i++) { const a = Math.PI + (Math.PI * i) / 24; capPts.push([300 + 124 * Math.cos(a), hc - 14 + 114 * Math.sin(a)]); }
    capPts.push([424, hc - 6], [412, hc + 26], [394, hc + 8], [388, hc - 38], [212, hc - 38], [206, hc + 8], [188, hc + 26], [176, hc - 6]);
    p.gradFill(capPts, "#8c5835", "#54321c", light, 0.2);
    p.inkRing(capPts, ow * 0.92, thick);
    p.stroke([[184, hc - 54], [416, hc - 54]], 20, "#3b2314");
    goggles(hc - 58, 1);
  }
  g.restore();

  // ---------------- 2D Comic FX Accents beside the head ----------------
  if (comicFx === "squiggles") {
    const cx = 300 + (lk >= 0 ? 156 : -156), cy = hc - 26;
    const sgn = lk >= 0 ? 1 : -1;
    p.stroke([[cx, cy - 26], [cx + sgn * 36, cy - 40]], 7, "#ffe04a");
    p.stroke([[cx + sgn * 6, cy], [cx + sgn * 48, cy]], 7, "#ffe04a");
    p.stroke([[cx, cy + 26], [cx + sgn * 36, cy + 40]], 7, "#ffe04a");
  } else if (comicFx === "exclaim") {
    const cx = 300 + (lk >= 0 ? 155 : -155), cy = hc - 55;
    p.stroke([[cx, cy - 42], [cx, cy + 8]], 14, "#ff3b30");
    p.dot(cx, cy + 28, 9, "#ff3b30");
  } else if (comicFx === "spark") {
    const cx = 300 + 150, cy = hc - 55;
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + Math.PI / 4;
      p.stroke([[cx + Math.cos(a) * 8, cy + Math.sin(a) * 8], [cx + Math.cos(a) * 28, cy + Math.sin(a) * 28]], 6, "#fff275");
    }
    p.dot(cx, cy, 8, "#ffffff");
  }

  // ---------------- face (20-Expression System! Skipped when facing === "back") ----------------
  if (facing === "back") {
    if (!D) p.stroke(curve([242, hc + 55], [300, hc + 72], [358, hc + 55]), 7, "rgba(36,23,38,0.28)");
    p.rot = null;
    return;
  }
  const ex = 300 + lk * 24, ey = hc + (outfit === "general" ? 10 : 16), eyeGap = 32;
  const lx = ex - eyeGap, rx = ex + eyeGap;

  // Cheek warmth / emotional blush or exhaustion shadows
  if (expr === "laugh" || expr === "proud" || expr === "smile" || expr === "grin") {
    p.ell(lx - 18, ey + 24, 15, 9, "rgba(236,118,118,0.28)", 0);
    p.ell(rx + 18, ey + 24, 15, 9, "rgba(236,118,118,0.28)", 0);
  } else if (expr === "exhausted") {
    p.stroke(curve([lx - 16, ey + 15], [lx, ey + 22], [lx + 15, ey + 14]), 5, "rgba(92,70,110,0.45)");
    p.stroke(curve([rx - 15, ey + 14], [rx, ey + 22], [rx + 16, ey + 15]), 5, "rgba(92,70,110,0.45)");
  }

  // Eyes (20 expressive configurations, blink overrides when eyes are normally open)
  if (blink > 0.6 && expr !== "laugh" && expr !== "proud" && expr !== "cringe") {
    p.stroke([[lx - 14, ey], [lx + 14, ey]], 9, INK);
    p.stroke([[rx - 14, ey], [rx + 14, ey]], 9, INK);
  } else if (blink > 0.25 && expr !== "laugh" && expr !== "proud" && expr !== "cringe") {
    p.ell(lx, ey + 3, 11, 6, INK, 0);
    p.ell(rx, ey + 3, 11, 6, INK, 0);
  } else if (expr === "laugh" || expr === "proud") {
    // Happy curved ^ ^ arcs
    p.stroke(curve([lx - 17, ey + 6], [lx, ey - 14], [lx + 17, ey + 6]), 10, INK);
    p.stroke(curve([rx - 17, ey + 6], [rx, ey - 14], [rx + 17, ey + 6]), 10, INK);
  } else if (expr === "cringe") {
    // Tightly squeezed > < eyes
    p.stroke([[lx - 16, ey - 12], [lx + 12, ey], [lx - 16, ey + 12]], 9, INK);
    p.stroke([[rx + 16, ey - 12], [rx - 12, ey], [rx + 16, ey + 12]], 9, INK);
  } else if (expr === "wow") {
    p.ell(lx, ey, 19, 22, "#ffffff", 8);
    p.ell(rx, ey, 19, 22, "#ffffff", 8);
    p.dot(lx + lk * 6, ey, 7, INK);
    p.dot(rx + lk * 6, ey, 7, INK);
  } else if (expr === "shock") {
    // Huge wide eyes + tiny pinpoint shocked pupils
    p.ell(lx, ey, 22, 26, "#ffffff", 8);
    p.ell(rx, ey, 22, 26, "#ffffff", 8);
    p.dot(lx + lk * 4, ey, 4.5, INK);
    p.dot(rx + lk * 4, ey, 4.5, INK);
  } else if (expr === "panic") {
    // Asymmetrical jittering wide panic eyes
    p.ell(lx, ey - 2, 23, 25, "#ffffff", 8);
    p.ell(rx, ey + 2, 16, 19, "#ffffff", 8);
    p.dot(lx + 2, ey + 1, 5, INK);
    p.dot(rx - 2, ey - 1, 4.5, INK);
  } else if (expr === "idea") {
    // Bright sparkling wide eyes with star catch-lights
    p.ell(lx, ey, 17, 20, "#ffffff", 8);
    p.ell(rx, ey, 17, 20, "#ffffff", 8);
    p.dot(lx + lk * 4, ey, 9, INK);
    p.dot(rx + lk * 4, ey, 9, INK);
    p.dot(lx + 4, ey - 6, 4.5, "#ffffff");
    p.dot(rx + 4, ey - 6, 4.5, "#ffffff");
    p.dot(lx - 4, ey + 4, 2.5, "#ffe46b");
    p.dot(rx - 4, ey + 4, 2.5, "#ffe46b");
  } else if (expr === "angry" || expr === "evil") {
    // Sharp white sclera with slanted upper lid slicing inward
    p.ell(lx, ey + 2, 15, 13, "#ffffff", 7);
    p.ell(rx, ey + 2, 15, 13, "#ffffff", 7);
    p.dot(lx + lk * 5, ey + 3, 7, INK);
    p.dot(rx + lk * 5, ey + 3, 7, INK);
    p.stroke([[lx - 18, ey - 12], [lx + 18, ey - 2]], 10, INK);
    p.stroke([[rx - 18, ey - 2], [rx + 18, ey - 12]], 10, INK);
  } else if (expr === "deadpan" || expr === "skeptic" || expr === "exhausted") {
    // Flat heavy upper eyelids covering top half
    p.ell(lx, ey + 3, 14, 12, "#ffffff", 7);
    p.ell(rx, ey + 3, 14, 12, "#ffffff", 7);
    const pupOff = expr === "skeptic" ? lk * 6 + 4 : lk * 4;
    p.dot(lx + pupOff, ey + 5, 6.5, INK);
    p.dot(rx + pupOff, ey + 5, 6.5, INK);
    const lidY = expr === "exhausted" ? ey + 2 : ey - 1;
    p.poly([[lx - 17, lidY - 12], [lx + 17, lidY - 12], [lx + 17, lidY], [lx - 17, lidY]], SKIN, 0);
    p.poly([[rx - 17, lidY - 12], [rx + 17, lidY - 12], [rx + 17, lidY], [rx - 17, lidY]], SKIN, 0);
    p.stroke([[lx - 17, lidY], [lx + 17, lidY]], 8, INK);
    p.stroke([[rx - 17, lidY], [rx + 17, lidY]], 8, INK);
  } else if (expr === "whisper") {
    // Shifty side-glancing narrow eyes
    p.ell(lx, ey + 2, 15, 11, "#ffffff", 7);
    p.ell(rx, ey + 2, 15, 11, "#ffffff", 7);
    const sh = lk >= 0 ? 7 : -7;
    p.dot(lx + sh, ey + 2, 6, INK);
    p.dot(rx + sh, ey + 2, 6, INK);
  } else if (expr === "sad") {
    // Glossy watery eyes
    p.dot(lx, ey + 2, 11, INK);
    p.dot(rx, ey + 2, 11, INK);
    p.dot(lx - 3, ey - 2, 4, "#ffffff");
    p.dot(rx - 3, ey - 2, 4, "#ffffff");
    p.dot(lx + 4, ey + 6, 3, "#a8dcff");
    p.dot(rx + 4, ey + 6, 3, "#a8dcff");
  } else if (expr === "confused") {
    // One big eye, one squinted eye
    p.ell(lx, ey, 16, 18, "#ffffff", 7);
    p.dot(lx + lk * 4, ey, 7, INK);
    p.dot(rx, ey + 2, 10, INK);
    p.stroke([[rx - 14, ey - 7], [rx + 14, ey - 5]], 7, INK);
  } else {
    // Standard glossy ink eyes (smile, grin, smug, focus, stern)
    p.dot(lx, ey, 11, INK);
    p.dot(rx, ey, 11, INK);
    p.dot(lx + 4 + lk * 2, ey - 4, 3.5, "#ffffff");
    p.dot(rx + 4 + lk * 2, ey - 4, 3.5, "#ffffff");
    if (expr === "smug" || expr === "focus") {
      p.stroke([[lx - 16, ey - 10], [lx + 16, ey - 6]], 9, INK);
      p.stroke([[rx - 16, ey - 6], [rx + 16, ey - 10]], 9, INK);
    }
  }

  // Optional thick round spectacles (for boss / professor characters)
  if ((o.glasses ?? D?.glasses)) {
    p.ell(lx, ey + 2, 26, 24, "rgba(215,240,255,0.22)", 7);
    p.ell(rx, ey + 2, 26, 24, "rgba(215,240,255,0.22)", 7);
    p.stroke([[lx + 24, ey + 1], [rx - 24, ey + 1]], 7, INK);
  }

  // Brows (anchored consistency: gentle -3px speech lift so brows never jitter across syllables)
  const browLift = speaking ? -3.2 * (vis === "A" || vis === "O" ? 1 : 0.35) : 0;
  const by = (expr === "wow" || expr === "shock" || expr === "panic" || expr === "idea" ? ey - 35 : ey - 24) + browLift;
  if (expr === "angry" || expr === "evil") {
    p.stroke([[lx - 18, by - 8], [lx + 16, by + 11]], 10, INK);
    p.stroke([[rx - 16, by + 11], [rx + 18, by - 8]], 10, INK);
  } else if (expr === "sad" || expr === "exhausted") {
    p.stroke([[lx - 17, by + 9], [lx + 15, by - 7]], 8, INK);
    p.stroke([[rx - 15, by - 7], [rx + 17, by + 9]], 8, INK);
  } else if (expr === "confused" || expr === "skeptic") {
    // One brow arched high, one flat/low
    p.stroke(curve([lx - 16, by - 2], [lx, by - 16], [lx + 15, by - 4]), 8, INK);
    p.stroke([[rx - 15, by + 4], [rx + 16, by + 2]], 8, INK);
  } else if (expr === "deadpan") {
    p.stroke([[lx - 16, by + 4], [lx + 16, by + 4]], 8, INK);
    p.stroke([[rx - 16, by + 4], [rx + 16, by + 4]], 8, INK);
  } else if (expr === "cringe") {
    p.stroke([[lx - 16, by + 8], [lx + 12, by + 1]], 9, INK);
    p.stroke([[rx - 12, by + 1], [rx + 16, by + 8]], 9, INK);
  } else if (expr === "shock" || expr === "panic" || expr === "idea" || expr === "proud") {
    p.stroke(curve([lx - 16, by + 4], [lx, by - 10], [lx + 15, by + 2]), 8, INK);
    p.stroke(curve([rx - 15, by + 2], [rx, by - 10], [rx + 16, by + 4]), 8, INK);
  } else {
    const st = expr === "stern" || expr === "focus";
    p.stroke([[lx - 15, by + (st ? -2 : 4)], [lx + 14, by + (st ? 7 : -3)]], 8, INK);
    p.stroke([[rx - 14, by + (st ? 7 : -3)], [rx + 15, by + (st ? -2 : 4)]], 8, INK);
  }

  // Expressive accents (sweat drops on shock/panic, anger vein on angry, spark gleam on idea)
  if (expr === "shock" || expr === "panic") {
    const sx = rx + 42, sy = ey - 18;
    p.poly([[sx, sy - 18], [sx + 11, sy + 4], [sx, sy + 14], [sx - 11, sy + 4]], "#7cd6ff", 5);
    if (expr === "panic") {
      p.poly([[lx - 44, ey - 8], [lx - 36, ey + 10], [lx - 44, ey + 17], [lx - 52, ey + 10]], "#7cd6ff", 4);
    }
  } else if (expr === "angry") {
    const ax = rx + 40, ay = ey - 26;
    p.stroke([[ax - 10, ay - 6], [ax - 2, ay - 2], [ax - 10, ay + 6]], 5, "#d83838");
    p.stroke([[ax + 10, ay - 6], [ax + 2, ay - 2], [ax + 10, ay + 6]], 5, "#d83838");
  } else if (expr === "idea") {
    const ix = rx + 48, iy = ey - 38;
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2;
      p.stroke([[ix + Math.cos(a) * 6, iy + Math.sin(a) * 6], [ix + Math.cos(a) * 18, iy + Math.sin(a) * 18]], 5, "#ffe04a");
    }
    p.dot(ix, iy, 6, "#fff8c4");
  }

  // Mustache (general default brown, mason default white handlebar, or custom `o.mustache`)
  const musCol = o.mustache ?? D?.mustache ?? (outfit === "general" ? "#4a3020" : outfit === "mason" ? "#f2efe8" : null);
  if (musCol) {
    p.poly([[ex - 48, hc + 46], [ex - 6, hc + 34], [ex - 2, hc + 50], [ex - 38, hc + 60]], musCol, 6);
    p.poly([[ex + 48, hc + 46], [ex + 6, hc + 34], [ex + 2, hc + 50], [ex + 38, hc + 60]], musCol, 6);
  }

  if (D?.beard) { D.beard(p, G); p.rot = null; }
  const my = hc + (musCol ? 68 : 58);
  if (speaking) {
    // v4.0 Emotion-Consistent Talking Mouths: preserves happy/angry/shocked/sad jaw attitude during lip-sync!
    const isHappy = expr === "grin" || expr === "laugh" || expr === "proud" || expr === "smile" || expr === "idea";
    const isTense = expr === "angry" || expr === "stern" || expr === "evil" || expr === "cringe";
    const isWide = expr === "shock" || expr === "panic" || expr === "wow";
    const isDown = expr === "sad" || expr === "exhausted";
    const cornerY = isHappy ? -5 : isTense || isDown ? 5 : 0;
    const jawScale = isWide ? 1.25 : isTense ? 0.84 : 1.0;

    if (vis === "A") {
      const d = Math.round(25 * jawScale);
      const mp: P2[] = [[ex - 30, my - 6 + cornerY], [ex + 30, my - 6 + cornerY], [ex + 22, my + d], [ex - 22, my + d]];
      p.poly(mp, "#5a1e28", 8); p.ell(ex, my + d - 8, 13, 7, "#e86e78", 0); p.stroke([[ex - 23, my + cornerY * 0.5], [ex + 23, my + cornerY * 0.5]], 8, "#ffffff"); p.poly(mp, null, 8);
    } else if (vis === "O") {
      p.ell(ex, my + 6, Math.round(17 * jawScale), Math.round(20 * jawScale), "#5a1e28", 9); p.ell(ex, my + 14, 10, 6, "#e86e78", 0);
    } else if (vis === "E") {
      const mp: P2[] = [[ex - 30, my - 4 + cornerY], [ex + 30, my - 4 + cornerY], [ex + 23, my + 14], [ex - 23, my + 14]];
      p.poly(mp, "#5a1e28", 8); p.stroke([[ex - 22, my + 2 + cornerY * 0.4], [ex + 22, my + 2 + cornerY * 0.4]], 8, "#ffffff"); p.poly(mp, null, 8);
    } else if (vis === "S") {
      p.poly([[ex - 28, my - 5 + cornerY], [ex + 28, my - 5 + cornerY], [ex + 24, my + 12], [ex - 24, my + 12]], "#ffffff", 8);
    } else {
      p.stroke(curve([ex - 24, my + 4 + cornerY], [ex, my + 9 - cornerY * 0.5], [ex + 24, my + 4 + cornerY]), 10, INK);
    }
  } else if (expr === "grin" || expr === "laugh" || expr === "proud") {
    const w = expr === "laugh" ? 38 : 32;
    const d = expr === "laugh" ? 30 : 22;
    const mp: P2[] = [[ex - w, my - 5], [ex + w, my - 5], [ex + w * 0.72, my + d], [ex - w * 0.72, my + d]];
    p.poly(mp, "#5a1e28", 8);
    if (expr === "laugh") p.ell(ex, my + d - 7, 15, 8, "#e86e78", 0);
    p.stroke([[ex - w + 8, my + 2], [ex + w - 8, my + 2]], 8, "#ffffff");
    p.poly(mp, null, 8);
  } else if (expr === "smug" || expr === "focus") {
    p.stroke(curve([ex - 24, my + 4], [ex + 4, my + 12], [ex + 28, my - 8]), 9, INK);
  } else if (expr === "evil") {
    const mp: P2[] = [[ex - 30, my + 4], [ex + 32, my - 10], [ex + 24, my + 14], [ex - 22, my + 18]];
    p.poly(mp, "#ffffff", 7);
    p.stroke([[ex - 10, my + 1], [ex - 8, my + 15]], 4, INK);
    p.stroke([[ex + 8, my - 3], [ex + 10, my + 12]], 4, INK);
  } else if (expr === "wow" || expr === "shock") {
    p.ell(ex, my + 9, expr === "shock" ? 20 : 16, expr === "shock" ? 26 : 20, "#5a1e28", 9);
  } else if (expr === "panic") {
    const mp: P2[] = [[ex - 26, my - 2], [ex + 26, my - 2], [ex + 30, my + 24], [ex - 30, my + 24]];
    p.poly(mp, "#5a1e28", 8);
    p.stroke([[ex - 22, my + 5], [ex + 22, my + 5]], 7, "#ffffff");
    p.stroke([[ex - 22, my + 18], [ex + 22, my + 18]], 6, "#ffffff");
    p.poly(mp, null, 8);
  } else if (expr === "angry") {
    p.poly([[ex - 28, my + 2], [ex + 28, my + 2], [ex + 24, my + 18], [ex - 24, my + 18]], "#ffffff", 8);
    p.stroke([[ex - 24, my + 10], [ex + 24, my + 10]], 4, INK);
  } else if (expr === "cringe") {
    p.stroke([[ex - 28, my + 8], [ex - 14, my + 1], [ex, my + 10], [ex + 14, my + 1], [ex + 28, my + 8]], 8, INK);
  } else if (expr === "sad" || expr === "exhausted") {
    p.stroke(curve([ex - 22, my + 14], [ex, my + 1], [ex + 22, my + 14]), 9, INK);
  } else if (expr === "confused") {
    p.stroke(curve([ex - 20, my + 8], [ex - 4, my - 2], [ex + 20, my + 11]), 9, INK);
  } else if (expr === "whisper") {
    p.ell(ex + lk * 6, my + 6, 10, 12, "#5a1e28", 8);
  } else if (expr === "idea") {
    p.stroke(curve([ex - 22, my + 1], [ex, my + 18], [ex + 26, my - 4]), 9, INK);
  } else if (expr === "stern" || expr === "skeptic" || expr === "deadpan") {
    p.stroke([[ex - 22, my + 6], [ex + 22, my + (expr === "skeptic" ? 2 : 5)]], 9, INK);
  } else {
    p.stroke(curve([ex - 24, my + 2], [ex, my + 14], [ex + 24, my + 2]), 9, INK);
  }

  p.rot = null;
  if (D?.face) { D.face(p, G); p.rot = null; }

  // umbrella canopy over everything (noir)
  if (outfit === "noir" && umbrellaCanopy) {
    const { cx, cy, tilt, px, py } = umbrellaCanopy;
    p.rot = [tilt, px, py];
    const R = 226, top = cy - 30;
    const can: P2[] = [];
    for (let i = 0; i <= 32; i++) { const a = Math.PI + (Math.PI * i) / 32; can.push([cx + R * Math.cos(a), top + 30 + 118 * Math.sin(a) * 0.9]); }
    // scalloped lower edge between the rib tips
    const ribs = 8;
    for (let k = ribs; k >= 0; k--) {
      const x0 = cx - R + (2 * R * k) / ribs;
      can.push([x0, top + 30]);
      if (k > 0) can.push([x0 - R / ribs, top + 48]);
    }
    p.gradFill(can, "#2a3142", "#0b0e16", -Math.PI / 2, 0.15);
    for (let k = 1; k < ribs; k++) {
      const x0 = cx - R + (2 * R * k) / ribs;
      p.stroke(curve([cx, top - 78], [lerp(cx, x0, 0.6), top - 50], [x0, top + 30]), 4, "#3d4760");
    }
    // neon catch-lights on the wet canopy: cyan left edge, magenta right edge
    p.stroke(curve([cx - R + 14, top + 26], [cx - R * 0.62, top - 54], [cx - 40, top - 82]), 8, "rgba(70,220,255,0.85)");
    p.stroke(curve([cx + 50, top - 80], [cx + R * 0.6, top - 52], [cx + R - 16, top + 22]), 8, "rgba(255,70,190,0.8)");
    p.poly(can, null, 12);
    p.dot(cx, top - 84, 9, "#c9ccd6");
    p.rot = null;
    umbrellaCanopy = null;
  }
}

let umbrellaCanopy: { cx: number; cy: number; tilt: number; px: number; py: number } | null = null;

function ellPts(cx: number, cy: number, rx: number, ry: number, rot = 0, n = 48): P2[] {
  const pts: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2, x = rx * Math.cos(a), y = ry * Math.sin(a);
    pts.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]);
  }
  return pts;
}

/** deterministic "speech" mouth shapes for a talking card (no audio): syllables ~5/s with short pauses */
export function speechViseme(t: number, seed = 1): Viseme {
  const word = Math.floor(t * 1.6 + seed);
  const inPause = ((word * 7919 + seed * 31) % 5) === 0 && (t * 1.6 + seed) % 1 > 0.55;
  if (inPause) return "_";
  const syl = Math.floor(t * 5.2 + seed * 0.37);
  const order: Viseme[] = ["A", "E", "M", "O", "A", "S", "E", "A", "O", "M", "E", "A"];
  return order[(syl * 5 + seed) % order.length];
}
