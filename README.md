# ag-cartoon-world-studio 7.1

Narrated cartoon reels made entirely in code: a 2D outlined narrator inside small 3D worlds, with a local neural
voice, word-timed captions, a synthesized score, and a verified 1080x1920 MP4 at the end.

- `SKILL.md` is the workflow. Start there.
- `references/reel-kit.md` is the API for building worlds.
- `reels/` and `engine/src/reel/reels/` hold 30 finished examples (history, physics, space).
- `references/classic-pipeline.md` is the original v6 workflow (downloaded CC0 models, Remotion, Windows PowerShell).

## Quick start (Linux)

```bash
tools/reel_doctor.sh --fix
python3 -X utf8 tools/reel_voice.py reels/tesla/script.txt --out engine/public/reels/tesla
node tools/reel_render.mjs tesla --cuts          # contact sheet: engine/out/reels/tesla/sheet.jpg
tools/reel_make.sh tesla                         # out/tesla.mp4 (draft);  add  --q high --fps 60  for final quality
```

All 30 at final quality on a many-core machine: `tools/package.sh` here, unzip `dist/reels-render-bundle.zip` there, then
`bash tools/cloud_render.sh setup`, `sheets` (check them), `render`.

Needs Node 20+, Google Chrome or Chromium, ffmpeg, Python 3. No GPU. Tested on Ubuntu 24.04. Licence: MIT (see `LICENSE`, `NOTICE.md`).
