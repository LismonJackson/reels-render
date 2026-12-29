// v3.0 Editorial "Real Style" Word-by-Word Captions synced to voice/words.json:
// Clean geometric extra-bold sans-serif, natural sentence case, warm espresso outline + drop shadow,
// tight 1-2 word rhythmic pops with 2-frame pop scale, raised to y = 65% on 9:16 Reels (above platform UI),
// and optional per-word `zone: "top" | "bottom"` dodge so captions never block diegetic macro UI.
import React, { useEffect, useMemo, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, getInputProps, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

export type RawWord = {
  w?: string; s?: number; e?: number;
  word?: string; start?: number; end?: number;
  speaker?: string; zone?: "bottom" | "top";
};
type Cue = { text: string; a: number; b: number; speaker?: string; zone?: "bottom" | "top" };

const FAMILY = '"Montserrat", "Plus Jakarta Sans", "Segoe UI", "Helvetica Neue", Arial, sans-serif';
const MIN_FRAMES = 5;
const GAP_HIDE = 0.42;

export const captionsOn = () => (getInputProps() as { captions?: boolean }).captions !== false;

export const buildCues = (words: RawWord[], fps: number, offsetS = 0): Cue[] => {
  const ws = words
    .map((x) => ({
      text: String(x.word ?? x.w ?? "").replace(/[\u0301]/g, "").trim(),
      s: Number(x.start ?? x.s ?? 0) - offsetS,
      e: Number(x.end ?? x.e ?? 0) - offsetS,
      speaker: x.speaker,
      zone: x.zone,
    }))
    .filter((x) => x.text);

  const cues: Cue[] = [];
  for (let i = 0; i < ws.length; i++) {
    const cur = { text: ws[i].text, s: ws[i].s, e: ws[i].e, speaker: ws[i].speaker, zone: ws[i].zone };
    while (
      i + 1 < ws.length &&
      ws[i + 1].speaker === cur.speaker &&
      ws[i + 1].zone === cur.zone &&
      (ws[i + 1].s - cur.s) * fps < MIN_FRAMES &&
      cur.text.split(" ").length < 2 &&
      cur.text.length + ws[i + 1].text.length <= 13
    ) {
      i++;
      cur.text += " " + ws[i].text;
      cur.e = ws[i].e;
    }
    const a = Math.round(cur.s * fps);
    const next = ws[i + 1];
    const end = next && next.s - cur.e < GAP_HIDE ? next.s : cur.e + 0.14;
    cues.push({ text: cur.text, a, b: Math.max(a + 1, Math.round(end * fps)), speaker: cur.speaker, zone: cur.zone });
  }
  for (let i = 0; i + 1 < cues.length; i++) cues[i].b = Math.min(cues[i].b, cues[i + 1].a);
  return cues;
};

const measure = (() => {
  let ctx: CanvasRenderingContext2D | null = null;
  return (text: string, px: number) => {
    if (typeof document === "undefined") return text.length * px * 0.58;
    ctx = ctx ?? document.createElement("canvas").getContext("2d");
    if (!ctx) return text.length * px * 0.58;
    ctx.font = `900 ${px}px ${FAMILY}`;
    return ctx.measureText(text).width;
  };
})();

const useWords = (src: string, enabled: boolean) => {
  const [words, setWords] = useState<RawWord[] | null>(null);
  const [handle] = useState(() => delayRender("captions words.json"));
  useEffect(() => {
    let done = false;
    const finish = (w: RawWord[]) => {
      if (!done) {
        done = true;
        setWords(w);
        continueRender(handle);
      }
    };
    if (!enabled || !captionsOn()) {
      finish([]);
      return;
    }
    fetch(staticFile(src))
      .then((r) => (r.ok ? r.json() : []))
      .then((j) => finish(Array.isArray(j) ? j : Array.isArray(j?.words) ? j.words : []))
      .catch(() => finish([]));
  }, [handle, src, enabled]);
  return words;
};

export const Captions: React.FC<{ src?: string; offsetS?: number; enabled?: boolean }> = ({
  src = "voice/words.json",
  offsetS = 0,
  enabled = true,
}) => {
  const frame = useCurrentFrame();
  const { fps, height, width } = useVideoConfig();
  const words = useWords(src, enabled);
  const cues = useMemo(() => (words ? buildCues(words, fps, offsetS) : []), [words, fps, offsetS]);
  const cue = cues.find((c) => frame >= c.a && frame < c.b);
  if (!cue) return null;

  const isVertical = height > width;
  const baseFont = isVertical ? 82 : 60;
  const maxW = isVertical ? width * 0.82 : width * 0.72;
  const yPos = isVertical
    ? cue.zone === "top" ? Math.round(height * 0.22) : Math.round(height * 0.65)
    : cue.zone === "top" ? Math.round(height * 0.14) : Math.round(height * 0.88);
  const strokeW = isVertical ? 11 : 9;
  const px = Math.min(baseFont, (baseFont * maxW) / Math.max(1, measure(cue.text, baseFont)));

  // Snappy 2-frame pop scale (0.93 -> 1.0) on word onset
  const age = frame - cue.a;
  const pop = age === 0 ? 0.93 : age === 1 ? 0.98 : 1.0;

  // Clean white for Narrator; warm golden tint when an on-screen Actor delivers a line
  const fill = cue.speaker && cue.speaker !== "narrator" ? "#ffe985" : "#ffffff";

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: "absolute", left: 0, top: 0 }}>
        <defs>
          <filter id="agCapShadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="5" stdDeviation="4" floodColor="#140d0a" floodOpacity="0.65" />
          </filter>
        </defs>
        <g transform={`translate(${width / 2}, ${yPos}) scale(${pop})`} filter="url(#agCapShadow)">
          <text
            x={0}
            y={0}
            textAnchor="middle"
            dominantBaseline="central"
            fontFamily={FAMILY}
            fontWeight={900}
            fontSize={px}
            fill={fill}
            stroke="#1f1714"
            strokeWidth={strokeW}
            strokeLinejoin="round"
            paintOrder="stroke"
          >
            {cue.text}
          </text>
        </g>
      </svg>
    </AbsoluteFill>
  );
};
