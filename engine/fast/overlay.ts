// 2D overlay drawn at delivery size on top of the scaled 3D frame, so text stays sharp whatever the 3D size is:
// word-by-word captions (the spoken word lights up) and short label chips (a year, a place, a number).
type W = { word: string; start: number; end: number; eos?: boolean };
type G = { ws: { text: string; s: number; e: number }[]; a: number; b: number };
export type OverlayLabel = { text: string; sub?: string; t0?: number; t1?: number; style?: "chip" | "big" };
let groups: G[] = [];
const FONT = "ReelSans";
const clean = (s: string) => s.replace(/[",;:()“”]/g, "").replace(/[.]+$/, "").replace(/^[-–—]+|[-–—]+$/g, "").toUpperCase();

export async function loadOverlay(wordsUrl?: string) {
  try { const f = new FontFace(FONT, "url(/public/fonts/Montserrat.ttf)", { weight: "100 900" }); await f.load(); (document as unknown as { fonts: { add: (f: FontFace) => void } }).fonts.add(f); } catch (e) { console.warn("caption font not loaded", e); }
  groups = [];
  if (!wordsUrl) return;
  let words: W[] = [];
  try { const r = await fetch(wordsUrl); if (r.ok) words = (await r.json()) as W[]; } catch { words = []; }
  let cur: G | null = null;
  for (let i = 0; i < words.length; i++) {
    const w = words[i], text = clean(w.word); if (!text) continue;
    const prev = words[i - 1];
    const chars = cur ? cur.ws.reduce((n, x) => n + x.text.length + 1, 0) : 0;
    const brk = !cur || cur.ws.length >= 3 || chars + text.length > 17 || (prev && (prev.eos || /[,;:—–-]$/.test(prev.word) || w.start - prev.end > 0.4));
    if (brk) { cur = { ws: [], a: w.start, b: w.end }; groups.push(cur); }
    cur!.ws.push({ text, s: w.start, e: w.end }); cur!.b = w.end;
  }
  for (let i = 0; i < groups.length; i++) { const n = groups[i + 1]; groups[i].b = n && n.a - groups[i].b < 0.55 ? n.a : groups[i].b + 0.22; groups[i].a -= 0.04; }
}

function rr(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

/** where the captions sit in this shot (fractions of the frame); the reel kit picks it so that no face is covered */
export type CapSlot = { cx: number; cy: number; w: number; two: boolean };
const LOW_CENTRE: CapSlot = { cx: 0.5, cy: 0.745, w: 0.86, two: false };

export function drawOverlay(g: CanvasRenderingContext2D, w: number, h: number, T: number, labels: OverlayLabel[] = [], captions = true, slot: CapSlot = LOW_CENTRE) {
  const S = h / 1920;
  for (const L of labels) {
    if (L.t0 === undefined || T < L.t0 || T > (L.t1 ?? L.t0 + 2.6)) continue;
    const age = T - L.t0, left = (L.t1 ?? L.t0 + 2.6) - T, k = Math.min(1, age / 0.16), out = Math.min(1, left / 0.2);
    const big = L.style === "big", px = (big ? 150 : 62) * S, y = (big ? 0.3 : 0.2) * h;
    g.save(); g.globalAlpha = Math.min(k, out); g.translate(w / 2, y + (1 - k) * -30 * S); g.scale(0.92 + 0.08 * k, 0.92 + 0.08 * k);
    g.font = `900 ${px}px ${FONT}, Montserrat, Arial Black, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
    let tw = g.measureText(L.text).width;
    if (tw > w * 0.84) { const k2 = (w * 0.84) / tw; g.scale(k2, k2); }
    if (!big) { rr(g, -tw / 2 - 34 * S, -px * 0.78, tw + 68 * S, px * 1.56, 22 * S); g.fillStyle = "rgba(20,14,12,0.86)"; g.fill(); g.lineWidth = 5 * S; g.strokeStyle = "#ffe14d"; g.stroke(); g.fillStyle = "#ffe14d"; g.fillText(L.text, 0, 4 * S); }
    else { g.lineJoin = "round"; g.lineWidth = 22 * S; g.strokeStyle = "#1b1310"; g.strokeText(L.text, 0, 0); g.fillStyle = "#ffe14d"; g.fillText(L.text, 0, 0); }
    if (L.sub) { g.font = `800 ${38 * S}px ${FONT}, Montserrat, Arial, sans-serif`; g.lineJoin = "round"; g.lineWidth = 9 * S; g.strokeStyle = "#1b1310"; const sy = (big ? px * 0.72 : px * 1.25); g.strokeText(L.sub, 0, sy); g.fillStyle = "#ffffff"; g.fillText(L.sub, 0, sy); }
    g.restore();
  }
  if (!captions) return;
  const cue = groups.find((c) => T >= c.a && T < c.b); if (!cue) return;
  let px = 92 * S; const gap = 0.3, maxW = w * slot.w, n = cue.ws.length;
  g.save(); g.textBaseline = "middle"; g.textAlign = "left"; g.lineJoin = "round";
  const font = () => { g.font = `900 ${px}px ${FONT}, Montserrat, Arial Black, sans-serif`; };
  font();
  let widths = cue.ws.map((x) => g.measureText(x.text).width);
  const lineW = (a: number, b: number) => widths.slice(a, b).reduce((p, q) => p + q, 0) + gap * px * Math.max(0, b - a - 1);
  // a narrow slot (beside a head) may break the group into two balanced lines before the type is made smaller
  let split = n;
  if (slot.two && n > 1 && lineW(0, n) > maxW) { let bw = Infinity; for (let k = 1; k < n; k++) { const m = Math.max(lineW(0, k), lineW(k, n)); if (m < bw) { bw = m; split = k; } } }
  const widest = () => Math.max(lineW(0, split), split < n ? lineW(split, n) : 0);
  if (widest() > maxW) { px *= maxW / widest(); font(); widths = cue.ws.map((x) => g.measureText(x.text).width); }
  const rows: [number, number, number][] = split < n ? [[0, split, -px * 0.56], [split, n, px * 0.56]] : [[0, n, 0]];
  const age = T - cue.a, pop = age < 0.04 ? 0.9 : age < 0.08 ? 0.97 : 1;
  g.translate(w * slot.cx, h * slot.cy); g.scale(pop, pop);
  for (const [a, b, y] of rows) {
    let x = -lineW(a, b) / 2;
    for (let i = a; i < b; i++) {
      const wd = cue.ws[i], nxt = cue.ws[i + 1], active = T >= wd.s - 0.03 && (!nxt || T < nxt.s - 0.03);
      g.shadowColor = "rgba(10,6,4,0.55)"; g.shadowBlur = 10 * S; g.shadowOffsetY = 6 * S;
      g.lineWidth = px * 0.2; g.strokeStyle = "#1b1310"; g.strokeText(wd.text, x, y);
      g.shadowColor = "transparent"; g.fillStyle = active ? "#ffe14d" : "#ffffff"; g.fillText(wd.text, x, y);
      x += widths[i] + gap * px;
    }
  }
  g.restore();
}
