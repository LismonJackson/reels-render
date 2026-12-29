"""Unified Cross-Platform Studio CLI for AG-Cartoon-World-Studio.

Commands:
  doctor                  Check Node, Python, Pillow, NumPy, FFmpeg, curl, browser, optional Whisper/edge-tts.
  init-workspace <dir>    Create a clean project working copy outside skills/ (never build inside skills/).
  init-world <name>       Scaffold world_bible.md, shot_list.md, RULES.md, hunt/<name>/, and src/worlds/<name>.ts.
  stills <world_id>       PowerShell-safe stills render (writes props JSON, runs Remotion, optional frame check + sbs sheet).
  render <world_id>       Render one silent 1920x1080 25 fps H.264 shot (CRF 17) and verify via ffprobe.
  voice <input>           End-to-end narration prep: script -> edge-tts or audio -> -18 LUFS + words.json + visemes.json.
  sfx-search <query>      Search local bundled CC0 SFX library (auto-discovers AG-Motion-Graphics-Studio/sfx).
"""
import argparse
import glob
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile

SKILL_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
IS_WIN = os.name == "nt"
NPM = "npm.cmd" if IS_WIN else "npm"
NPX = "npx.cmd" if IS_WIN else "npx"

WORKSPACE_ITEMS = ("benchmark", "engine", "examples", "mcp", "references", "tools", "LICENSE")


def _which(name: str) -> str | None:
    return shutil.which(name)


def _find_browser() -> str | None:
    candidates = [
        "chrome", "google-chrome", "chromium", "msedge",
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
    ]
    for c in candidates:
        if os.path.isfile(c):
            return c
        hit = shutil.which(c)
        if hit:
            return hit
    return None


def _find_cc0_sfx_dirs() -> list[str]:
    candidates = [
        os.path.join(SKILL_ROOT, "..", "ag-motion-graphics-studio", "sfx"),
        os.path.join(SKILL_ROOT, "..", "AG-Motion-Graphics-Studio", "sfx"),
        os.path.expanduser("~/.claude/skills/ag-motion-graphics-studio/sfx"),
        os.path.expanduser("~/.gemini/config/skills/AG-Motion-Graphics-Studio/sfx"),
        os.path.join(os.getcwd(), "sfx"),
    ]
    found = []
    for p in candidates:
        ap = os.path.abspath(p)
        if os.path.isdir(ap) and ap not in found:
            found.append(ap)
    return found


def cmd_doctor(_args) -> int:
    checks = []
    for tool in ("node", NPM, "ffmpeg", "ffprobe", "curl"):
        p = _which(tool)
        checks.append((tool, bool(p), p or "NOT FOUND", True))

    browser = _find_browser()
    checks.append(("chrome/edge", bool(browser), browser or "NOT FOUND", True))

    for mod, req in (("PIL", True), ("numpy", True), ("faster_whisper", False), ("edge_tts", False)):
        try:
            __import__(mod)
            checks.append((f"py:{mod}", True, "installed", req))
        except ImportError:
            checks.append((f"py:{mod}", False, "missing (optional)" if not req else "MISSING", req))

    sfx_dirs = _find_cc0_sfx_dirs()
    checks.append(("local-cc0-sfx", bool(sfx_dirs), sfx_dirs[0] if sfx_dirs else "none (use woven-sfx/freesound MCP)", False))

    ok = True
    for name, passed, detail, required in checks:
        tag = "PASS" if passed else ("FAIL" if required else "INFO")
        if required and not passed:
            ok = False
        print(f"{tag:4s} | {name:16s} | {detail}")

    print("RESULT: PASS" if ok else "RESULT: FAIL")
    return 0 if ok else 1


def cmd_init_workspace(args) -> int:
    dst = os.path.abspath(args.target)
    os.makedirs(dst, exist_ok=True)
    copied = 0
    for item in WORKSPACE_ITEMS:
        src_p = os.path.join(SKILL_ROOT, item)
        dst_p = os.path.join(dst, item)
        if not os.path.exists(src_p):
            continue
        if os.path.isdir(src_p):
            shutil.copytree(
                src_p,
                dst_p,
                dirs_exist_ok=True,
                ignore=shutil.ignore_patterns("__pycache__", "*.pyc", "node_modules", "out", "assets", ".cache"),
            )
        else:
            shutil.copy2(src_p, dst_p)
        copied += 1

    for sub in ("hunt", "voice", "work", "out", os.path.join("engine", "public", "assets"), os.path.join("engine", "public", "voice")):
        os.makedirs(os.path.join(dst, sub), exist_ok=True)

    print(f"RESULT: PASS | initialized workspace ({copied} items) -> {dst}")
    print(f"Next: cd \"{dst}\\engine\" ; {NPM} install ; {NPX} tsc --noEmit")
    return 0


def cmd_init_world(args) -> int:
    ws = os.path.abspath(args.workspace)
    slug = re.sub(r"[^a-z0-9_]+", "_", args.name.lower()).strip("_")
    if not slug:
        raise SystemExit("Invalid world name")
    pascal = "".join(part.capitalize() for part in slug.split("_"))
    upper = slug.upper()

    work_dir = os.path.join(ws, "work", slug)
    hunt_dir = os.path.join(ws, "hunt", slug)
    os.makedirs(work_dir, exist_ok=True)
    os.makedirs(hunt_dir, exist_ok=True)

    bible_p = os.path.join(work_dir, "world_bible.md")
    if not os.path.exists(bible_p):
        with open(bible_p, "w", encoding="utf-8") as fh:
            fh.write(
                f"# World Bible — `{slug}`\n\n"
                "1. **Place and era:** ...\n"
                "2. **Time and weather:** ...\n"
                "3. **Mood (one word) and light:** ...\n"
                "4. **What happened here a minute ago (3+ story details):** ...\n"
                "5. **What the hero touches or points at (hero props):** ...\n\n"
                "## Shopping List by Layer (25–40 plain English nouns)\n"
                "- **L1 sky & silhouettes:**\n"
                "- **L2 big structures:**\n"
                "- **L3 midground clusters (15–40 placements):**\n"
                "- **L4 hero zone (1–3 hero props):**\n"
                "- **L5 foreground framing (1–3 edge blockers):**\n"
                "- **L6 ground (1–2 PBR textures + scatter):**\n"
                "- **Atmosphere & practical lights:**\n"
            )

    shots_p = os.path.join(work_dir, "shot_list.md")
    if not os.path.exists(shots_p):
        with open(shots_p, "w", encoding="utf-8") as fh:
            fh.write(
                f"# Shot List — `{slug}`\n\n"
                "| Shot | Time (s) | Frames (25fps) | Narrator Line | On Screen & Hero Action | Camera Move | Sound Event |\n"
                "|---|---|---|---|---|---|---|\n"
                f"| {slug}-s1 | 0.0–6.0 | 150 | \"...\" | ... | slow push-in (40 deg) | ... |\n"
            )

    rules_p = os.path.join(work_dir, "RULES.md")
    if not os.path.exists(rules_p):
        with open(rules_p, "w", encoding="utf-8") as fh:
            fh.write(
                f"# Project Rules & User Notes — `{slug}`\n\n"
                "Every user correction or preference becomes a numbered rule below.\n\n"
                "1. Horizontal 16:9 (1920x1080, 25 fps); 1 m circle around the hero's face remains clear.\n"
                "2. All downloaded models and textures are strictly CC0 (`public/assets/credits.json`).\n"
            )

    world_ts = os.path.join(ws, "engine", "src", "worlds", f"{slug}.ts")
    if not os.path.exists(world_ts) or args.force:
        tpl_path = os.path.join(ws, "engine", "src", "worlds", f"{args.template}.ts")
        if not os.path.isfile(tpl_path):
            raise SystemExit(f"Template world not found: {tpl_path}")
        shutil.copy2(tpl_path, world_ts)
        print(f"scaffolded world code from template '{args.template}' -> {world_ts}")
    else:
        print(f"kept existing world code -> {world_ts} (pass --force to overwrite)")

    print(f"RESULT: PASS | created work/{slug}/, hunt/{slug}/, engine/src/worlds/{slug}.ts")
    print(
        f"Register in engine/src/worlds/index.ts:\n"
        f'  "{slug}-s1": {{ models: {upper}_MODELS, tex: {upper}_TEX, make: (a: WAssets) => make{pascal}(a, 1), frames: 150 }},'
    )
    return 0


def cmd_stills(args) -> int:
    ws = os.path.abspath(args.workspace)
    eng = os.path.join(ws, "engine")
    if not os.path.isdir(eng):
        raise SystemExit(f"Engine directory not found: {eng}")

    times = [float(x.strip()) for x in args.times.split(",") if x.strip()]
    props: dict = {"times": times}
    if args.fast:
        props["post"] = {"dpr": 1}

    out_dir = args.out or os.path.join("out", f"{args.world_id}_stills")
    comp_id = args.world_id if args.world_id.endswith("-stills") else f"{args.world_id}-stills"

    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False, encoding="utf-8") as tf:
        json.dump(props, tf)
        props_path = tf.name

    try:
        cmd = [
            NPX, "remotion", "render", "src/index.ts", comp_id, out_dir,
            "--sequence", "--image-format=jpeg", f"--props={props_path}",
        ]
        print("running:", " ".join(cmd))
        r = subprocess.run(cmd, cwd=eng)
        if r.returncode != 0:
            return r.returncode
    finally:
        if os.path.exists(props_path):
            os.remove(props_path)

    abs_out = out_dir if os.path.isabs(out_dir) else os.path.join(eng, out_dir)
    frames = sorted(glob.glob(os.path.join(abs_out, "*.jpeg")) + glob.glob(os.path.join(abs_out, "*.jpg")))
    if not frames:
        print(f"FAIL | no stills found in {abs_out}")
        return 1

    if not args.no_check:
        chk = os.path.join(ws, "tools", "check_frames.py")
        subprocess.run([sys.executable, "-X", "utf8", chk, *frames, "--preset", args.preset], check=False)

    if args.review:
        sbs = os.path.join(ws, "tools", "sbs_sheet.py")
        rev_out = args.review if os.path.isabs(args.review) else os.path.join(eng, args.review)
        subprocess.run([sys.executable, "-X", "utf8", sbs, rev_out, "--ours", *frames], check=True)

    return 0


def cmd_render(args) -> int:
    ws = os.path.abspath(args.workspace)
    eng = os.path.join(ws, "engine")
    out_mp4 = args.out or os.path.join("out", f"{args.world_id}.mp4")
    props_path = None
    cmd = [
        NPX, "remotion", "render", "src/index.ts", args.world_id, out_mp4,
        "--codec=h264", f"--crf={args.crf}", "--muted",
    ]
    if args.dpr is not None:
        with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False, encoding="utf-8") as tf:
            json.dump({"post": {"dpr": args.dpr}}, tf)
            props_path = tf.name
        cmd.append(f"--props={props_path}")
    print("running:", " ".join(cmd))
    try:
        r = subprocess.run(cmd, cwd=eng)
    finally:
        if props_path and os.path.exists(props_path):
            os.remove(props_path)
    if r.returncode != 0:
        return r.returncode

    abs_mp4 = out_mp4 if os.path.isabs(out_mp4) else os.path.join(eng, out_mp4)
    p = subprocess.run(
        [
            "ffprobe", "-v", "error", "-select_streams", "v:0",
            "-show_entries", "stream=width,height,r_frame_rate,duration",
            "-of", "json", abs_mp4,
        ],
        capture_output=True, text=True,
    )
    if p.returncode == 0:
        st = json.loads(p.stdout)["streams"][0]
        print(f"RESULT: PASS | {abs_mp4} | {st['width']}x{st['height']} @ {st['r_frame_rate']} fps, {float(st.get('duration', 0)):.2f} s")
    return 0


def cmd_voice(args) -> int:
    ws = os.path.abspath(args.workspace)
    out_dir = args.out_dir if os.path.isabs(args.out_dir) else os.path.join(ws, args.out_dir)
    os.makedirs(out_dir, exist_ok=True)
    voice_wav = os.path.join(out_dir, "voice.wav")
    words_json = os.path.join(out_dir, "words.json")
    visemes_json = args.visemes if os.path.isabs(args.visemes) else os.path.join(ws, args.visemes)

    inp = os.path.abspath(args.input)
    if not os.path.isfile(inp):
        raise SystemExit(f"Input file not found: {inp}")

    if inp.lower().endswith(".txt") or args.tts:
        chk = os.path.join(ws, "tools", "check_script.py")
        if os.path.isfile(chk):
            rc = subprocess.run([sys.executable, "-X", "utf8", chk, inp]).returncode
            if rc != 0:
                return rc
        try:
            import asyncio
            import edge_tts
        except ImportError as exc:
            raise SystemExit("edge-tts is not installed (`pip install edge-tts`), or pass a recorded .wav/.mp3") from exc

        with open(inp, encoding="utf-8") as fh:
            text = " ".join(fh.read().split())
        raw_mp3 = os.path.join(out_dir, "voice_raw.mp3")
        word_events = []

        async def _synth():
            comm = edge_tts.Communicate(text, args.tts_voice, boundary="WordBoundary")
            with open(raw_mp3, "wb") as out_f:
                async for chunk in comm.stream():
                    if chunk["type"] == "audio":
                        out_f.write(chunk["data"])
                    elif chunk["type"] == "WordBoundary":
                        start = chunk["offset"] / 1e7
                        dur_s = chunk["duration"] / 1e7
                        word_events.append({"word": chunk["text"], "start": round(start, 3), "end": round(start + dur_s, 3)})

        asyncio.run(_synth())
        subprocess.run(
            ["ffmpeg", "-v", "error", "-y", "-i", raw_mp3, "-af", "loudnorm=I=-18:TP=-1.5:LRA=11", "-ar", "48000", "-ac", "2", voice_wav],
            check=True,
        )
        with open(words_json, "w", encoding="utf-8") as fh:
            json.dump(word_events, fh, indent=1)
        print(f"synthesized voice -> {voice_wav} ({len(word_events)} words)")
    else:
        subprocess.run(
            ["ffmpeg", "-v", "error", "-y", "-i", inp, "-af", "loudnorm=I=-18:TP=-1.5:LRA=11", "-ar", "48000", "-ac", "2", voice_wav],
            check=True,
        )
        if args.words:
            shutil.copy2(args.words, words_json)
        else:
            try:
                from faster_whisper import WhisperModel
            except ImportError as exc:
                raise SystemExit("Pass --words <words.json> or install faster-whisper (`pip install faster-whisper`)") from exc
            model = WhisperModel(args.whisper_model, device="auto", compute_type="int8")
            segs, _ = model.transcribe(voice_wav, word_timestamps=True)
            words = []
            for seg in segs:
                for w in (seg.words or []):
                    words.append({"word": w.word.strip(), "start": round(float(w.start), 3), "end": round(float(w.end), 3)})
            with open(words_json, "w", encoding="utf-8") as fh:
                json.dump(words, fh, indent=1)
            print(f"transcribed {len(words)} words -> {words_json}")

    vis_py = os.path.join(ws, "tools", "visemes.py")
    r = subprocess.run([sys.executable, "-X", "utf8", vis_py, voice_wav, words_json, visemes_json, "--fps", str(args.fps)])
    return r.returncode


def cmd_sfx_search(args) -> int:
    q = args.query.lower().split()
    dirs = _find_cc0_sfx_dirs()
    hits = []
    for d in dirs:
        for root, _, files in os.walk(d):
            for f in files:
                if not f.lower().endswith((".wav", ".mp3", ".ogg", ".flac")):
                    continue
                low = os.path.join(root, f).lower()
                if all(tok in low for tok in q):
                    hits.append(os.path.join(root, f))
    for h in hits[:25]:
        print(h)
    if not hits:
        print(f"No local CC0 SFX matched '{args.query}'. Use `woven-sfx` (zero-key) or `freesound` MCP to pull CC0 SFX.")
    else:
        print(f"Found {len(hits)} local CC0 SFX match(es).")
    return 0


def main() -> int:
    ap = argparse.ArgumentParser(description="AG-Cartoon-World-Studio unified CLI")
    sub = ap.add_subparsers(dest="cmd", required=True)

    p_doc = sub.add_parser("doctor", help="Verify local dependencies")
    p_doc.set_defaults(func=cmd_doctor)

    p_iw = sub.add_parser("init-workspace", help="Initialize clean working copy outside skills/")
    p_iw.add_argument("target", help="Target workspace directory")
    p_iw.set_defaults(func=cmd_init_workspace)

    p_nw = sub.add_parser("init-world", help="Scaffold a new location world + bible + shot list + RULES.md")
    p_nw.add_argument("name", help="Location slug (e.g. mars_base, medieval_market)")
    p_nw.add_argument("--template", choices=("neon", "harbor", "rome", "jungle", "general"), default="neon")
    p_nw.add_argument("--workspace", default=".")
    p_nw.add_argument("--force", action="store_true")
    p_nw.set_defaults(func=cmd_init_world)

    p_st = sub.add_parser("stills", help="Render test stills (PowerShell-safe) + optional metrics & review sheet")
    p_st.add_argument("world_id", help="Registered world/shot id (e.g. neon, harbor-s1)")
    p_st.add_argument("--times", default="0.5,3,6", help="Comma-separated sample times in seconds")
    p_st.add_argument("--out", default="", help="Output directory relative to engine/ or absolute")
    p_st.add_argument("--fast", action="store_true", help="Render at dpr=1 for fast layout checks")
    p_st.add_argument("--preset", choices=("auto", "day", "night", "sunset"), default="auto")
    p_st.add_argument("--no-check", action="store_true", help="Skip check_frames.py")
    p_st.add_argument("--review", default="", help="Also write side-by-side benchmark review sheet to this path")
    p_st.add_argument("--workspace", default=".")
    p_st.set_defaults(func=cmd_stills)

    p_rd = sub.add_parser("render", help="Render one silent 1920x1080 25fps shot MP4")
    p_rd.add_argument("world_id", help="Registered world/shot id")
    p_rd.add_argument("--out", default="", help="Output MP4 path relative to engine/ or absolute")
    p_rd.add_argument("--crf", type=int, default=17)
    p_rd.add_argument("--dpr", type=float, default=None, help="Override SSAA dpr (default 2; use 1 for 4x faster 1080p MSAA)")
    p_rd.add_argument("--workspace", default=".")
    p_rd.set_defaults(func=cmd_render)

    p_vo = sub.add_parser("voice", help="Prepare narration WAV + words.json + engine/public/voice/visemes.json")
    p_vo.add_argument("input", help="Narration .txt (uses edge-tts) or recorded .wav/.mp3")
    p_vo.add_argument("--words", default="", help="Existing words.json (optional if using faster-whisper or .txt)")
    p_vo.add_argument("--out-dir", default="voice")
    p_vo.add_argument("--visemes", default=os.path.join("engine", "public", "voice", "visemes.json"))
    p_vo.add_argument("--fps", type=int, default=25)
    p_vo.add_argument("--tts", action="store_true")
    p_vo.add_argument("--tts-voice", default="en-US-GuyNeural")
    p_vo.add_argument("--whisper-model", default="base")
    p_vo.add_argument("--workspace", default=".")
    p_vo.set_defaults(func=cmd_voice)

    p_sfx = sub.add_parser("sfx-search", help="Search local bundled CC0 SFX")
    p_sfx.add_argument("query", help="Keywords to search")
    p_sfx.set_defaults(func=cmd_sfx_search)

    args = ap.parse_args()
    return args.func(args)


if __name__ == "__main__":
    sys.exit(main())
