#!/usr/bin/env bash
# Mix the soundtrack of each reel now and store it next to the reel data as engine/public/reels/<id>/mix.m4a (AAC 192k, -14 LUFS),
# so a render machine needs no Python audio stack: reel_assemble.py copies mix.m4a into the MP4 when out/reels/<id>/audio.wav is absent.
#   tools/reel_premix.sh            every reel that has a voice     |     tools/reel_premix.sh tesla wow
cd "$(dirname "$0")/.."
ids=("$@"); [ ${#ids[@]} -eq 0 ] && ids=($(ls engine/public/reels))
for id in "${ids[@]}"; do
  [ -f "engine/public/reels/$id/cues.json" ] || continue
  python3 -X utf8 tools/reel_audio.py "$id" | tail -1 | cut -c1-150 || { echo "FAIL $id"; continue; }
  ffmpeg -nostdin -v error -y -i "engine/out/reels/$id/audio.wav" -c:a aac -b:a 192k -ar 48000 -ac 2 -movflags +faststart "engine/public/reels/$id/mix.m4a" || echo "FAIL encode $id"
done
