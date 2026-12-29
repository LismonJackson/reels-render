#!/usr/bin/env bash
# Does this machine's graphics card draw the reels, and how fast? Run on a Linux machine with an NVIDIA GPU:
#   bash tools/gpu_probe.sh [reel id]        (default: emu)
# It installs what is missing (as cloud_render.sh does), then renders one second at final quality with each way of reaching the GPU
# and prints the graphics device the browser reported and the frames per second. "llvmpipe" or "SwiftShader" in the device name means
# the processor did the drawing, not the GPU.
set -uo pipefail
cd "$(dirname "$0")/.."
ID=${1:-emu}; mkdir -p logs out/probe
echo "== machine"; nproc; free -g | sed -n 2p
nvidia-smi --query-gpu=name,driver_version,memory.total --format=csv,noheader 2>/dev/null || echo "nvidia-smi: not found"
echo "== NVIDIA graphics libraries"
L=$(ls /usr/lib/x86_64-linux-gnu /usr/lib64 /usr/local/nvidia/lib64 2>/dev/null | grep -E "libEGL_nvidia|libGLX_nvidia|libnvidia-glcore|libnvidia-eglcore|libnvidia-vulkan|libGLESv2_nvidia" | sort -u | tr '\n' ' '); echo "${L:-none found}"
echo "== vendor files"; ls /usr/share/glvnd/egl_vendor.d /etc/glvnd/egl_vendor.d /usr/share/vulkan/icd.d /etc/vulkan/icd.d 2>/dev/null
SUDO=""; [ "$(id -u)" != 0 ] && SUDO="sudo"
$SUDO apt-get update -y >/dev/null 2>&1; $SUDO apt-get install -y libegl1 libgles2 libgl1 libglvnd0 libvulkan1 vulkan-tools >/dev/null 2>&1 || true
# the container runtime does not always add the small files that point the system at NVIDIA's libraries: add them when the libraries are there
if echo "$L" | grep -q libEGL_nvidia && ! ls /usr/share/glvnd/egl_vendor.d/*nvidia* /etc/glvnd/egl_vendor.d/*nvidia* >/dev/null 2>&1; then
  $SUDO mkdir -p /usr/share/glvnd/egl_vendor.d && echo '{"file_format_version":"1.0.0","ICD":{"library_path":"libEGL_nvidia.so.0"}}' | $SUDO tee /usr/share/glvnd/egl_vendor.d/10_nvidia.json >/dev/null && echo "added EGL vendor file"
fi
if echo "$L" | grep -q -E "libGLX_nvidia|libEGL_nvidia" && ! ls /usr/share/vulkan/icd.d/*nvidia* /etc/vulkan/icd.d/*nvidia* >/dev/null 2>&1; then
  lib=libGLX_nvidia.so.0; echo "$L" | grep -q libGLX_nvidia || lib=libEGL_nvidia.so.0
  $SUDO mkdir -p /etc/vulkan/icd.d && echo "{\"file_format_version\":\"1.0.0\",\"ICD\":{\"library_path\":\"$lib\",\"api_version\":\"1.3.0\"}}" | $SUDO tee /etc/vulkan/icd.d/nvidia_icd.json >/dev/null && echo "added Vulkan driver file ($lib)"
fi
vulkaninfo --summary 2>/dev/null | grep -E "deviceName|driverName" | head -6 || true
echo "== set-up"; bash tools/cloud_render.sh setup "$ID" 2>&1 | tail -3
try() {  # try <name> <browser flags...>
  name=$1; shift; rm -rf "engine/out/reels/$ID/seg_high_60"; t0=$(date +%s.%N)
  REEL_GL="$*" REEL_NO_BUILD=1 timeout 600 node tools/reel_render.mjs "$ID" --q high --fps 60 --workers "${W:-1}" --from 8 --to "${TO:-9}" --out "out/probe/gpu_$name.mp4" > "logs/gpu_$name.log" 2>&1; rc=$?
  t1=$(date +%s.%N)
  python3 -c "print(f'$name (workers ${W:-1}): exit $rc, {$t1-$t0:.1f} s wall | ' + '''$(grep -m1 '^graphics:' "logs/gpu_$name.log" | cut -c1-150)''' + ' | ' + '''$(grep -o '[0-9.]* frames/s' "logs/gpu_$name.log" | tail -1)''')"
  [ $rc != 0 ] && tail -3 "logs/gpu_$name.log" | cut -c1-300
}
echo "== one second (60 frames) at 1080x1920 per method"
try egl      --use-gl=angle --use-angle=gl-egl --enable-gpu --disable-gpu-sandbox
try vulkan   --use-gl=angle --use-angle=vulkan --enable-features=Vulkan --enable-gpu --disable-gpu-sandbox
try gl       --use-gl=angle --use-angle=gl --enable-gpu --disable-gpu-sandbox
try software --use-angle=swiftshader --enable-unsafe-swiftshader
echo "== done. Use the fastest method whose device is the NVIDIA card:  REEL_GL=\"<flags>\" PER=<workers> bash tools/cloud_render.sh render"
