#!/usr/bin/env bash
# Render reels at final quality on a Linux machine with many cores (written for Ubuntu 22.04/24.04 x86-64; no GPU needed).
#
#   bash tools/cloud_render.sh setup            install Node, Chrome, ffmpeg and the engine packages, then render one test still
#   bash tools/cloud_render.sh sheets [ids]     one contact sheet per reel (a still after every cut) -> out/sheets/<id>.jpg   (minutes)
#   bash tools/cloud_render.sh render [ids]     the finished videos -> out/final/<id>.mp4                                    (hours)
#   bash tools/cloud_render.sh [ids]            same as render
#
# Videos: 1080x1920, H.264, AAC, -14 LUFS. Safe to stop and run again: finished reels are skipped and half-rendered ones
# resume from their last finished 8-second segment.
#
# Settings (environment variables):
#   FPS=60            unique frames per second: 60 (default), 30, 25, or 12.5 (drawings on twos, blended to 25)
#   Q=high|draft      3D resolution: high = 1080x1920 (default), draft = 720x1280 scaled up (about twice as fast)
#   PER=12            browser workers per reel (a 100 s reel has 13 segments, so more than about 12 is wasted)
#   JOBS=             reels rendered at the same time (default: cores / PER, reduced if memory is short: about 2 GB per worker)
#   MAXRATE=          video bitrate ceiling, e.g. 10M (default: 12M at 50/60 fps, 6M otherwise)
#   PIN=auto          give each browser its own CPU core (helps on small machines where browsers outnumber cores)
#   SOFT=swiftshader  draw with the browser's built-in software renderer instead of Mesa's llvmpipe (slower; llvmpipe is the default)
#   REEL_GL="..."     browser flags for a real GPU, e.g. "--use-gl=angle --use-angle=gl-egl" (see tools/gpu_probe.sh)
#   SKIP_SETUP=1      do not install anything
set -euo pipefail
cd "$(dirname "$0")/.."
MODE=render; case "${1:-}" in setup|sheets|render) MODE=$1; shift;; esac
Q=${Q:-high}; FPS=${FPS:-60}; MAXRATE=${MAXRATE:-}
have() { command -v "$1" >/dev/null 2>&1; }

if [ "${SKIP_SETUP:-0}" != 1 ]; then
  SUDO=""; [ "$(id -u)" != 0 ] && SUDO="sudo"
  if ! have ffmpeg || ! have python3 || ! have curl || ! have unzip; then
    $SUDO apt-get update -y && $SUDO apt-get install -y ffmpeg python3 curl ca-certificates unzip
  fi
  # Mesa's software Vulkan driver (llvmpipe): where it is installed the browser draws with it, and it measured about 2.5x faster than the
  # browser's built-in software renderer. Harmless on a machine with a real GPU.
  if [ ! -e /usr/share/vulkan/icd.d/lvp_icd.x86_64.json ] && [ ! -e /usr/share/vulkan/icd.d/lvp_icd.json ] && [ ! -e /usr/share/vulkan/icd.d/lvp_icd.aarch64.json ]; then
    $SUDO apt-get update -y >/dev/null 2>&1; $SUDO apt-get install -y mesa-vulkan-drivers libvulkan1 >/dev/null 2>&1 || echo "note: could not install mesa-vulkan-drivers"
  fi
  if ! have node || [ "$(node -v | cut -c2- | cut -d. -f1)" -lt 20 ]; then
    curl -fsSL https://deb.nodesource.com/setup_22.x | $SUDO -E bash - && $SUDO apt-get install -y nodejs
  fi
  if [ -z "${CHROME_PATH:-}" ] && ! have google-chrome && ! have google-chrome-stable && ! have chromium && ! have chromium-browser; then
    curl -fsSLo /tmp/chrome.deb https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb && $SUDO apt-get install -y /tmp/chrome.deb
  fi
  [ -d engine/node_modules/three ] || (cd engine && npm ci --no-audit --no-fund)
fi
for t in node ffmpeg python3; do have "$t" || { echo "missing: $t"; exit 1; }; done
# software drawing: hand the browser Mesa's llvmpipe driver in place of its built-in one (SOFT=swiftshader keeps the built-in one).
# The browser's Vulkan loader reads VK_DRIVER_FILES first. Not used when REEL_GL asks for a real GPU.
if [ -z "${REEL_GL:-}" ] && [ -z "${VK_DRIVER_FILES:-}" ] && [ "${SOFT:-llvmpipe}" = llvmpipe ]; then
  for f in /usr/share/vulkan/icd.d/lvp_icd.x86_64.json /usr/share/vulkan/icd.d/lvp_icd.aarch64.json /usr/share/vulkan/icd.d/lvp_icd.json; do
    if [ -e "$f" ]; then export VK_DRIVER_FILES="$f"; break; fi
  done
fi

ids=("$@")
[ ${#ids[@]} -eq 0 ] && ids=($(ls engine/src/reel/reels/*.ts | xargs -n1 basename | sed 's/\.ts$//' | grep -v '^_'))
CORES=$(nproc); PER=${PER:-$(( CORES < 12 ? CORES : 12 ))}; JOBS=${JOBS:-$(( CORES / PER ))}; [ "$JOBS" -lt 1 ] && JOBS=1
# memory guard: a worker measured about 1.3 GB at draft quality; allow 2.2 GB each so a full machine does not start swapping
MEM_GB=$(awk '/MemAvailable/ {printf "%d", $2 / 1048576}' /proc/meminfo); MAXW=$(( MEM_GB * 10 / 22 )); [ "$MAXW" -lt 1 ] && MAXW=1
if [ $(( JOBS * PER )) -gt "$MAXW" ]; then JOBS=$(( MAXW / PER )); if [ "$JOBS" -lt 1 ]; then JOBS=1; PER=$MAXW; fi; echo "limited to $(( JOBS * PER )) workers by ${MEM_GB} GB of free memory"; fi
mkdir -p logs out/final out/sheets

# one still first: builds the page bundle once (the parallel jobs reuse it) and proves that Chrome and WebGL work here
node tools/reel_render.mjs "${ids[0]}" --stills 2 --q still > logs/_smoke.log 2>&1 || { echo "smoke test failed, see logs/_smoke.log"; tail -5 logs/_smoke.log; exit 1; }
echo "$(date +%H:%M:%S) set-up ok: $(node -v), $CORES cores, ${MEM_GB} GB free, test still rendered | $(grep -m1 '^graphics:' logs/_smoke.log || echo 'graphics: ?')"
[ "$MODE" = setup ] && exit 0

sheet() {
  id=$1
  if REEL_NO_BUILD=1 node tools/reel_render.mjs "$id" --cuts --cols 5 --tile 324 > "logs/sheet_$id.log" 2>&1 < /dev/null; then
    cp "engine/out/reels/$id/sheet.jpg" "out/sheets/$id.jpg"; echo "$(date +%H:%M:%S) sheet $id  $(grep -c 'warn' "logs/sheet_$id.log" || true) warning(s)"
  else echo "$(date +%H:%M:%S) FAIL  $id (see logs/sheet_$id.log)"; fi
}
one() {
  id=$1; out="out/final/$id.mp4"
  [ -f "$out" ] && { echo "$(date +%H:%M:%S) skip  $id (already there)"; return 0; }
  [ -f "engine/public/reels/$id/cues.json" ] || { echo "$(date +%H:%M:%S) FAIL  $id: no voice data in engine/public/reels/$id"; return 0; }
  if REEL_NO_BUILD=1 node tools/reel_render.mjs "$id" --q "$Q" --fps "$FPS" --workers "$PER" > "logs/$id.log" 2>&1 < /dev/null \
     && { [ -f "engine/public/reels/$id/mix.m4a" ] || [ -f "engine/out/reels/$id/audio.wav" ] || python3 -X utf8 tools/reel_audio.py "$id" >> "logs/$id.log" 2>&1; } \
     && python3 -X utf8 tools/reel_assemble.py "$id" --out "$out" ${MAXRATE:+--maxrate "$MAXRATE"} >> "logs/$id.log" 2>&1; then
    echo "$(date +%H:%M:%S) done  $id  $(tail -1 "logs/$id.log" | cut -d'|' -f3-)"
  else
    echo "$(date +%H:%M:%S) FAIL  $id (see logs/$id.log)"; rm -f "$out"
  fi
}
export -f sheet one; export Q FPS PER MAXRATE
[ -n "${PIN:-}" ] && export REEL_PIN="$PIN"

if [ "$MODE" = sheets ]; then
  SJ=$(( CORES / 2 )); [ "$SJ" -gt "$MAXW" ] && SJ=$MAXW; [ "$SJ" -lt 1 ] && SJ=1
  echo "$(date +%H:%M:%S) contact sheets for ${#ids[@]} reels, $SJ at a time"
  printf '%s\n' "${ids[@]}" | xargs -P "$SJ" -I{} bash -c 'sheet {}'
  echo "$(date +%H:%M:%S) finished: $(ls out/sheets/*.jpg 2>/dev/null | wc -l) sheets in out/sheets/"
  exit 0
fi
echo "$(date +%H:%M:%S) ${#ids[@]} reels | quality $Q, $FPS fps | $CORES cores: $JOBS reel(s) at a time, $PER workers each"
printf '%s\n' "${ids[@]}" | xargs -P "$JOBS" -I{} bash -c 'one {}'
echo "$(date +%H:%M:%S) finished: $(ls out/final/*.mp4 2>/dev/null | wc -l) of ${#ids[@]} reels in out/final/"
