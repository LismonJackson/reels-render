#!/usr/bin/env bash
# One reel end to end: video (resumable), soundtrack, final MP4.  usage: tools/reel_make.sh <id> [render options...]
set -euo pipefail
cd "$(dirname "$0")/.."
id="$1"; shift || true
node tools/reel_render.mjs "$id" "$@"
python3 -X utf8 tools/reel_audio.py "$id"
python3 -X utf8 tools/reel_assemble.py "$id"
