"""Final Instagram reel: silent video from reel_render.mjs + soundtrack from reel_audio.py -> one MP4, then verify it.

1080x1920, 25 fps, H.264 High yuv420p, AAC 48 kHz stereo, faststart. A 12.5 fps render (animation on twos) is brought
to 25 fps with blended in-between frames, which reads smoother than plain frame doubling on slow camera moves.

Usage: python -X utf8 tools/reel_assemble.py <id> [--out FILE] [--crf 18] [--no-blend]
"""
import argparse
import json
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, ".."))


def probe(path):
    p = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "stream=codec_name,codec_type,width,height,r_frame_rate,pix_fmt,color_range,color_space,sample_rate,channels:format=duration,size", "-of", "json", path], capture_output=True, text=True, check=True)
    return json.loads(p.stdout)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("id")
    ap.add_argument("--out", default=None)
    ap.add_argument("--crf", type=int, default=18)
    ap.add_argument("--no-blend", action="store_true")
    ap.add_argument("--maxrate", default="", help="video bitrate ceiling, e.g. 8M (default: 6M up to 30 fps, 12M at 50/60 fps)")
    a = ap.parse_args()
    d = os.path.join(ROOT, "engine", "out", "reels", a.id)
    video, audio = os.path.join(d, "video.mp4"), os.path.join(d, "audio.wav")
    premixed = os.path.join(ROOT, "engine", "public", "reels", a.id, "mix.m4a")
    if not os.path.isfile(audio) and os.path.isfile(premixed):
        audio = premixed  # soundtrack mixed earlier with reel_audio.py --premix; copied as it is, no second encode
    for f in (video, audio):
        if not os.path.isfile(f):
            raise SystemExit(f"missing {f}")
    out = a.out or os.path.join(ROOT, "out", f"{a.id}.mp4")
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    num, den = probe(video)["streams"][0]["r_frame_rate"].split("/")
    fps_in = float(num) / float(den)
    vf = []
    fps_out = 25 if fps_in < 24 else int(round(fps_in))   # 12.5 drawings a second are blended up to 25; 25, 30, 50, 60 pass through
    if fps_in < 24:
        vf.append("fps=25" if a.no_blend else "framerate=fps=25:interp_start=0:interp_end=255:scene=100")
    # limited-range BT.709, stated in the file (a full-range or BT.601 input is converted; the usual input already is BT.709)
    vf.append("scale=1080:1920:flags=lanczos:out_range=tv:out_color_matrix=bt709,format=yuv420p,setsar=1")
    maxrate = a.maxrate or ("12M" if fps_out >= 50 else "6M")
    bufsize = f"{2 * float(maxrate.rstrip('Mm')):g}M" if maxrate[-1] in "Mm" else maxrate
    cmd = ["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", video, "-i", audio, "-vf", ",".join(vf), "-map", "0:v:0", "-map", "1:a:0",
           "-c:v", "libx264", "-preset", "medium", "-crf", str(a.crf), "-profile:v", "high", "-level", "4.2", "-pix_fmt", "yuv420p", "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-r", str(fps_out), "-maxrate", maxrate, "-bufsize", bufsize,
           *(["-c:a", "copy"] if audio.endswith(".m4a") else ["-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2"]), "-movflags", "+faststart", "-shortest", out]
    subprocess.run(cmd, check=True)
    info = probe(out)
    v = next(s for s in info["streams"] if s["codec_type"] == "video")
    au = next(s for s in info["streams"] if s["codec_type"] == "audio")
    p = subprocess.run(["ffmpeg", "-nostdin", "-hide_banner", "-nostats", "-i", out, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True)
    I = TP = "?"
    for ln in p.stderr.splitlines():
        s = ln.strip()
        if s.startswith("I:"):
            I = s.split()[1]
        if s.startswith("Peak:"):
            TP = s.split()[1]
    dur = float(info["format"]["duration"])
    rn, rd = v["r_frame_rate"].split("/")
    ok = v["width"] == 1080 and v["height"] == 1920 and v["codec_name"] == "h264" and v["pix_fmt"] == "yuv420p" and v.get("color_range") == "tv" and v.get("color_space") == "bt709" and au["codec_name"] == "aac" and abs(float(rn) / float(rd) - fps_out) < 0.01
    print(f"RESULT: {'PASS' if ok else 'FAIL'} | {out} | {v['width']}x{v['height']} {v['codec_name']} {v['r_frame_rate']} fps {v['pix_fmt']} {v.get('color_range', '?')} {v.get('color_space', '?')} | "
          f"{au['codec_name']} {au['sample_rate']} Hz | {dur:.1f} s | {int(info['format']['size']) / 1e6:.1f} MB | {I} LUFS, peak {TP} dBFS")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
