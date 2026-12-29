"""Reel narration in one step, fully local: script with shot cues -> voice.wav + words.json + cues.json + visemes.json.

Voice: Kokoro-82M through kokoro-onnx (model files come from the kokoro-onnx GitHub release, so this works where
Hugging Face and edge-tts are blocked). Word timings: pocketsphinx forced alignment per sentence, with a
letter-proportional fallback, so no Whisper download is needed either.

Script format (reels/<id>/script.txt):
    @hook                      a cue: the shot with this name starts 0.25 s before the next spoken word
    In {1899|eighteen ninety nine}, Tesla moved west.     {shown in captions|spoken by the voice}
    @coil 0.5 sfx=zap,boom+0.4 optional number = extra silence (s) before this cue; sfx = effects at the cue (+ offset s)
    # mood: tension            score mood for tools/reel_audio.py (wonder, tension, playful, epic, mystery, calm)
Blank lines and lines starting with # are ignored.

Usage: python -X utf8 tools/reel_voice.py reels/<id>/script.txt --out engine/public/reels/<id> [--voice storyteller] [--speed 1.0]
"""
import argparse
import json
import os
import re
import subprocess
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, ".."))
SR = 24000
REL = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0"

META = {}

BLENDS = {
    "storyteller": [("am_fenrir", 0.55), ("am_michael", 0.45)],
    "warm": [("am_michael", 0.65), ("bm_george", 0.35)],
    "dramatic": [("bm_fable", 0.55), ("am_fenrir", 0.45)],
    "bright": [("af_heart", 0.7), ("af_bella", 0.3)],
}


def model_paths():
    for d in (os.path.join(ROOT, "models"), os.path.expanduser("~/.cache/ag-kokoro")):
        m, v = os.path.join(d, "kokoro-v1.0.onnx"), os.path.join(d, "voices-v1.0.bin")
        if os.path.isfile(m) and os.path.isfile(v):
            return m, v
    d = os.path.join(ROOT, "models")
    os.makedirs(d, exist_ok=True)
    for name in ("kokoro-v1.0.onnx", "voices-v1.0.bin"):
        print("downloading", name)
        subprocess.run(["curl", "-sL", "--fail", "-o", os.path.join(d, name), f"{REL}/{name}"], check=True)
    return os.path.join(d, "kokoro-v1.0.onnx"), os.path.join(d, "voices-v1.0.bin")


def parse(path):
    """-> list of items: ("cue", name, pause) | ("say", [(display, spoken_words)...], sentence_spoken_text)"""
    items = []
    for raw in open(path, encoding="utf-8").read().splitlines():
        ln = raw.strip()
        if ln.lower().startswith("# mood:"):
            META["mood"] = ln.split(":", 1)[1].strip()
        if ln.lower().startswith("# title:"):
            META["title"] = ln.split(":", 1)[1].strip()
        if not ln or ln.startswith("#"):
            continue
        if ln.startswith("@"):
            p = ln[1:].split()
            pause, fx = 0.0, []
            for tok in p[1:]:
                if tok.startswith("sfx="):
                    for f in tok[4:].split(","):
                        nm, _, dt = f.partition("+")
                        fx.append([nm, float(dt) if dt else 0.0])
                else:
                    pause = float(tok)
            items.append(("cue", p[0], pause, fx))
            continue
        # protect {a|b} groups from sentence splitting ("$2.6 trillion"), then split on sentence ends
        ln = re.sub(r"\{[^}]*\}", lambda m: m.group(0).replace(".", "\u2024").replace("!", "\u01c3").replace("?", "\u2047"), ln)
        for sent in re.findall(r"[^.!?]+[.!?]+[\"')]*|[^.!?]+$", ln):
            sent = sent.strip()
            if not sent:
                continue
            toks, spoken = [], []
            for m in re.finditer(r"\{([^|}]+)\|([^}]+)\}(\S*)|(\S+)", sent):
                if m.group(1) is not None:
                    disp, sp = m.group(1).replace("\u2024", ".").replace("\u01c3", "!").replace("\u2047", "?") + (m.group(3) or ""), m.group(2).replace("\u2024", ".")
                    toks.append((disp, re.findall(r"[A-Za-z']+", sp.lower())))
                    spoken.append(sp + (m.group(3) or ""))
                else:
                    w = m.group(4)
                    toks.append((w, re.findall(r"[A-Za-z']+", w.lower().replace("-", " ").replace("—", " "))))
                    spoken.append(w)
            items.append(("say", toks, " ".join(spoken)))
    return items


def trim(x, thr=0.012, pad=0.025):
    e = np.abs(x)
    idx = np.where(e > thr)[0]
    if len(idx) == 0:
        return x
    a, b = max(0, idx[0] - int(pad * SR)), min(len(x), idx[-1] + int(0.06 * SR))
    return x[a:b]


G2P = [("tch", "CH"), ("sch", "SH"), ("sh", "SH"), ("ch", "CH"), ("th", "TH"), ("ph", "F"), ("ck", "K"), ("qu", "K W"), ("oo", "UW"), ("ee", "IY"),
       ("ea", "IY"), ("ou", "AW"), ("ow", "OW"), ("ai", "EY"), ("ay", "EY"), ("oi", "OY"), ("au", "AO"), ("ng", "NG"),
       ("a", "AE"), ("b", "B"), ("c", "K"), ("d", "D"), ("e", "EH"), ("f", "F"), ("g", "G"), ("h", "HH"), ("i", "IH"), ("j", "JH"), ("k", "K"),
       ("l", "L"), ("m", "M"), ("n", "N"), ("o", "AA"), ("p", "P"), ("q", "K"), ("r", "R"), ("s", "S"), ("t", "T"), ("u", "AH"), ("v", "V"),
       ("w", "W"), ("x", "K S"), ("y", "IY"), ("z", "Z")]


def rough_phones(w):
    out, i = [], 0
    w = re.sub(r"[^a-z]", "", w)
    while i < len(w):
        for k, p in G2P:
            if w.startswith(k, i):
                out.append(p)
                i += len(k)
                break
        else:
            i += 1
    return " ".join(out) or "AH"


_dec = None


def align(x, words):
    """forced alignment of one sentence; returns [(start, end)] per word or None"""
    global _dec
    try:
        from pocketsphinx import Decoder
        from scipy.signal import resample_poly
        if _dec is None:
            _dec = Decoder(samprate=16000, bestpath=False, loglevel="FATAL")
        clean = [re.sub(r"[^a-z']", "", w) for w in words]
        for w in clean:
            if w and _dec.lookup_word(w) is None:
                _dec.add_word(w, rough_phones(w), True)
        pcm = (np.clip(resample_poly(x, 2, 3), -1, 1) * 32767).astype(np.int16).tobytes()
        _dec.set_align_text(" ".join(clean))
        _dec.start_utt(); _dec.process_raw(pcm, full_utt=True); _dec.end_utt()
        segs = [(s.word, s.start_frame / 100.0, (s.end_frame + 1) / 100.0) for s in _dec.seg() if not s.word.startswith("<") and not s.word.startswith("(")]
        if len(segs) != len(clean):
            return None
        return [(a, b) for _, a, b in segs]
    except Exception as e:  # noqa: BLE001
        print("  align fallback:", repr(e)[:80])
        return None


def proportional(dur, words):
    w = np.array([max(2, len(x)) for x in words], float)
    edges = np.concatenate([[0], np.cumsum(w) / w.sum()]) * dur
    return [(float(edges[i]), float(edges[i + 1])) for i in range(len(words))]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("script")
    ap.add_argument("--out", required=True)
    ap.add_argument("--voice", default="storyteller")
    ap.add_argument("--speed", type=float, default=0.94)
    ap.add_argument("--gap", type=float, default=0.34, help="silence between sentences (s)")
    ap.add_argument("--lead", type=float, default=0.25, help="a shot starts this long before its first word")
    ap.add_argument("--tail", type=float, default=1.3)
    ap.add_argument("--fps", type=int, default=25)
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    items = parse(a.script)
    spoken_txt = "\n".join(it[2] for it in items if it[0] == "say")
    sp_path = os.path.join(a.out, "spoken.txt")
    open(sp_path, "w", encoding="utf-8").write(spoken_txt + "\n")
    rc = subprocess.run([sys.executable, "-X", "utf8", os.path.join(HERE, "check_script.py"), sp_path]).returncode
    if rc != 0:
        return rc

    from kokoro_onnx import Kokoro
    import soundfile as sf
    m, v = model_paths()
    k = Kokoro(m, v)
    blend = BLENDS.get(a.voice)
    style = sum(k.get_voice_style(n).astype(np.float32) * w for n, w in blend) if blend else k.get_voice_style(a.voice)

    audio = [np.zeros(int(0.35 * SR), np.float32)]
    t = 0.35
    words, spoken_words, cues, pending = [], [], [], []
    n_fallback = 0
    for it in items:
        if it[0] == "cue":
            if it[2] > 0:
                audio.append(np.zeros(int(it[2] * SR), np.float32)); t += it[2]
            pending.append((it[1], it[3]))
            continue
        _, toks, text = it
        x, _sr = k.create(text, voice=style, speed=a.speed, lang="en-us")
        x = trim(np.asarray(x, np.float32))
        flat = [w for _, ws in toks for w in ws]
        al = align(x, flat) if flat else []
        if al is None:
            al = proportional(len(x) / SR, flat); n_fallback += 1
        i = 0
        first = None
        for disp, ws in toks:
            if not ws:
                continue
            s, e = al[i][0], al[i + len(ws) - 1][1]
            for j, w in enumerate(ws):
                spoken_words.append({"word": w, "start": round(t + al[i + j][0], 3), "end": round(t + al[i + j][1], 3)})
            i += len(ws)
            words.append({"word": disp, "start": round(t + s, 3), "end": round(t + e, 3)})
            first = first if first is not None else t + s
        if words:
            words[-1]["eos"] = True
        for name, fx in pending:
            c = {"name": name, "t": round(max(0.0, (first if first is not None else t) - a.lead), 3)}
            if fx:
                c["sfx"] = fx
            cues.append(c)
        pending = []
        audio.append(x); t += len(x) / SR
        audio.append(np.zeros(int(a.gap * SR), np.float32)); t += a.gap
    audio.append(np.zeros(int(a.tail * SR), np.float32)); t += a.tail
    y = np.concatenate(audio)
    y = y / max(1e-6, np.max(np.abs(y))) * 0.89
    raw = os.path.join(a.out, "voice_24k.wav")
    sf.write(raw, y, SR)
    wav = os.path.join(a.out, "voice.wav")
    subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", raw, "-af",
                    "highpass=f=70,equalizer=f=180:t=q:w=1:g=1.5,equalizer=f=3200:t=q:w=1.2:g=2,acompressor=threshold=-20dB:ratio=3:attack=8:release=120:makeup=2,loudnorm=I=-18:TP=-2:LRA=9",
                    "-ar", "48000", "-ac", "2", wav], check=True)
    os.remove(raw)
    if cues:
        cues[0]["t"] = 0.0
    json.dump(words, open(os.path.join(a.out, "words.json"), "w", encoding="utf-8"), indent=0)
    json.dump({"duration": round(t, 3), **META, "cues": cues}, open(os.path.join(a.out, "cues.json"), "w", encoding="utf-8"), indent=0)
    sw = os.path.join(a.out, "words_spoken.json")
    json.dump(spoken_words, open(sw, "w", encoding="utf-8"))
    subprocess.run([sys.executable, "-X", "utf8", os.path.join(HERE, "visemes.py"), wav, sw, os.path.join(a.out, "visemes.json"), "--fps", str(a.fps)], check=True)
    nw = len(spoken_words)
    print(f"RESULT: PASS | {wav} | {t:.1f} s | {nw} words ({nw / (t / 60):.0f} wpm) | {len(cues)} cues | proportional fallback on {n_fallback} sentence(s)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
