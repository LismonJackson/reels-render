// Characters drawn for one story each. A character is a HeroDesign: layers drawn with the Pen on the 600 x 1000 design canvas
// (centre x 300, soles at y 970; the head is a bean about 118 wide and 111 high around (300, g.hc); the torso runs from g.chin
// to g.torsoBot). The shared rig supplies the face, the 20 expressions, the mouth shapes, the arms and the poses.
//
// Use in a reel:   const tesla = R.actor("tesla", { design: CAST.tesla(), scale: 1.1 });   ...   cast: () => [{ who: tesla, sx: .., sd: .. }]
// Look at them:    node tools/reel_render.mjs --cast tesla,assistant,...      (a sheet of every character in six poses)
import { Pen, INK } from "../kit/toon";
import type { Geo, HeroDesign } from "../kit/heroWorlds";

type P2 = [number, number];
const rad = (d: number) => (d * Math.PI) / 180;
/** points along an ellipse arc, angles in degrees (0 = right, 90 = down, 270 = up) */
const arc = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n = 18): P2[] =>
  Array.from({ length: n + 1 }, (_, i) => { const a = rad(a0 + ((a1 - a0) * i) / n); return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)] as P2; });
const mix = (a: string, b: string, k: number) => { const h = (s: string, i: number) => parseInt(s.slice(1 + 2 * i, 3 + 2 * i), 16); return "#" + [0, 1, 2].map((i) => Math.round(h(a, i) + (h(b, i) - h(a, i)) * k).toString(16).padStart(2, "0")).join(""); };
const dark = (c: string, k = 0.35) => mix(c, "#0e0a12", k);

// ------------------------------------------------------------------ hair
/** neat hair with a parting: `part` -1..1 moves the parting (0 = centre), `low` how far it comes down the forehead */
const hairParted = (col: string, part = 0, low = 10) => (p: Pen, g: Geo) => {
  const { hc } = g, px = 300 + part * 60 + g.lk * 12;
  if (g.facing === "back") {
    p.ell(300, hc - 2, 125, 124, col, 11);   // from behind the hair covers the whole ball of the head: any skin left at the bottom reads as a grin
    p.stroke([[300 - part * 60, hc - 118], [300 - part * 60 + 4, hc - 40]], 4, mix(col, "#ffffff", 0.3)); p.stroke(arc(300, hc - 6, 98, 96, 198, 248, 8), 5, mix(col, "#ffffff", 0.2));   // sheen high on one side (an arc across the middle reads as a smile)
    return;
  }
  // two curtains of hair that fall from the parting to the temples; the forehead shows between them
  p.poly([...arc(300, hc - 4, 123, 120, 176, 364, 22), [406, hc + low], [384, hc - 30], [px + 46, hc - 66], [px + 6, hc - 92], [px - 6, hc - 92], [px - 46, hc - 66], [216, hc - 30], [194, hc + low]], col, 11);
  p.stroke([[px, hc - 90], [px + 2, hc - 118]], 4, mix(col, "#ffffff", 0.35));   // the parting
  p.stroke(arc(px + 62, hc - 74, 44, 30, 200, 290, 8), 4, mix(col, "#ffffff", 0.22)); p.stroke(arc(px - 62, hc - 74, 44, 30, 250, 340, 8), 4, mix(col, "#ffffff", 0.22));
};
/** short working haircut: cap of hair, slightly ragged fringe */
const hairShort = (col: string) => (p: Pen, g: Geo) => {
  const { hc } = g;
  if (g.facing === "back") { p.ell(300, hc - 2, 125, 124, col, 11); p.stroke(arc(300, hc - 6, 98, 96, 198, 248, 8), 5, mix(col, "#ffffff", 0.2)); return; }
  p.poly([...arc(300, hc - 4, 123, 120, 176, 364, 22), [408, hc - 8], [372, hc - 40], [338, hc - 30], [300, hc - 46], [262, hc - 30], [228, hc - 40], [192, hc - 8]], col, 11);
};
/** hair gathered up in a bun on top (1890s) */
const hairBun = (col: string) => (p: Pen, g: Geo) => {
  const { hc } = g;
  p.ell(300, hc - 136, 46, 38, col, 11);
  if (g.facing === "back") { p.ell(300, hc - 2, 125, 124, col, 11); p.stroke(arc(300, hc - 6, 98, 96, 198, 248, 8), 5, mix(col, "#ffffff", 0.2)); return; }
  p.poly([...arc(300, hc - 4, 124, 121, 170, 370, 22), [416, hc + 26], [396, hc - 14], [352, hc - 52], [300, hc - 62], [248, hc - 52], [204, hc - 14], [184, hc + 26]], col, 11);
};

// ------------------------------------------------------------------ hats (drawn after the hair)
const bowler = (col: string, band = "#2a2024") => (p: Pen, g: Geo) => {
  const { hc } = g;
  p.poly([...arc(300, hc - 66, 108, 96, 180, 360, 20)], col, 11);
  p.clip(arc(300, hc - 66, 108, 96, 180, 360, 20), () => p.stroke([[190, hc - 78], [410, hc - 78]], 22, band));
  p.poly([...arc(300, hc - 64, 156, 20, 0, 360, 28)], col, 11);
  p.stroke(arc(300, hc - 64, 150, 14, 200, 340, 12), 5, dark(col, -0.3));
};
/** flat cap with a short peak towards where the face looks */
const flatCap = (col: string) => (p: Pen, g: Geo) => {
  const { hc } = g, s = g.lk >= 0 ? 1 : -1;
  p.poly([...arc(300, hc - 56, 122, 62, 180, 360, 18)], col, 11);
  p.poly([[300 + s * 40, hc - 62], [300 + s * 168, hc - 52], [300 + s * 160, hc - 34], [300 + s * 30, hc - 40]], dark(col, 0.25), 10);
  p.dot(300, hc - 118, 9, dark(col, 0.3));
};
/** peaked cap of a works engineer: soft crown, shiny peak, badge */
const peakedCap = (col: string, badge = "#d9b23c") => (p: Pen, g: Geo) => {
  const { hc } = g, s = g.lk >= 0 ? 1 : -1;
  p.poly([[176, hc - 60], [196, hc - 132], [300, hc - 152], [404, hc - 132], [424, hc - 60]], col, 11);
  p.stroke([[184, hc - 66], [416, hc - 66]], 20, dark(col, 0.3));
  if (g.facing === "back") return;
  p.poly([[300 - s * 70, hc - 56], [300 + s * 150, hc - 48], [300 + s * 132, hc - 28], [300 - s * 60, hc - 40]], "#17151c", 10);
  p.ell(300 + s * 10, hc - 98, 17, 17, badge, 6);
};
/** small 1890s hat perched on the bun: brim, ribbon, a flower */
const ladyHat = (col: string, ribbon: string) => (p: Pen, g: Geo) => {
  const { hc } = g;
  p.poly([...arc(300, hc - 92, 150, 22, 0, 360, 28)], col, 11);
  p.poly([[238, hc - 96], [246, hc - 150], [354, hc - 150], [362, hc - 96]], col, 11);
  p.stroke([[242, hc - 108], [358, hc - 108]], 14, ribbon);
  p.ell(352, hc - 116, 20, 18, "#f2d6de", 7); p.dot(352, hc - 116, 7, "#d9a441");
};

// ------------------------------------------------------------------ garments (fill g.tp, details clipped to it)
/** buttoned jacket over a waistcoat and shirt, with a stand-up collar and a cravat or tie */
const suit = (o: { jacket: string; vest?: string; shirt?: string; tie?: string; chain?: boolean }) => (p: Pen, g: Geo) => {
  const { chin, torsoBot, tp, light } = g, shirt = o.shirt ?? "#f1ece0";
  p.gradFill(tp, o.jacket, dark(o.jacket), light, 0.25);
  if (g.facing === "back") { p.clip(tp, () => p.stroke([[300, chin + 30], [300, torsoBot + 10]], 5, dark(o.jacket, 0.3))); return; }
  p.clip(tp, () => {
    p.poly([[262, chin - 8], [338, chin - 8], [322, chin + 96], [300, chin + 118], [278, chin + 96]], shirt, 0);
    if (o.vest) { p.poly([[262, chin + 40], [338, chin + 40], [344, torsoBot + 12], [256, torsoBot + 12]], o.vest, 7); for (let i = 0; i < 4; i++) p.dot(300, chin + 74 + i * 36, 6, dark(o.vest, 0.5)); }
    p.poly([[262, chin - 12], [244, chin + 20], [286, chin + 132], [300, chin + 118], [272, chin + 40]], dark(o.jacket, 0.18), 8);   // lapels
    p.poly([[338, chin - 12], [356, chin + 20], [314, chin + 132], [300, chin + 118], [328, chin + 40]], dark(o.jacket, 0.18), 8);
    if (!o.vest) for (let i = 0; i < 3; i++) p.dot(300, chin + 150 + i * 34, 7, dark(o.jacket, 0.55));
    if (o.chain) p.stroke(arc(322, torsoBot - 96, 30, 20, 0, 180, 10), 5, "#e8c45a");
  });
  if (o.tie) { p.poly([[286, chin + 6], [314, chin + 6], [310, chin + 30], [300, chin + 38], [290, chin + 30]], o.tie, 6); p.poly([[292, chin + 34], [308, chin + 34], [314, chin + 92], [300, chin + 106], [286, chin + 92]], o.tie, 6); }
};
/** high white collar that stands up to the chin (1890s) */
const wingCollar = (col = "#f6f2e8") => (p: Pen, g: Geo) => {
  const { chin } = g;
  if (g.facing === "back") return;   // the jacket hides the collar from behind (a white arc under a round head reads as a grin)
  p.poly([[256, chin - 26], [300, chin + 4], [286, chin + 22], [250, chin + 4]], col, 7);
  p.poly([[344, chin - 26], [300, chin + 4], [314, chin + 22], [350, chin + 4]], col, 7);
};
/** shirtsleeves and a waistcoat: the working look of a lab assistant */
const shirtAndVest = (o: { shirt: string; vest: string; tie?: string }) => (p: Pen, g: Geo) => {
  const { chin, torsoBot, tp, light } = g;
  p.gradFill(tp, o.shirt, dark(o.shirt, 0.22), light, 0.3);
  if (g.facing === "back") { p.clip(tp, () => p.poly([[236, chin + 8], [364, chin + 8], [372, torsoBot + 12], [228, torsoBot + 12]], o.vest, 8)); return; }
  p.clip(tp, () => {
    p.poly([[236, chin + 8], [278, chin + 2], [300, chin + 86], [322, chin + 2], [364, chin + 8], [372, torsoBot + 12], [228, torsoBot + 12]], o.vest, 8);
    for (let i = 0; i < 4; i++) p.dot(300, chin + 110 + i * 32, 6, "#e8c45a");
    p.poly([[250, torsoBot - 74], [286, torsoBot - 74], [284, torsoBot - 54], [252, torsoBot - 54]], dark(o.vest, 0.3), 5);   // watch pocket
  });
  if (o.tie) p.poly([[288, chin + 4], [312, chin + 4], [308, chin + 70], [300, chin + 82], [292, chin + 70]], o.tie, 6);
};
/** bib overalls over a shirt */
const overalls = (o: { shirt: string; bib: string }) => (p: Pen, g: Geo) => {
  const { chin, torsoBot, tp, light } = g;
  p.gradFill(tp, o.shirt, dark(o.shirt, 0.25), light, 0.3);
  p.clip(tp, () => {
    p.poly([[236, chin + 92], [364, chin + 92], [400, torsoBot + 14], [200, torsoBot + 14]], o.bib, 8);
    p.band([[244, chin - 6], [252, chin + 100]], o.bib, 22, 5); p.band([[356, chin - 6], [348, chin + 100]], o.bib, 22, 5);
    p.dot(252, chin + 100, 9, "#d9b23c"); p.dot(348, chin + 100, 9, "#d9b23c");
    if (g.facing === "back") return;
    p.poly([[272, chin + 122], [328, chin + 122], [326, chin + 168], [274, chin + 168]], dark(o.bib, 0.22), 6);   // chest pocket
    p.stroke([[286, chin + 122], [286, chin + 100]], 7, "#c9c2b2");                                              // a pencil in it
  });
};
/** collarless shirt with braces */
const shirtAndBraces = (o: { shirt: string; braces: string }) => (p: Pen, g: Geo) => {
  const { chin, torsoBot, tp, light } = g;
  p.gradFill(tp, o.shirt, dark(o.shirt, 0.22), light, 0.3);
  p.clip(tp, () => {
    p.band([[250, chin - 8], [262, torsoBot + 10]], o.braces, 18, 5); p.band([[350, chin - 8], [338, torsoBot + 10]], o.braces, 18, 5);
    if (g.facing !== "back") { p.stroke([[300, chin + 6], [300, chin + 110]], 5, dark(o.shirt, 0.35)); for (let i = 0; i < 3; i++) p.dot(300, chin + 30 + i * 34, 5, dark(o.shirt, 0.5)); }
    p.stroke([[204, torsoBot - 22], [396, torsoBot - 22]], 26, "#4a3a2c");
  });
};
/** 1890s bodice: fitted, high neck, a row of buttons, a brooch */
const bodice = (col: string, trim: string) => (p: Pen, g: Geo) => {
  const { chin, torsoBot, tp, light } = g;
  p.gradFill(tp, col, dark(col, 0.3), light, 0.25);
  if (g.facing === "back") { p.clip(tp, () => p.stroke([[204, torsoBot - 40], [396, torsoBot - 40]], 20, dark(col, 0.45))); return; }
  p.clip(tp, () => {
    p.poly([[276, chin - 6], [324, chin - 6], [316, chin + 150], [300, chin + 166], [284, chin + 150]], trim, 6);
    for (let i = 0; i < 4; i++) p.dot(300, chin + 40 + i * 30, 5, dark(col, 0.4));
    p.stroke([[204, torsoBot - 40], [396, torsoBot - 40]], 20, dark(col, 0.45));
  });
  p.ell(300, chin + 12, 13, 11, "#e8c45a", 5);
};
/** long bell skirt to the ankles (goes in `under`) */
const skirt = (col: string) => (p: Pen, g: Geo) => {
  const { torsoBot, sole } = g, sway = Math.sin(g.t * 2.6) * 6 + (g.walk ? Math.sin(g.t * 5.6) * 14 * g.walk : 0);
  const pts: P2[] = [[214, torsoBot - 70], [386, torsoBot - 70], [452 + sway, sole - 46], [420 + sway, sole - 30], [300 + sway * 0.6, sole - 24], [180 + sway, sole - 30], [148 + sway, sole - 46]];
  p.gradFill(pts, col, dark(col, 0.3), g.light, 0.3); p.poly(pts, null, 11);
  p.clip(pts, () => { for (const x of [232, 300, 368]) p.stroke([[x, torsoBot - 40], [x + (x - 300) * 0.45 + sway, sole - 30]], 5, dark(col, 0.4)); p.stroke([[150 + sway, sole - 62], [450 + sway, sole - 62]], 9, dark(col, 0.5)); });
};
/** puffed upper sleeves of the 1890s (goes in `under`, shows beside the torso) */
const puffSleeves = (col: string) => (p: Pen, g: Geo) => { for (const x of [206, 394]) p.ell(x, g.chin + 62, 46, 54, col, 11); };

// ------------------------------------------------------------------ things in the hand (g.handR = the gesture hand)
const lantern = (p: Pen, g: Geo) => {
  const [hx, hy] = g.handR, y = hy + 22;
  p.stroke(arc(hx, y + 10, 22, 22, 180, 360, 10), 6, "#3a3a40");
  p.poly([[hx - 26, y + 14], [hx + 26, y + 14], [hx + 20, y + 26], [hx - 20, y + 26]], "#3a3a40", 7);
  p.poly([[hx - 20, y + 26], [hx + 20, y + 26], [hx + 24, y + 88], [hx - 24, y + 88]], "#ffe9a8", 8);
  p.ell(hx, y + 62, 9, 16, "#ff9d2e", 0); p.ell(hx, y + 66, 5, 9, "#fff6c8", 0);
  p.poly([[hx - 28, y + 88], [hx + 28, y + 88], [hx + 24, y + 104], [hx - 24, y + 104]], "#3a3a40", 7);
  p.dot(hx, hy, 17, INK);
};
const wrench = (p: Pen, g: Geo) => {
  const [hx, hy] = g.handR, s = g.gs;
  p.rot = [rad(-35 * s), hx, hy];
  p.band([[hx, hy + 30], [hx, hy - 96]], "#9aa3ad", 16, 6, "round");
  p.poly([[hx - 30, hy - 96], [hx - 30, hy - 142], [hx - 10, hy - 132], [hx - 10, hy - 112], [hx + 10, hy - 112], [hx + 10, hy - 132], [hx + 30, hy - 142], [hx + 30, hy - 96]], "#9aa3ad", 8);
  p.rot = null; p.dot(hx, hy, 17, INK);
};
const notebook = (p: Pen, g: Geo) => {
  const [hx, hy] = g.handR, s = g.gs;
  p.rot = [rad(-12 * s), hx, hy];
  p.poly([[hx - 34, hy - 62], [hx + 34, hy - 62], [hx + 34, hy + 22], [hx - 34, hy + 22]], "#5a2f2a", 8);
  p.poly([[hx - 26, hy - 54], [hx + 28, hy - 54], [hx + 28, hy + 14], [hx - 26, hy + 14]], "#f3ead2", 4);
  for (let i = 0; i < 4; i++) p.stroke([[hx - 16, hy - 40 + i * 14], [hx + 18, hy - 40 + i * 14]], 3, "#8a8272");
  p.rot = null; p.dot(hx, hy + 16, 16, INK);
};
const pitchfork = (p: Pen, g: Geo) => {
  const [hx, hy] = g.handR;
  p.band([[hx + 4, hy + 190], [hx - 4, hy - 170]], "#a9793f", 11, 5, "round");
  for (const dx of [-26, 0, 26]) p.band([[hx - 4 + dx, hy - 176], [hx - 4 + dx, hy - 246]], "#8d96a0", 7, 4, "round");
  p.band([[hx - 32, hy - 176], [hx + 24, hy - 176]], "#8d96a0", 9, 4, "round");
  p.dot(hx, hy, 17, INK);
};
const PROPS = { lantern, wrench, notebook, pitchfork } as const;
export type PropName = keyof typeof PROPS;
const seq = (...fs: (((p: Pen, g: Geo) => void) | undefined)[]) => (p: Pen, g: Geo) => { for (const f of fs) if (f) { f(p, g); p.rot = null; } };

// ------------------------------------------------------------------ the cast
export const CAST = {
  /** Nikola Tesla, 1899: tall and thin, dark hair parted in the middle, small moustache, dark three-piece suit, high white collar */
  tesla: (prop?: PropName): HeroDesign => ({
    id: "tesla" + (prop ?? ""), skin: "#f6dcc0", legs: "#1d1f2a", legW: 17, boots: "#15131a", sleeve: "#23242f",
    torsoShape: { a: 86, b: 134 },
    torso: suit({ jacket: "#2a2c3a", vest: "#3a3c4c", tie: "#7a2630", chain: true }),
    neck: wingCollar(), hair: hairParted("#1c1418", 0, 12), mustache: "#1c1418", prop: prop ? PROPS[prop] : undefined,
  }),
  /** his assistant: shirtsleeves, waistcoat, heavy rubber gloves, short sandy hair */
  assistant: (prop?: PropName): HeroDesign => ({
    id: "assistant" + (prop ?? ""), legs: "#4a4034", boots: "#2a1f1c", sleeve: "#ece6d6", hand: "#3a3b40",
    torso: shirtAndVest({ shirt: "#ece6d6", vest: "#6b4a30", tie: "#2f3a52" }), hair: hairShort("#b08a4e"), glasses: true, prop: prop ? PROPS[prop] : undefined,
  }),
  /** a townsman of 1899: bowler hat, tweed suit, watch chain */
  townsman: (): HeroDesign => ({
    id: "townsman", legs: "#5a4a3a", boots: "#2a1f1c", sleeve: "#7a6448", hatShadow: true, torsoShape: { a: 102 },
    torso: suit({ jacket: "#7a6448", vest: "#a23f3a", tie: "#2c3a2c", chain: true }), neck: wingCollar("#efe9da"),
    hair: seq(hairShort("#5a3a24"), bowler("#3a2e2a")), mustache: "#5a3a24",
  }),
  /** a townswoman of 1899: high-necked dress with puffed sleeves and a long skirt, hair up, small hat */
  townswoman: (): HeroDesign => ({
    id: "townswoman", skin: "#fbe3cf", legs: "#2f5a66", boots: "#2a1f1c", sleeve: "#2f6f7a", hatShadow: true, torsoShape: { a: 84, b: 124 },
    under: seq(skirt("#2f6f7a"), puffSleeves("#2f6f7a")), torso: bodice("#2f6f7a", "#f1ece0"),
    hair: seq(hairBun("#6a3a22"), ladyHat("#e8dcc0", "#a23f3a")),
  }),
  /** a stable boy: flat cap, collarless shirt, braces, pitchfork */
  stableBoy: (prop: PropName | undefined = "pitchfork"): HeroDesign => ({
    id: "stableboy" + (prop ?? ""), legs: "#5c4a36", boots: "#3a2a1e", sleeve: "#d9d2bf", hatShadow: true, torsoShape: { a: 90, b: 126 },
    torso: shirtAndBraces({ shirt: "#d9d2bf", braces: "#8a3a2c" }), hair: seq(hairShort("#c26a2a"), flatCap("#6b6f5a")), prop: prop ? PROPS[prop] : undefined,
  }),
  /** the power-station engineer: peaked cap, bib overalls over a grey shirt, a wrench */
  engineer: (prop: PropName | undefined = "wrench"): HeroDesign => ({
    id: "engineer" + (prop ?? ""), skin: "#f0cfae", legs: "#2f4460", boots: "#1c1a20", sleeve: "#8f949c", hatShadow: true, torsoShape: { a: 104 },
    torso: overalls({ shirt: "#8f949c", bib: "#2f4460" }), hair: seq(hairShort("#8a8a8a"), peakedCap("#2f4460")), mustache: "#9a9a9a", prop: prop ? PROPS[prop] : undefined,
  }),
};
export type CastName = keyof typeof CAST;
