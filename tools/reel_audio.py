"""Reel soundtrack without downloads: an original synthesized score + synthesized effects, ducked under the voice.

Use this where the CC0 music/SFX hosts (Openverse, Freesound) are unreachable or you want a fully original bed.
Where they are reachable, mcp/ag_music_mcp.py + real CC0 effects still sound richer: pass --music FILE to use one.

Reads engine/public/reels/<id>/voice.wav and cues.json (mood, cue times, per-cue effects from the script lines
"@cue sfx=zap,boom+0.4"). Writes engine/out/reels/<id>/audio.wav, mastered to -14 LUFS / -1.5 dBTP for Instagram.

Usage: python -X utf8 tools/reel_audio.py <id> [--mood wonder|tension|playful|epic|mystery|calm] [--music FILE] [--seed N]
"""
import argparse
import json
import os
import subprocess
import sys

import numpy as np
from scipy import signal

SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, ".."))

MOODS = {
    #            bpm  root scale     chords (scale degrees)      layers
    "wonder":   (92, 57, "major", [0, 4, 5, 3], dict(pad=1.0, arp=0.8, bass=0.7, kick=0.0, hat=0.25, bell=0.5)),
    "tension":  (104, 50, "minor", [0, 5, 3, 4], dict(pad=0.9, arp=0.7, bass=1.0, kick=0.7, hat=0.5, bell=0.0)),
    "playful":  (116, 60, "major", [0, 3, 4, 0], dict(pad=0.5, arp=1.0, bass=0.8, kick=0.5, hat=0.6, bell=0.6)),
    "epic":     (96, 50, "minor", [0, 5, 2, 6], dict(pad=1.0, arp=0.6, bass=1.0, kick=0.9, hat=0.4, bell=0.3)),
    "mystery":  (84, 52, "dorian", [0, 3, 0, 6], dict(pad=1.0, arp=0.6, bass=0.6, kick=0.0, hat=0.2, bell=0.7)),
    "calm":     (76, 55, "major", [0, 5, 3, 4], dict(pad=1.0, arp=0.5, bass=0.5, kick=0.0, hat=0.0, bell=0.6)),
}
SCALES = {"major": [0, 2, 4, 5, 7, 9, 11], "minor": [0, 2, 3, 5, 7, 8, 10], "dorian": [0, 2, 3, 5, 7, 9, 10]}
hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)


def deg(root, scale, d):
    s = SCALES[scale]
    return root + 12 * (d // 7) + s[d % 7]


def add(buf, start, x, pan=0.0, gain=1.0):
    i = int(start * SR)
    if i >= buf.shape[0] or i < 0:
        return
    n = min(len(x), buf.shape[0] - i)
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    buf[i:i + n, 0] += x[:n] * gain * l
    buf[i:i + n, 1] += x[:n] * gain * r


def env(n, a, r, curve=1.0):
    e = np.ones(n)
    na, nr = max(1, int(a * SR)), max(1, int(r * SR))
    e[:min(na, n)] = np.linspace(0, 1, na)[:n]
    if nr < n:
        e[n - nr:] *= np.linspace(1, 0, nr) ** curve
    return e


def tone(freq, dur, kind="sine", detune=0.0):
    t = np.arange(int(dur * SR)) / SR
    if kind == "sine":
        return np.sin(2 * np.pi * freq * t)
    if kind == "pad":  # three detuned partial stacks, soft
        x = sum(np.sin(2 * np.pi * freq * (1 + d) * t + p) + 0.35 * np.sin(4 * np.pi * freq * (1 + d) * t) + 0.12 * np.sin(6 * np.pi * freq * (1 + d) * t)
                for d, p in ((-0.004, 0), (0.0, 1.3), (0.004 + detune, 2.1)))
        return x / 3
    if kind == "pluck":
        return (np.sin(2 * np.pi * freq * t) + 0.5 * np.sin(4 * np.pi * freq * t) * np.exp(-t * 9) + 0.25 * np.sin(6 * np.pi * freq * t) * np.exp(-t * 14)) * np.exp(-t * 5.5)
    if kind == "bell":
        return (np.sin(2 * np.pi * freq * t) + 0.4 * np.sin(2 * np.pi * freq * 2.76 * t) * np.exp(-t * 4) + 0.2 * np.sin(2 * np.pi * freq * 5.4 * t) * np.exp(-t * 7)) * np.exp(-t * 2.2)
    raise ValueError(kind)


def noise(n, rng):
    return rng.standard_normal(n)


def filt(x, lo=None, hi=None, order=2):
    if lo and hi:
        sos = signal.butter(order, [lo, hi], "bandpass", fs=SR, output="sos")
    elif lo:
        sos = signal.butter(order, lo, "highpass", fs=SR, output="sos")
    else:
        sos = signal.butter(order, hi, "lowpass", fs=SR, output="sos")
    return signal.sosfilt(sos, x)


def reverb(buf, rng, secs=1.6, wet=0.22):
    n = int(secs * SR)
    ir = rng.standard_normal((n, 2)) * np.exp(-np.arange(n) / SR * 4.2)[:, None]
    ir = signal.sosfilt(signal.butter(2, 5200, "lowpass", fs=SR, output="sos"), ir, axis=0)
    ir /= np.sqrt((ir ** 2).sum(axis=0))[None, :] + 1e-9
    w = np.stack([signal.fftconvolve(buf[:, c], ir[:, c])[:buf.shape[0]] for c in (0, 1)], axis=1)
    return buf + wet * w


def make_music(dur, mood, seed):
    bpm, root, scale, prog, L = MOODS[mood]
    rng = np.random.default_rng(seed)
    root += int(rng.integers(-2, 3))
    beat = 60.0 / bpm
    bar = 4 * beat
    n = int((dur + 2) * SR)
    pad = np.zeros((n, 2)); arp = np.zeros((n, 2)); low = np.zeros((n, 2)); perc = np.zeros((n, 2))
    nbars = int(np.ceil(dur / bar))
    pattern = [0, 2, 4, 2, 7, 4, 2, 4] if mood != "playful" else [0, 4, 2, 4, 7, 4, 9, 4]
    for b in range(nbars):
        t0 = b * bar
        d = prog[(b // 2) % len(prog)] if mood in ("wonder", "calm", "mystery") else prog[b % len(prog)]
        chord = [deg(root, scale, d), deg(root, scale, d + 2), deg(root, scale, d + 4), deg(root, scale, d + 7)]
        section = b / max(1, nbars)
        intro, outro = b < 2, b >= nbars - 2
        if L["pad"]:
            for i, m in enumerate(chord[:3]):
                x = tone(hz(m), bar + 0.6, "pad") * env(int((bar + 0.6) * SR), 0.5, 0.7)
                add(pad, t0, x, pan=(-0.5, 0.0, 0.5)[i], gain=0.11 * L["pad"])
        if L["bass"] and not intro:
            for k in ((0, 2.0), (2.5, 1.2)) if mood in ("tension", "epic", "playful") else ((0, 3.6),):
                x = tone(hz(chord[0] - 12), k[1] * beat, "sine") * env(int(k[1] * beat * SR), 0.01, 0.25)
                add(low, t0 + k[0] * beat, x + 0.25 * np.tanh(3 * x), gain=0.16 * L["bass"])
        if L["arp"] and b >= 2 and not outro:
            step = beat / 2
            for s in range(8):
                if mood in ("mystery", "calm") and s % 2 == 1 and rng.random() < 0.6:
                    continue
                m = deg(root, scale, d + pattern[s]) + (12 if section > 0.5 and s % 4 == 2 else 0)
                x = tone(hz(m + 12), 0.9, "pluck")
                add(arp, t0 + s * step + (0.012 if s % 2 else 0), x, pan=0.5 * np.sin(s * 1.3 + b), gain=0.085 * L["arp"] * (1.0 if s % 2 == 0 else 0.7))
        if L["bell"] and b >= 4 and b % 2 == 0 and not outro:
            m = deg(root, scale, d + [4, 7, 9, 4][(b // 2) % 4]) + 24
            add(arp, t0 + beat * (0 if b % 4 == 0 else 1.5), tone(hz(m), 2.4, "bell"), pan=-0.3, gain=0.05 * L["bell"])
        if b >= 4 and not outro:
            if L["kick"]:
                for k in (0, 2) if mood != "playful" else (0, 1.5, 2, 3.5):
                    t = np.arange(int(0.28 * SR)) / SR
                    x = np.sin(2 * np.pi * (48 * t + 60 * (1 - np.exp(-t * 26)) / 26)) * np.exp(-t * 13)
                    add(perc, t0 + k * beat, x, gain=0.3 * L["kick"])
            if L["hat"]:
                for k in range(8):
                    if k % 2 == 0 and mood not in ("playful", "tension"):
                        continue
                    x = filt(noise(int(0.05 * SR), rng), lo=7000) * np.exp(-np.arange(int(0.05 * SR)) / SR * 70)
                    add(perc, t0 + k * beat / 2, x, pan=0.3, gain=0.035 * L["hat"] * (1.0 if k % 2 else 0.6))
    pad = np.stack([filt(pad[:, c], hi=2400) for c in (0, 1)], axis=1)
    mixd = reverb(pad + arp, rng, wet=0.26) + low + perc
    mixd = mixd[:int(dur * SR)]
    fade = np.ones(len(mixd)); k = int(1.2 * SR); fade[:k] = np.linspace(0, 1, k); fade[-int(2.2 * SR):] = np.linspace(1, 0, int(2.2 * SR))
    mixd *= fade[:, None]
    return mixd / (np.max(np.abs(mixd)) + 1e-9) * 0.7


def sfx(name, rng):
    def nz(d):
        return noise(int(d * SR), rng)
    def tt(d):
        return np.arange(int(d * SR)) / SR
    if name == "whoosh":
        d = 0.55; t = tt(d); x = nz(d); f = 500 + 3500 * np.sin(np.pi * t / d) ** 2
        y = np.zeros_like(x); st = 0.0
        for blk in range(0, len(x), 256):
            sos = signal.butter(2, [f[blk] * 0.7, f[blk] * 1.4], "bandpass", fs=SR, output="sos"); y[blk:blk + 256] = signal.sosfilt(sos, x[blk:blk + 256])
        return y * np.sin(np.pi * t / d) ** 2 * 0.5
    if name == "zap":
        d = 0.5; t = tt(d); x = filt(nz(d), lo=1800) * (0.5 + 0.5 * signal.square(2 * np.pi * 110 * t)) * np.exp(-t * 6)
        return (x + 0.4 * signal.sawtooth(2 * np.pi * (220 + 900 * np.exp(-t * 14)) * t) * np.exp(-t * 9)) * 0.5
    if name == "boom":
        d = 1.6; t = tt(d); x = np.sin(2 * np.pi * (38 * t + 55 * (1 - np.exp(-t * 9)) / 9)) * np.exp(-t * 2.8) + 0.5 * filt(nz(d), hi=260) * np.exp(-t * 5)
        return np.tanh(1.6 * x) * 0.8
    if name == "thunder":
        d = 3.2; t = tt(d); x = filt(nz(d), hi=420) * (np.exp(-t * 1.3) + 0.5 * np.exp(-((t - 0.9) ** 2) * 9)) + 0.6 * filt(nz(d), lo=900, hi=5000) * np.exp(-t * 16)
        return np.tanh(2 * x) * 0.7
    if name == "rumble":
        d = 3.5; t = tt(d); return filt(nz(d), hi=120) * np.sin(np.pi * t / d) ** 1.2 * 2.2
    if name == "pop":
        d = 0.14; t = tt(d); return np.sin(2 * np.pi * (300 + 900 * np.exp(-t * 40)) * t) * np.exp(-t * 34) * 0.7
    if name == "ding":
        d = 1.6; t = tt(d); return (np.sin(2 * np.pi * 1318 * t) + 0.5 * np.sin(2 * np.pi * 2637 * t) * np.exp(-t * 5)) * np.exp(-t * 3.2) * 0.35
    if name == "splash":
        d = 1.1; t = tt(d); return filt(nz(d), lo=700, hi=7000) * (np.exp(-t * 4) * (1 - np.exp(-t * 60))) * 0.8
    if name == "tick":
        d = 0.06; t = tt(d); return np.sin(2 * np.pi * 2100 * t) * np.exp(-t * 90) * 0.5
    if name == "riser":
        d = 1.8; t = tt(d); return (filt(nz(d), lo=1200) * 0.3 + 0.3 * np.sin(2 * np.pi * (180 * t + 380 * t * t / d))) * (t / d) ** 2
    if name == "crackle":
        d = 2.5; x = np.zeros(int(d * SR)); idx = rng.integers(0, len(x) - 400, 90)
        for i in idx:
            x[i:i + 300] += filt(rng.standard_normal(300), lo=2500) * np.exp(-np.arange(300) / 40.0) * rng.random()
        return x * np.sin(np.pi * tt(d) / d) * 0.6
    if name == "wind":
        d = 4.0; t = tt(d); return filt(nz(d), lo=220, hi=1100) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.4 * t)) * np.sin(np.pi * t / d) * 0.6
    if name == "crash":
        d = 1.4; t = tt(d); return (filt(nz(d), lo=300, hi=6000) * np.exp(-t * 5) + 0.6 * np.sin(2 * np.pi * 70 * t) * np.exp(-t * 7)) * 0.8
    if name == "beep":
        d = 0.22; t = tt(d); return np.sin(2 * np.pi * 880 * t) * env(len(t), 0.005, 0.05) * 0.3
    if name == "chirp":  # the LIGO chirp: rising pitch, then silence
        d = 0.9; t = tt(d); f = 40 + 360 * (t / d) ** 3
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * (0.3 + 0.7 * (t / d) ** 2) * env(len(t), 0.02, 0.03) * 0.6
    if name == "bubble":
        d = 1.2; x = np.zeros(int(d * SR))
        for i in range(9):
            s = int(rng.random() * (d - 0.2) * SR); t = np.arange(int(0.12 * SR)) / SR
            x[s:s + len(t)] += np.sin(2 * np.pi * (300 + 500 * rng.random() + 900 * t) * t) * np.exp(-t * 26) * 0.5
        return x
    if name == "drum":
        d = 0.5; t = tt(d); return np.sin(2 * np.pi * (70 * t + 70 * (1 - np.exp(-t * 20)) / 20)) * np.exp(-t * 9) * 0.8
    raise ValueError("unknown sfx " + name)


def lufs(path):
    p = subprocess.run(["ffmpeg", "-nostdin", "-hide_banner", "-nostats", "-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True)
    I = TP = None
    for ln in p.stderr.splitlines():
        s = ln.strip()
        if s.startswith("I:"):
            I = float(s.split()[1])
        if s.startswith("Peak:"):
            TP = float(s.split()[1])
    return I, TP


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("id")
    ap.add_argument("--mood", default=None)
    ap.add_argument("--music", default=None, help="use this audio file as the bed instead of the synthesized score")
    ap.add_argument("--seed", type=int, default=None)
    ap.add_argument("--music-db", type=float, default=-15.0, help="bed level in the gaps, dB below the voice")
    ap.add_argument("--duck-db", type=float, default=-9.0, help="extra dip while the voice speaks")
    a = ap.parse_args()
    pub = os.path.join(ROOT, "engine", "public", "reels", a.id)
    out = os.path.join(ROOT, "engine", "out", "reels", a.id)
    os.makedirs(out, exist_ok=True)
    cues = json.load(open(os.path.join(pub, "cues.json"), encoding="utf-8"))
    dur = float(cues["duration"])
    mood = a.mood or cues.get("mood") or "wonder"
    seed = a.seed if a.seed is not None else sum(ord(c) for c in a.id)
    rng = np.random.default_rng(seed + 1)
    v = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", os.path.join(pub, "voice.wav"), "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    voice = np.frombuffer(v, np.float32).reshape(-1, 2).astype(np.float64)
    n = int(dur * SR)
    voice = np.pad(voice, ((0, max(0, n - len(voice))), (0, 0)))[:n]
    if a.music:
        m = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-stream_loop", "-1", "-i", a.music, "-t", f"{dur}", "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
        music = np.frombuffer(m, np.float32).reshape(-1, 2).astype(np.float64)[:n]
        music = music / (np.max(np.abs(music)) + 1e-9) * 0.7
    else:
        music = make_music(dur, mood, seed)
    music = np.pad(music, ((0, max(0, n - len(music))), (0, 0)))[:n]
    # duck: follow the voice level (fast down, slow up)
    e = np.sqrt(signal.sosfilt(signal.butter(1, 6, "lowpass", fs=SR, output="sos"), (voice.mean(axis=1)) ** 2).clip(0))
    e = np.clip(e / (np.percentile(e, 95) + 1e-9), 0, 1)
    e = np.clip(signal.sosfilt(signal.butter(1, 1.6, "lowpass", fs=SR, output="sos"), e), 0, 1)
    gain = 10 ** ((a.music_db + a.duck_db * np.clip(e * 1.6, 0, 1)) / 20)
    vr = np.sqrt(np.mean(voice[np.abs(voice).max(axis=1) > 0.02] ** 2) + 1e-12)
    mr = np.sqrt(np.mean(music ** 2) + 1e-12)
    bed = music * (vr / mr) * gain[:, None]
    fxb = np.zeros((n, 2))
    placed = 0
    for i, c in enumerate(cues["cues"]):
        if i > 0:
            add(fxb, max(0, c["t"] - 0.12), sfx("whoosh", rng), pan=(-0.4 if i % 2 else 0.4), gain=0.10)
        for name, dt in c.get("sfx", []):
            add(fxb, c["t"] + dt + 0.25, sfx(name, rng), pan=0.0, gain=0.42)
            placed += 1
    mixd = voice + bed + fxb * (vr / 0.1)
    mixd = np.tanh(mixd * 1.0)
    tmp = os.path.join(out, "mix_raw.wav")
    import soundfile as sf
    sf.write(tmp, mixd.astype(np.float32), SR)
    final = os.path.join(out, "audio.wav")
    subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", tmp, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", str(SR), "-ac", "2", final], check=True)
    os.remove(tmp)
    I, TP = lufs(final)
    print(f"RESULT: PASS | {final} | {dur:.1f} s | mood {mood} | {placed} cue effects | {I} LUFS, peak {TP} dBFS")
    return 0


if __name__ == "__main__":
    sys.exit(main())
