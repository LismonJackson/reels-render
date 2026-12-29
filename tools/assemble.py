"""Join rendered silent shots (cuts or cross-dissolves) and mix voice, word-synced SFX, ambience, and optional music.

edit.json:
  {"shots": ["out/shot01.mp4", "out/shot02.mp4"],
   "transitions": [{"type": "dissolve", "dur": 0.4}],              # optional per-cut xfade (default hard cut)
   "voice": "voice/voice.wav",
   "words": "voice/words.json",                                    # optional: enables "at_word" SFX timing!
   "sfx": [{"t": 3.4, "file": "sfx/door_slam.wav", "gain_db": -6},
           {"at_word": "freeze", "offset": -0.05, "file": "sfx/impact.ogg", "gain_db": -8}],
   "ambience": {"file": "sfx/wind.wav", "gain_db": -24},
   "music": {"file": "music/score.wav", "gain_db": -20,
             "mute_windows": [{"start": 16.5, "end": 18.2}]},      # optional punchline drop-outs!
   "tail": 0.9,
   "target_lufs": -15}

Usage: python -X utf8 tools/assemble.py edit.json final.mp4
"""
import argparse
import json
import os
import re
import subprocess
import sys
import tempfile


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode != 0:
        print(r.stderr[-3000:], file=sys.stderr)
        sys.exit(r.returncode)
    return r


def dur(path: str) -> float:
    r = run([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "default=nw=1:nk=1", path,
    ])
    return float(r.stdout.strip())


def _concat_line(path: str) -> str:
    p = os.path.abspath(path).replace("\\", "/").replace("'", "'\\''")
    return f"file '{p}'\n"


def _require_file(path: str, label: str) -> str:
    if not os.path.isfile(path):
        raise SystemExit(f"Missing {label} file: {path}")
    return path


def _resolve_sfx_time(entry: dict, words: list[dict]) -> float:
    if "t" in entry:
        return float(entry["t"])
    target = str(entry.get("at_word", "")).strip().lower()
    occ = int(entry.get("occurrence", 1))
    offset = float(entry.get("offset", 0.0))
    if not target or not words:
        raise SystemExit(f"SFX entry requires 't' or valid 'at_word' with edit.json 'words': {entry}")
    seen = 0
    for w in words:
        tok = re.sub(r"[^a-z0-9']+", "", str(w.get("word", w.get("w", ""))).lower())
        if tok == re.sub(r"[^a-z0-9']+", "", target):
            seen += 1
            if seen == occ:
                return max(0.0, float(w.get("start", w.get("s", 0.0))) + offset)
    raise SystemExit(f"at_word '{target}' (occurrence {occ}) not found in words.json")


def main() -> int:
    ap = argparse.ArgumentParser(description="Assemble shots + mixed audio into final MP4 (-15 LUFS).")
    ap.add_argument("edit_json", help="Path to edit.json")
    ap.add_argument("out_mp4", help="Output MP4 path")
    args = ap.parse_args()

    with open(args.edit_json, encoding="utf-8") as fh:
        edit = json.load(fh)

    shots = edit.get("shots", [])
    if not shots:
        raise SystemExit("edit.json has no shots")
    for s in shots:
        _require_file(s, "shot")
    voice_path = _require_file(edit["voice"], "voice")

    words = []
    if edit.get("words"):
        with open(_require_file(edit["words"], "words"), encoding="utf-8") as fh:
            raw_w = json.load(fh)
            words = raw_w if isinstance(raw_w, list) else raw_w.get("words", [])

    out_dir = os.path.dirname(os.path.abspath(args.out_mp4))
    if out_dir:
        os.makedirs(out_dir, exist_ok=True)

    target_lufs = float(edit.get("target_lufs", -14.5))
    transitions = edit.get("transitions", [])
    use_xfade = len(shots) > 1 and any(tr.get("type") == "dissolve" and float(tr.get("dur", 0)) > 0 for tr in transitions)

    with tempfile.TemporaryDirectory(prefix="ag_cw_assemble_") as tmp:
        video = os.path.join(tmp, "video.mp4")
        if use_xfade:
            v_in = []
            for s in shots:
                v_in += ["-i", s]
            durs = [dur(s) for s in shots]
            v_filt = []
            prev = "[0:v]"
            acc = durs[0]
            for i in range(1, len(shots)):
                tr = transitions[i - 1] if i - 1 < len(transitions) else {}
                td = float(tr.get("dur", 0.0)) if tr.get("type") == "dissolve" else 0.01
                offset = max(0.0, acc - td)
                out_lbl = f"[vx{i}]"
                v_filt.append(f"{prev}[{i}:v]xfade=transition=fade:duration={td:.3f}:offset={offset:.3f}{out_lbl}")
                prev = out_lbl
                acc = offset + durs[i]
            run([
                "ffmpeg", "-v", "error", "-y", *v_in,
                "-filter_complex", ";".join(v_filt), "-map", prev,
                "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p", video,
            ])
        else:
            lst = os.path.join(tmp, "list.txt")
            with open(lst, "w", encoding="utf-8") as fh:
                for s in shots:
                    fh.write(_concat_line(s))
            run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", video])

        length = min(dur(video), dur(voice_path) + float(edit.get("tail", 1.0)))

        inputs = ["-i", voice_path]
        # Split voice into 4 keys: main [v], SFX duck [vkey_fx], Ambience swell duck [vkey_amb], and deep BGM duck [vkey_bgm]
        filt = ["[0:a]aformat=sample_rates=48000:channel_layouts=stereo,asplit=4[v][vkey_fx][vkey_amb][vkey_bgm]"]
        sfx_mix = []
        amb_mix = []
        bgm_mix = []
        n = 1

        for e in edit.get("sfx", []):
            _require_file(e["file"], "sfx")
            t_sec = _resolve_sfx_time(e, words)
            inputs += ["-i", e["file"]]
            ms = max(0, int(round(t_sec * 1000)))
            gain = float(e.get("gain_db", -8))
            pan = float(e.get("pan", 0.0))
            carve = ",equalizer=f=2500:t=q:w=1.0:g=-2.5" if e.get("carve_vocal") else ""
            pan_f = ""
            if abs(pan) > 0.01:
                p_clamped = max(-0.85, min(0.85, pan))
                l_g = max(0.15, 1.0 - max(0.0, p_clamped))
                r_g = max(0.15, 1.0 + min(0.0, p_clamped))
                pan_f = f",pan=stereo|c0={l_g:.3f}*c0|c1={r_g:.3f}*c1"
            filt.append(
                f"[{n}:a]aformat=sample_rates=48000:channel_layouts=stereo{carve}{pan_f},"
                f"afade=t=in:d=0.012,volume={gain}dB,adelay={ms}|{ms}[s{n}]"
            )
            sfx_mix.append(f"[s{n}]")
            n += 1

        # v5.0 Dedicated Continuous Environmental Ambience Bus (band-limited + gentle voice duck so it swells in pauses!)
        amb = edit.get("ambience")
        if amb:
            _require_file(amb["file"], "ambience")
            inputs += ["-stream_loop", "-1", "-i", amb["file"]]
            gain = float(amb.get("gain_db", -22))
            filt.append(
                f"[{n}:a]aformat=sample_rates=48000:channel_layouts=stereo,"
                f"highpass=f=160,lowpass=f=6800,volume={gain}dB[amb_raw]"
            )
            filt.append("[amb_raw][vkey_amb]sidechaincompress=threshold=0.028:ratio=2.4:attack=35:release=360:makeup=1[amb_duck]")
            amb_mix.append("[amb_duck]")
            n += 1

        # v5.0 ALWAYS-DUCKED BACKGROUND MUSIC (vocal-pocket mid-scoop @ 2.3 kHz + reference 20ms/280ms asymmetric sidechain!)
        mus = edit.get("music")
        if mus:
            mus_file = mus.get("file")
            if not mus_file and mus.get("mood"):
                mcp_py = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "mcp", "ag_music_mcp.py")
                r_m = run([sys.executable, "-X", "utf8", mcp_py, "--cli", "pick", "--mood", mus["mood"], "--out", "music"])
                mus_file = json.loads(r_m.stdout)["localPath"]
            _require_file(mus_file, "music")
            inputs += ["-stream_loop", "-1", "-i", mus_file]
            gain = float(mus.get("gain_db", -16))
            fade_out_s = max(0.0, length - 0.85)
            chain = (
                f"[{n}:a]aformat=sample_rates=48000:channel_layouts=stereo,"
                f"highpass=f=85,equalizer=f=2300:t=q:w=0.9:g=-3.5,lowpass=f=12500,"
                f"volume={gain}dB,afade=t=in:st=0:d=0.35,afade=t=out:st={fade_out_s:.3f}:d=0.80"
            )
            for mw in mus.get("mute_windows", []):
                s0, s1 = float(mw["start"]), float(mw["end"])
                drop_vol = float(mw.get("level", 0.04))
                chain += f",volume=enable='between(t,{s0:.3f},{s1:.3f})':volume={drop_vol:.3f}"
            filt.append(f"{chain}[bgm_raw]")
            # Reference-matched broadcast ducking: fast 20ms attack cuts cleanly under speech, smooth 280ms musical release!
            filt.append("[bgm_raw][vkey_bgm]sidechaincompress=threshold=0.024:ratio=6.0:attack=20:release=280:knee=4:makeup=1[bgm_duck]")
            bgm_mix.append("[bgm_duck]")
            n += 1

        # Master glue + reference-matched -14.5 LUFS / -1.8 dBTP / tight LRA broadcast mastering
        ln = f"acompressor=threshold=-14dB:ratio=2.0:attack=10:release=120:knee=3,loudnorm=I={target_lufs}:TP=-1.8:LRA=3.0:print_format=summary"
        buses = ["[v]"]
        if sfx_mix:
            filt.append(f"{''.join(sfx_mix)}amix=inputs={len(sfx_mix)}:normalize=0[fx]")
            filt.append("[fx][vkey_fx]sidechaincompress=threshold=0.038:ratio=3.0:attack=16:release=200:makeup=1[fxd]")
            buses.append("[fxd]")
        buses.extend(amb_mix)
        buses.extend(bgm_mix)
        if len(buses) > 1:
            filt.append(f"{''.join(buses)}amix=inputs={len(buses)}:normalize=0,{ln}[a]")
        else:
            filt.append(f"[v]{ln}[a]")

        audio = os.path.join(tmp, "mix.wav")
        mix_res = run([
            "ffmpeg", "-v", "info", "-y", *inputs,
            "-filter_complex", ";".join(filt),
            "-map", "[a]", "-t", f"{length:.3f}", "-ar", "48000", "-ac", "2", audio,
        ])

        run([
            "ffmpeg", "-v", "error", "-y", "-i", video, "-i", audio,
            "-map", "0:v", "-map", "1:a", "-c:v", "copy",
            "-c:a", "aac", "-b:a", "192k", "-t", f"{length:.3f}",
            "-movflags", "+faststart", args.out_mp4,
        ])

        out_i = re.search(r"Output Integrated:\s*([-\d.]+)\s*LUFS", mix_res.stderr)
        out_tp = re.search(r"Output True Peak:\s*([-\d.]+)\s*dBTP", mix_res.stderr)
        stats = ""
        if out_i or out_tp:
            stats = f" | I={out_i.group(1) if out_i else '?'} LUFS, TP={out_tp.group(1) if out_tp else '?'} dBTP"
        print(f"RESULT: PASS | {args.out_mp4}: {length:.2f} s ({len(shots)} shots, {len(edit.get('sfx', []))} sfx){stats}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
