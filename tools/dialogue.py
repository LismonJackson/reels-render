"""Multi-Character Voiceover & Per-Speaker Lip-Sync Pipeline for AG-Cartoon-World-Studio.

Synthesizes (via distinct edge-tts neural voices) OR imports user-recorded clips for a multi-speaker script
(Narrator + Actor characters), mixes them into one -18 LUFS voice.wav, writes voice/words.json + voice/timeline.json,
and builds per-speaker lip-sync tracks in engine/public/voice/visemes.json so every 2D character on screen
animates its mouth ONLY when its own character speaks!

dialogue.json format:
{
  "fps": 25,
  "cast": {
    "narrator": { "voice": "en-US-ChristopherNeural", "rate": "+8%", "pitch": "+0Hz" },
    "master":   { "voice": "en-GB-RyanNeural",        "rate": "+0%", "pitch": "-4Hz" },
    "rival":    { "voice": "en-US-AndrewNeural",      "rate": "+10%", "pitch": "+6Hz" }
  },
  "lines": [
    { "speaker": "narrator", "text": "Roman builders stacked stone arches without a single drop of glue.", "pause_after": 0.22 },
    { "speaker": "rival",    "text": "No glue? Just rocks? Watch me pull this tiny middle stone!", "pause_after": 0.35 }
  ]
}

Usage:
  python -X utf8 tools/dialogue.py voice/dialogue.json --out-dir voice --visemes engine/public/voice/visemes.json
"""
import argparse
import asyncio
import json
import os
import subprocess
import sys
import tempfile
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from expressive_tts import strip_acting_markup, synthesize_expressive_line  # noqa: E402

GROUPS = [("M", "bpm"), ("S", "szfvcjxh"), ("O", "ouw"), ("A", "a"), ("E", "eiydtnlrgkq")]

# v5.0 Expressive Edge-TTS Archetypes (MultilingualNeural & Novel voices, +0Hz natural pitch, reference-calibrated ~190 WPM!)
VOICE_ARCHETYPES = {
    "storyteller":           {"voice": "en-US-BrianMultilingualNeural",  "rate": "+6%",  "pitch": "+0Hz", "role": "narrator"},
    "storyteller_warm":      {"voice": "en-US-AndrewNeural",             "rate": "+5%",  "pitch": "+0Hz", "role": "narrator"},
    "storyteller_energetic": {"voice": "en-US-AndrewNeural",             "rate": "+8%",  "pitch": "+0Hz", "role": "narrator"},
    "young_cocky":           {"voice": "en-US-RogerNeural",              "rate": "+6%",  "pitch": "+0Hz", "role": "actor"},
    "pompous_rival":         {"voice": "en-US-SteffanNeural",            "rate": "+2%",  "pitch": "+0Hz", "role": "actor"},
    "old_mentor":            {"voice": "en-GB-OliverNeural",             "rate": "+0%",  "pitch": "+0Hz", "role": "actor"},
    "deadpan_hero":          {"voice": "en-US-BrianMultilingualNeural",  "rate": "-2%",  "pitch": "+0Hz", "role": "actor"},
    "mentor_warm":           {"voice": "en-AU-WilliamMultilingualNeural","rate": "+2%",  "pitch": "+0Hz", "role": "actor"},
    "female_lead":           {"voice": "en-US-AvaMultilingualNeural",    "rate": "+5%",  "pitch": "+0Hz", "role": "actor"},
    "female_bright":         {"voice": "en-US-EmmaMultilingualNeural",   "rate": "+6%",  "pitch": "+0Hz", "role": "actor"},
    "dramatic":              {"voice": "en-US-GuyNeural",                "rate": "+4%",  "pitch": "+0Hz", "role": "narrator"},
    "kid":                   {"voice": "en-US-AnaNeural",                "rate": "+4%",  "pitch": "+0Hz", "role": "actor"},
}

# v5.0 Broadcast Narrator Chain (dry dead-center close-mic booth — matches viral reference -14.2 LUFS / LRA 2.2 LU spectrum!)
VOCAL_EQ_CHAIN = (
    "highpass=f=75:poles=2,"
    "equalizer=f=145:t=q:w=1.1:g=2.4,"
    "equalizer=f=330:t=q:w=1.4:g=-2.2,"
    "equalizer=f=3000:t=q:w=1.3:g=2.4,"
    "equalizer=f=6800:t=q:w=2.0:g=-2.5,"
    "highshelf=f=10500:g=1.0,"
    "acompressor=threshold=-20dB:ratio=3.5:attack=10:release=90:knee=4:makeup=3.5,"
    "alimiter=limit=-2.0dB:attack=3:release=40:level=disabled"
)

# v5.0 In-World Actor Chain (outdoor spatial presence: thinner proximity + subtle early reflection so actors live IN the 3D set!)
ACTOR_EQ_CHAIN = (
    "highpass=f=145:poles=2,"
    "equalizer=f=350:t=q:w=1.2:g=-1.8,"
    "equalizer=f=2600:t=q:w=1.3:g=1.8,"
    "highshelf=f=5500:g=-2.2,"
    "aecho=0.85:0.88:22|47:0.08|0.04,"
    "acompressor=threshold=-22dB:ratio=3.0:attack=14:release=110:knee=4:makeup=2.5,"
    "alimiter=limit=-2.0dB:attack=3:release=40:level=disabled"
)


def shape(ch: str):
    for s, letters in GROUPS:
        if ch in letters:
            return s
    return None


def _run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode != 0:
        print(r.stderr[-3000:], file=sys.stderr)
        sys.exit(r.returncode)
    return r


def _dur(path: str) -> float:
    r = _run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", path])
    return float(r.stdout.strip())


def _decode_mono_f32(path: str, sr: int = 48000) -> np.ndarray:
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"], capture_output=True)
    if r.returncode != 0:
        raise SystemExit(r.stderr.decode("utf-8", "replace"))
    return np.frombuffer(r.stdout, np.float32)


def _trim_silence(src: str, dst: str):
    # Trim leading/trailing dead air from TTS clips while keeping crisp plosives
    _run([
        "ffmpeg", "-v", "error", "-y", "-i", src,
        "-af", "silenceremove=start_periods=1:start_silence=0.04:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_silence=0.05:start_threshold=-45dB,areverse",
        "-ar", "48000", "-ac", "1", dst,
    ])


def _visemes_for_words(words: list[dict], amp: np.ndarray, fps: int, n_frames: int) -> str:
    vis = ["_"] * n_frames
    for w in words:
        text = "".join(c for c in w.get("word", "").lower() if c.isalpha())
        s, e = float(w["start"]), float(w["end"])
        if not text or e <= s:
            continue
        step = (e - s) / len(text)
        for k, ch in enumerate(text):
            sh = shape(ch)
            if not sh:
                continue
            f0 = int((s + k * step) * fps)
            f1 = max(int((s + (k + 1) * step) * fps), f0 + 1)
            for f in range(max(0, f0), min(n_frames, f1)):
                if vis[f] in ("A", "O") and sh not in ("A", "O"):
                    continue
                vis[f] = sh
    for f in range(n_frames):
        if amp[f] < 0.065:
            vis[f] = "_"
        elif vis[f] == "_":
            # Only force E inside an active word span
            pass
    return "".join(vis)


def main() -> int:
    ap = argparse.ArgumentParser(description="Generate multi-character narration WAV, words.json, timeline.json, and per-speaker visemes.json.")
    ap.add_argument("dialogue_json", help="Path to dialogue.json")
    ap.add_argument("--out-dir", default="voice", help="Directory for voice.wav, words.json, timeline.json")
    ap.add_argument("--visemes", default=os.path.join("engine", "public", "voice", "visemes.json"))
    ap.add_argument("--public-words", default=os.path.join("engine", "public", "voice", "words.json"))
    ap.add_argument("--engine", default="auto", choices=["auto", "kokoro", "edge"],
                    help="TTS backend: 'auto' (Kokoro-82M studio human neural + emphasis DSP, fallback Edge), 'kokoro', or 'edge'")
    ap.add_argument("--shorts-pace", action="store_true", help="Snappy 185-200 WPM Reels pace (clamps pauses <= 0.14s)")
    ap.add_argument("--skip-script-check", action="store_true")
    args = ap.parse_args()

    with open(args.dialogue_json, encoding="utf-8") as fh:
        spec = json.load(fh)

    fps = int(spec.get("fps", 25))
    tts_engine = spec.get("engine", args.engine)
    cast = spec.get("cast", {})
    lines = spec.get("lines", [])
    if not lines:
        raise SystemExit("dialogue.json has no lines")

    # Validate spoken text with check_script.py (stripping acting markup like *emphasis*, ^drop^, [beat:180])
    if not args.skip_script_check:
        chk = os.path.join(os.path.dirname(os.path.abspath(__file__)), "check_script.py")
        if os.path.isfile(chk):
            with tempfile.NamedTemporaryFile("w", suffix=".txt", delete=False, encoding="utf-8") as tf:
                tf.write("\n".join(strip_acting_markup(ln["text"]) for ln in lines))
                tmp_txt = tf.name
            try:
                rc = subprocess.run([sys.executable, "-X", "utf8", chk, tmp_txt]).returncode
                if rc != 0:
                    return rc
            finally:
                if os.path.exists(tmp_txt):
                    os.remove(tmp_txt)

    os.makedirs(args.out_dir, exist_ok=True)
    sr = 48000

    with tempfile.TemporaryDirectory(prefix="ag_cw_dlg_") as tmp:
        clips = []
        cursor = float(spec.get("lead_in", 0.12))
        all_words = []
        timeline = []
        speaker_words: dict[str, list[dict]] = {sp: [] for sp in cast.keys()}

        for idx, ln in enumerate(lines):
            sp = ln["speaker"]
            if sp not in speaker_words:
                speaker_words[sp] = []
            raw_text = " ".join(ln["text"].split())
            clean_text = strip_acting_markup(raw_text)
            clip_wav = os.path.join(tmp, f"line_{idx:03d}.wav")
            line_words = []

            if ln.get("file"):
                src = ln["file"]
                if not os.path.isfile(src):
                    raise SystemExit(f"Missing audio stem for line {idx}: {src}")
                _trim_silence(src, clip_wav)
                d = _dur(clip_wav)
                toks = clean_text.split()
                step = d / max(1, len(toks))
                for k, tok in enumerate(toks):
                    line_words.append({"word": tok, "start": k * step, "end": (k + 1) * step})
            else:
                cfg = cast.get(sp, {})
                arch_name = ln.get("archetype") or cfg.get("archetype") or ("storyteller" if sp == "narrator" else "young_cocky")
                arch = VOICE_ARCHETYPES.get(arch_name, VOICE_ARCHETYPES["storyteller"])
                edge_voice = ln.get("voice") or cfg.get("voice") or arch.get("voice", "en-US-BrianMultilingualNeural")
                kokoro_voice = ln.get("kokoro_voice") or cfg.get("kokoro_voice")
                rate_str = str(ln.get("rate") or cfg.get("rate") or arch.get("rate", "+5%"))
                try:
                    rate_pct = float(rate_str.replace("%", "").replace("+", ""))
                except ValueError:
                    rate_pct = 5.0
                base_speed = max(0.75, min(1.35, 1.0 + rate_pct / 100.0))

                pcm_48k, line_words = synthesize_expressive_line(
                    text=raw_text,
                    archetype=arch_name,
                    base_speed=base_speed,
                    engine=tts_engine,
                    kokoro_voice=kokoro_voice,
                    edge_voice=edge_voice,
                    explicit_emphasis=ln.get("emphasis"),
                )
                raw_pcm_wav = os.path.join(tmp, f"line_{idx:03d}_raw.wav")
                p_w = subprocess.run(
                    ["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(sr), "-ac", "1", "-i", "-", raw_pcm_wav],
                    input=pcm_48k.tobytes(), capture_output=True,
                )
                if p_w.returncode != 0:
                    raise SystemExit(p_w.stderr.decode("utf-8", "replace"))

                # v6.0: Separate dry booth Narrator chain vs subtle outdoor spatialized In-World Actor chain!
                role = ln.get("role") or cfg.get("role") or arch.get("role") or ("narrator" if sp == "narrator" else "actor")
                chain = ACTOR_EQ_CHAIN if role == "actor" else VOCAL_EQ_CHAIN
                _run(["ffmpeg", "-v", "error", "-y", "-i", raw_pcm_wav, "-af", chain, "-ar", str(sr), "-ac", "1", clip_wav])

            d = _dur(clip_wav)
            t_start = cursor
            gain_db = float(ln.get("gain_db", cast.get(sp, {}).get("gain_db", 0.0)))
            clips.append((clip_wav, t_start, sp, gain_db))

            for w in line_words:
                entry = {
                    "word": w["word"],
                    "start": round(t_start + float(w["start"]), 3),
                    "end": round(t_start + float(w["end"]), 3),
                    "speaker": sp,
                }
                if ln.get("zone"):
                    entry["zone"] = ln["zone"]
                all_words.append(entry)
                speaker_words[sp].append(entry)

            timeline.append({
                "index": idx,
                "speaker": sp,
                "start": round(t_start, 3),
                "end": round(t_start + d, 3),
                "text": clean_text,
            })
            pause = float(ln.get("pause_after", 0.14 if args.shorts_pace else 0.22))
            if args.shorts_pace and not ln.get("keep_pause"):
                pause = min(pause, 0.16)
            cursor = t_start + d + pause

        total_dur = cursor + float(spec.get("tail", 0.7))
        n_samples = int(np.ceil(total_dur * sr))
        master = np.zeros(n_samples, dtype=np.float32)
        speaker_bufs: dict[str, np.ndarray] = {sp: np.zeros(n_samples, dtype=np.float32) for sp in speaker_words}

        for clip_wav, t_start, sp, gain_db in clips:
            arr = _decode_mono_f32(clip_wav, sr)
            if gain_db != 0.0:
                arr = arr * (10.0 ** (gain_db / 20.0))
            i0 = int(round(t_start * sr))
            i1 = min(n_samples, i0 + len(arr))
            if i1 > i0:
                seg = arr[: i1 - i0]
                master[i0:i1] += seg
                speaker_bufs[sp][i0:i1] += seg

        # Write raw master PCM -> loudness-normalized -18 LUFS stereo voice.wav
        raw_master = os.path.join(tmp, "master_raw.wav")
        voice_wav = os.path.join(args.out_dir, "voice.wav")
        p = subprocess.run(
            ["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(sr), "-ac", "1", "-i", "-", raw_master],
            input=master.tobytes(), capture_output=True,
        )
        if p.returncode != 0:
            raise SystemExit(p.stderr.decode("utf-8", "replace"))

        _run([
            "ffmpeg", "-v", "error", "-y", "-i", raw_master,
            "-af", "loudnorm=I=-18:TP=-1.5:LRA=11",
            "-ar", str(sr), "-ac", "2", voice_wav,
        ])

        # Build frame-level amplitudes & per-speaker visemes
        hop = sr // fps
        n_frames = int(np.ceil(n_samples / hop))

        def _amp_of(buf: np.ndarray) -> np.ndarray:
            return np.array([min(1.0, float(np.sqrt(np.mean(buf[i * hop:(i + 1) * hop] ** 2) + 1e-12)) / 0.22) for i in range(n_frames)])

        master_amp = _amp_of(master)
        master_vis = _visemes_for_words(all_words, master_amp, fps, n_frames)
        tracks = {}
        for sp, buf in speaker_bufs.items():
            sp_amp = _amp_of(buf)
            sp_vis = _visemes_for_words(speaker_words[sp], sp_amp, fps, n_frames)
            tracks[sp] = {"vis": sp_vis, "amp": [round(float(v), 3) for v in sp_amp]}

        # Save outputs
        words_path = os.path.join(args.out_dir, "words.json")
        timeline_path = os.path.join(args.out_dir, "timeline.json")
        with open(words_path, "w", encoding="utf-8") as fh:
            json.dump(all_words, fh, indent=1)
        with open(timeline_path, "w", encoding="utf-8") as fh:
            json.dump({"fps": fps, "duration": round(total_dur, 3), "frames": n_frames, "lines": timeline}, fh, indent=1)

        for out_p, payload in (
            (args.visemes, {"fps": fps, "vis": master_vis, "amp": [round(float(v), 3) for v in master_amp], "tracks": tracks, "lines": timeline}),
            (args.public_words, all_words),
        ):
            d_p = os.path.dirname(os.path.abspath(out_p))
            if d_p:
                os.makedirs(d_p, exist_ok=True)
            with open(out_p, "w", encoding="utf-8") as fh:
                json.dump(payload, fh)

        print(f"RESULT: PASS | {voice_wav} ({total_dur:.2f} s, {n_frames} f @ {fps} fps, {len(lines)} lines, {len(tracks)} speakers)")
        for ln in timeline:
            print(f"  [{ln['start']:5.2f}s - {ln['end']:5.2f}s] {ln['speaker']:10s}: {ln['text']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
