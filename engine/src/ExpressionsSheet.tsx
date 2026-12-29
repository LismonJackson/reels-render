// Renders the official 20-Character-Expression Reference Sheet (5x4 grid, 2000x1600) directly from drawWorldHero!
import React, { useEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { Pen } from "./kit/toon";
import { drawWorldHero, EXPRESSIONS, HeroExpr } from "./kit/heroWorlds";

const Card: React.FC<{ expr: HeroExpr; idx: number }> = ({ expr, idx }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, cv.width, cv.height);
    // Zoom into head + upper torso (design space x: 90..510, y: 120..560 -> 420x440)
    const off = document.createElement("canvas");
    off.width = 600;
    off.height = 1000;
    const octx = off.getContext("2d")!;
    const pen = new Pen(octx);
    drawWorldHero(pen, {
      outfit: "rival",
      t: 0.4,
      look: expr === "whisper" ? 0.55 : expr === "skeptic" ? -0.3 : 0.12,
      expr,
      arm: expr === "panic" || expr === "shock" ? 0.85 : 0.2,
      light: -Math.PI * 0.72,
    });
    ctx.drawImage(off, 95, 115, 410, 410, 20, 12, 320, 320);
  }, [expr]);

  return (
    <div
      style={{
        width: 368,
        height: 356,
        background: "linear-gradient(180deg, #252b3b 0%, #191e2a 100%)",
        borderRadius: 18,
        border: "2px solid #3c465e",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "6px 8px 12px",
        boxSizing: "border-box",
      }}
    >
      <canvas ref={ref} width={360} height={310} style={{ width: 328, height: 282 }} />
      <div
        style={{
          fontFamily: '"Arial Black", "Helvetica Neue", sans-serif',
          fontSize: 22,
          color: "#f6f8fc",
          letterSpacing: 0.8,
          display: "flex",
          gap: 10,
          alignItems: "center",
        }}
      >
        <span style={{ color: "#ffe066" }}>{String(idx + 1).padStart(2, "0")}</span>
        <span>{expr}</span>
      </div>
    </div>
  );
};

export const ExpressionsSheet: React.FC = () => (
  <AbsoluteFill
    style={{
      background: "#10141d",
      padding: "36px 40px",
      display: "flex",
      flexDirection: "column",
      justifyContent: "space-between",
    }}
  >
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "baseline",
        color: "#ffffff",
        fontFamily: '"Arial Black", "Helvetica Neue", sans-serif',
        marginBottom: 12,
      }}
    >
      <span style={{ fontSize: 34, letterSpacing: 1 }}>AG-CARTOON-WORLD-STUDIO · 20 CHARACTER EXPRESSIONS</span>
      <span style={{ fontSize: 20, color: "#9eb2d6" }}>kit/heroWorlds.ts · HeroExpr</span>
    </div>
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(5, 1fr)",
        gap: 18,
        flex: 1,
        alignItems: "center",
        justifyItems: "center",
      }}
    >
      {EXPRESSIONS.map((e, i) => (
        <Card key={e} expr={e} idx={i} />
      ))}
    </div>
  </AbsoluteFill>
);
