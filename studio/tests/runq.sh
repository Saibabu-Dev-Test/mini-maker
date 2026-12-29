#!/bin/bash
# v132e: export the car film in 8 parts (each under the 20-min job limit). usage: runq.sh 2 3
cd /workspace/work/mf
export LD_LIBRARY_PATH=/workspace/work/libs/root/usr/lib/aarch64-linux-gnu
for k in "$@"; do
  MM_TIPS=0 MM_TTS_LOCAL=1 MM_MOBILE=1 MM_UA=android MM_DUMP=/tmp/q$k.json timeout 580 python3 studio/tests/run.py index.html studio/tests/t73q$k.js /tmp/q$k.png 1280 720 560000 > /tmp/q$k.log 2>&1
  python3 -c "
import json,base64
d=json.load(open('/tmp/q$k.json')); open('/tmp/q$k.mp4','wb').write(base64.b64decode(d['mp4']))" && rm -f /tmp/q$k.json && echo "q$k ok $(ffprobe -v error -show_entries format=duration -of csv=p=0 /tmp/q$k.mp4)" || echo "q$k FAIL"
done
