# Mini Maker · adds an English voice-over to a guide video made by make_guide.py / make_edit3d.py.
# Owner 2026-12-27: 3D edit video "with voice". Each caption of REC_DIR/captions.json is spoken (Piper TTS, offline,
# voice en_US-lessac-medium) and placed at the caption's video time; a line longer than the gap to the next caption is
# sped up (≤1.3×, pitch kept); then the audio is muxed into the mp4 (AAC 96 kb/s, video stream copied).
#   pip install piper-tts ; voice files: huggingface.co/rhasspy/piper-voices en/en_US/lessac/medium (.onnx + .onnx.json)
#   python3 guide/tools/voice_guide.py REC_DIR guide/edit3d_1080p.mp4 VOICE.onnx
import json, os, re, subprocess, sys

REC, MP4, VOICE = sys.argv[1], sys.argv[2], sys.argv[3]
W = os.path.join(REC, "voice"); os.makedirs(W, exist_ok=True)
caps = json.load(open(os.path.join(REC, "captions.json")))
dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", MP4]).decode())

SAY = [("＋ Add", "Add"), ("＋", "plus "), ("→", ", then "), ("▶ Play", "Play"), ("▶", "Play"), ("❚❚", "Pause"), ("⟲", "Replay"),
       ("− / +", "minus and plus"), ("3/4", "three quarter"), ("3D", "3 D"), ("2D", "2 D"), ("720p", "7 20 P"), ("…", "."),
       ("“", ""), ("”", ""), ("&", "and")]
def speak_text(t):
    for a, b in SAY: t = t.replace(a, b)
    t = re.sub(r"[^\w\s.,!?'’:;()-]", " ", t)          # emoji / icons
    return re.sub(r"\s+", " ", t).strip()

def length(f):
    return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).decode())

parts = []
for i, c in enumerate(caps):
    t0 = c["t"] + 0.15
    nxt = caps[i + 1]["t"] if i + 1 < len(caps) else dur
    room = max(0.8, nxt - t0 - 0.1)
    raw = os.path.join(W, "v%02d.wav" % i)
    subprocess.run([sys.executable, "-m", "piper", "-m", VOICE, "-f", raw], input=speak_text(c["en"]).encode(), check=True,
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    L = length(raw); sp = min(1.3, max(1.0, L / room))
    out = os.path.join(W, "s%02d.wav" % i)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", raw, "-af", "atempo=%.3f,aresample=48000" % sp, "-ac", "1", out], check=True)
    parts.append((t0, out, L / sp, room))
    print("%5.1f s  %4.1f s / room %4.1f s  ×%.2f  %s" % (t0, L / sp, room, sp, c["en"][:60]))

# one track: every line delayed to its time, mixed (lines never overlap after the speed-up, except the rare >1.3× case)
args = ["ffmpeg", "-loglevel", "error", "-y"]
for _, f, _, _ in parts: args += ["-i", f]
fc = "".join("[%d]adelay=%d|%d[a%d];" % (i, int(t * 1000), int(t * 1000), i) for i, (t, _, _, _) in enumerate(parts))
fc += "".join("[a%d]" % i for i in range(len(parts))) + "amix=inputs=%d:normalize=0,apad,atrim=0:%.3f,loudnorm=I=-16:TP=-1.5[out]" % (len(parts), dur)
track = os.path.join(W, "voice.m4a")
subprocess.run(args + ["-filter_complex", fc, "-map", "[out]", "-c:a", "aac", "-b:a", "96k", "-ar", "48000", track], check=True)
tmp = MP4 + ".tmp.mp4"
subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", MP4, "-i", track, "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-c:a", "copy",
                "-movflags", "+faststart", "-shortest", tmp], check=True)
os.replace(tmp, MP4)
over = [p for p in parts if p[2] > p[3] + 0.05]
print("OUT", MP4, os.path.getsize(MP4), "bytes;", len(parts), "lines;", len(over), "longer than their gap")
