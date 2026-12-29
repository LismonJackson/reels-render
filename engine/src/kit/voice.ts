// Lip-sync data from tools/visemes.py OR multi-character tools/dialogue.py (public/voice/visemes.json).
// Supports both legacy single-speaker format ({ fps, vis, amp }) and v2.0 multi-character tracks
// ({ fps, vis, amp, tracks: { narrator: { vis, amp }, master: ..., rival: ... }, lines: [...] }).
import { staticFile } from "remotion";
import type { Viseme } from "./heroWorlds";

type Track = { vis: string; amp: number[] };
export type DialogueLine = { index: number; speaker: string; start: number; end: number; text: string };
type Data = {
  fps: number;
  vis: string;
  amp: number[];
  tracks?: Record<string, Track>;
  lines?: DialogueLine[];
};

let data: Data | null = null;

export async function loadVisemes(file = "voice/visemes.json") {
  try {
    const r = await fetch(staticFile(file));
    data = r.ok ? ((await r.json()) as Data) : null;
  } catch {
    data = null;
  }
  return data;
}

/** Mouth shape and loudness (0..1) at time t (s). Pass `speaker` in multi-character scenes so each character
 *  animates its mouth ONLY when its own voice is speaking; omit `speaker` for single-narrator mode. */
export function visemeAt(t: number, speaker?: string): { vis: Viseme; amp: number } {
  if (!data) return { vis: "_", amp: 0 };
  const f = Math.max(0, Math.floor(t * data.fps));
  if (speaker && data.tracks) {
    const tr = data.tracks[speaker];
    if (!tr) return { vis: "_", amp: 0 };
    return { vis: (tr.vis[f] ?? "_") as Viseme, amp: tr.amp[f] ?? 0 };
  }
  return { vis: (data.vis[f] ?? "_") as Viseme, amp: data.amp[f] ?? 0 };
}

/** Which speaker is currently talking at time t (or null during pauses / narrator-only legacy files) */
export function activeSpeakerAt(t: number): string | null {
  if (!data?.lines) return null;
  const hit = data.lines.find((l) => t >= l.start && t <= l.end);
  return hit ? hit.speaker : null;
}

/** Full line metadata active at time t (useful for snapping expressions on specific dialogue beats) */
export function lineAt(t: number): DialogueLine | null {
  if (!data?.lines) return null;
  return data.lines.find((l) => t >= l.start && t <= l.end) ?? null;
}
