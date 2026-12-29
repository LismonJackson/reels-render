#!/usr/bin/env bash
# Check that this machine can make reels with the fast path, and say exactly what is missing.   usage: tools/reel_doctor.sh [--fix]
cd "$(dirname "$0")/.."
ok=1; say() { printf '%-22s %s\n' "$1" "$2"; }; bad() { say "$1" "MISSING: $2"; ok=0; }
command -v node >/dev/null && say node "$(node -v)" || bad node "install Node 20 or newer"
command -v ffmpeg >/dev/null && say ffmpeg "$(ffmpeg -version | head -1 | cut -d' ' -f3)" || bad ffmpeg "apt-get install ffmpeg"
c=""; for b in "${CHROME_PATH:-}" google-chrome google-chrome-stable chromium chromium-browser; do [ -n "$b" ] && command -v "$b" >/dev/null && { c=$b; break; }; done
[ -n "$c" ] && say chrome "$c" || bad chrome "install Google Chrome or set CHROME_PATH"
if [ -d engine/node_modules/three ] && [ -d engine/node_modules/puppeteer-core ] && [ -d engine/node_modules/esbuild ]; then say "engine packages" ok
elif [ "$1" = "--fix" ]; then (cd engine && npm ci --no-audit --no-fund >/dev/null 2>&1) && say "engine packages" "installed" || bad "engine packages" "cd engine && npm ci"
else bad "engine packages" "cd engine && npm ci   (or run this with --fix)"; fi
py() { python3 -c "import $1" 2>/dev/null; }
miss=""; for m in numpy soundfile kokoro_onnx pocketsphinx PIL; do py $m || miss="$miss $m"; done
if [ -z "$miss" ]; then say "python packages" ok
elif [ "$1" = "--fix" ]; then pip install --break-system-packages -q numpy soundfile kokoro-onnx pocketsphinx pillow >/dev/null 2>&1 && say "python packages" installed || bad "python packages" "pip install numpy soundfile kokoro-onnx pocketsphinx pillow"
else bad "python packages" "pip install --break-system-packages numpy soundfile kokoro-onnx pocketsphinx pillow   (missing:$miss)"; fi
[ -f models/kokoro-v1.0.onnx ] && [ -f models/voices-v1.0.bin ] && say "voice model" ok || say "voice model" "not downloaded yet (reel_voice.py fetches 340 MB from the kokoro-onnx GitHub release on first use)"
[ -f engine/public/fonts/Montserrat.ttf ] && say "caption font" ok || bad "caption font" "engine/public/fonts/Montserrat.ttf"
say "cpu cores" "$(nproc)"
[ $ok = 1 ] && echo "RESULT: PASS" || { echo "RESULT: FAIL"; exit 1; }
