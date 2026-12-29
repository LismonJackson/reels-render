#!/usr/bin/env bash
# Background render queue: builds every reel id listed in logs/queue.txt (or $QUEUE; one per line, append as reels get ready),
# one after another, skipping ids whose out/<id>.mp4 already exists. Safe to stop and restart: renders resume.
cd "$(dirname "$0")/.."
Q_FILE="${QUEUE:-logs/queue.txt}"; mkdir -p logs out; touch "$Q_FILE"
while true; do
  did=0
  while read -r id; do
    [ -z "$id" ] && continue
    [ -f "out/$id.mp4" ] && continue
    echo "$(date +%H:%M:%S) start $id" >> logs/queue.log
    if nice -n 12 tools/reel_make.sh "$id" --workers "${WORKERS:-2}" > "logs/$id.log" 2>&1 < /dev/null; then echo "$(date +%H:%M:%S) done  $id" >> logs/queue.log; else echo "$(date +%H:%M:%S) FAIL  $id" >> logs/queue.log; mv -f "out/$id.mp4" "out/$id.failed.mp4" 2>/dev/null; touch "out/$id.mp4.skip"; fi
    did=1
  done < "$Q_FILE"
  [ -f logs/queue.stop ] && break
  [ "$did" = 0 ] && sleep 20
done
