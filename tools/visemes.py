"""Mouth shapes for every frame from the voice, for lip-sync of the 2D hero.

Input: the voice WAV/MP3 and word timings (words.json: [{"word": "hello", "start": 0.42, "end": 0.71}, ...],
from Whisper, AssemblyAI, ElevenLabs alignment, or tools/studio.py voice). Output: one character per frame:
  _ closed   A open (a)   O round (o, u, w)   E half open (e, i, y and most consonants)   M lips shut (b, p, m)
  S teeth (s, z, f, v, sh, ch, j)
plus loudness per frame, so the mouth closes in pauses and opens wider on loud syllables.

Usage: python -X utf8 tools/visemes.py voice.wav words.json engine/public/voice/visemes.json [--fps 25] [--offset 0]
"""
import argparse
import json
import os
import subprocess
import sys
import numpy as np

GROUPS = [("M", "bpm"), ("S", "szfvcjxh"), ("O", "ouw"), ("A", "a"), ("E", "eiydtnlrgkq")]


def shape(ch: str):
    for s, letters in GROUPS:
        if ch in letters:
            return s
    return None


def main() -> int:
    ap = argparse.ArgumentParser(description="Generate per-frame viseme and amplitude JSON from audio + words.json.")
    ap.add_argument("wav", help="Input voice audio file (WAV/MP3)")
    ap.add_argument("words", help="Input words.json with start/end timestamps")
    ap.add_argument("out", help="Output visemes.json path")
    ap.add_argument("--fps", type=int, default=25)
    ap.add_argument("--offset", type=float, default=0.0)
    a = ap.parse_args()

    if not os.path.isfile(a.wav):
        raise SystemExit(f"Voice file not found: {a.wav}")
    if not os.path.isfile(a.words):
        raise SystemExit(f"Words JSON not found: {a.words}")

    sr = 48000
    proc = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", a.wav, "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"],
        capture_output=True,
    )
    if proc.returncode != 0:
        sys.stderr.write(proc.stderr.decode("utf-8", "replace"))
        return proc.returncode

    x = np.frombuffer(proc.stdout, np.float32)
    if x.size == 0:
        raise SystemExit(f"Decoded audio is empty: {a.wav}")

    hop = sr // a.fps
    n = int(np.ceil(len(x) / hop))
    amp = np.array([min(1.0, float(np.sqrt(np.mean(x[i * hop:(i + 1) * hop] ** 2) + 1e-12)) / 0.24) for i in range(n)])
    vis = ["_"] * n

    with open(a.words, encoding="utf-8") as fh:
        words = json.load(fh)
    if isinstance(words, dict):
        words = words.get("words", [])

    for w in words:
        text = "".join(c for c in w.get("word", w.get("text", "")).lower() if c.isalpha())
        s, e = float(w["start"]) + a.offset, float(w["end"]) + a.offset
        if not text or e <= s:
            continue
        step = (e - s) / len(text)
        for k, ch in enumerate(text):
            sh = shape(ch)
            if not sh:
                continue
            f0 = int((s + k * step) * a.fps)
            f1 = max(int((s + (k + 1) * step) * a.fps), f0 + 1)
            for f in range(max(0, f0), min(n, f1)):
                if vis[f] in ("A", "O") and sh not in ("A", "O"):
                    continue  # open vowels win a shared frame
                vis[f] = sh

    for f in range(n):
        if amp[f] < 0.08:
            vis[f] = "_"
        elif vis[f] == "_":
            vis[f] = "E"

    out_dir = os.path.dirname(os.path.abspath(a.out))
    if out_dir:
        os.makedirs(out_dir, exist_ok=True)
    with open(a.out, "w", encoding="utf-8") as fh:
        json.dump({"fps": a.fps, "vis": "".join(vis), "amp": [round(float(v), 3) for v in amp]}, fh)

    open_frames = sum(v != "_" for v in vis)
    print(f"RESULT: PASS | {a.out}: {n} frames ({n / a.fps:.2f} s @ {a.fps} fps), mouth open {open_frames} frames")
    return 0


if __name__ == "__main__":
    sys.exit(main())
