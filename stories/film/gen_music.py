# Royal / devotional music bed, synthesised here (no samples, no copyrighted music): tanpura drone in D
# (Pa-Sa'-Sa'-Sa cycle with jawari buzz), soft shruti-box pad, slow tabla-like thumps + ticks, a temple bell.
# python3 stories/film/gen_music.py SECONDS [out=stories/film/audio/music.mp3]   (needs numpy at build time only)
import sys, os, subprocess
import numpy as np
SR = 32000
dur = float(sys.argv[1]) if len(sys.argv) > 1 else 60
out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), 'audio', 'music.mp3')
N = int(dur * SR); t = np.arange(N) / SR; mix = np.zeros(N); rng = np.random.default_rng(7)
SA = 146.83
def add(sig, at):
  i = int(at * SR); n = min(len(sig), N - i)
  if n > 0: mix[i:i + n] += sig[:n]
# tanpura: 4 plucks per 4.4 s cycle
def pluck(f, L=4.2, amp=0.22):
  tt = np.arange(int(L * SR)) / SR; s = np.zeros_like(tt)
  for h in range(1, 16):
    jaw = 1 + 0.6 * np.sin(2 * np.pi * 0.35 * tt + h)   # slowly moving buzz (jawari)
    s += (1 / h ** 0.9) * np.exp(-tt * (0.6 + 0.12 * h)) * np.sin(2 * np.pi * f * h * tt * (1 + 0.0007 * h)) * (jaw if h > 3 else 1)
  return amp * s * np.minimum(1, tt / 0.01)
cyc = 4.4; notes = [SA * 0.75, SA, SA, SA / 2]
k = 0
while k * cyc < dur:
  for j, f in enumerate(notes): add(pluck(f), k * cyc + j * cyc / 4)
  k += 1
# shruti pad (Sa + Pa), slow breathing
pad = sum(np.sin(2 * np.pi * f * t + p) * a for f, a, p in [(SA / 2, .5, 0), (SA * 0.75, .3, 1), (SA, .25, 2), (SA * 1.5, .1, 3)])
mix += 0.05 * pad * (0.75 + 0.25 * np.sin(2 * np.pi * 0.11 * t))
# percussion: 8-beat cycle at 66 bpm, very soft
beat = 60 / 66
def thump(f0=85, L=0.6, amp=0.35):
  tt = np.arange(int(L * SR)) / SR; f = f0 * (0.65 + 0.35 * np.exp(-tt * 12)); ph = 2 * np.pi * np.cumsum(f) / SR
  return amp * np.exp(-tt * 6) * np.sin(ph)
def tick(amp=0.08):
  tt = np.arange(int(0.18 * SR)) / SR
  return amp * np.exp(-tt * 30) * (np.sin(2 * np.pi * 1180 * tt) + 0.5 * np.sin(2 * np.pi * 2230 * tt) + 0.3 * rng.standard_normal(len(tt)) * np.exp(-tt * 80))
def bell(L=5, amp=0.12):
  tt = np.arange(int(L * SR)) / SR
  return amp * sum(np.exp(-tt * d) * np.sin(2 * np.pi * SA * 4 * r * tt) / (i + 1) for i, (r, d) in enumerate([(1, .8), (2.76, 1.3), (5.4, 2), (8.93, 3)]))
b = 0
start = 4 * cyc / 4   # percussion enters after the first drone cycle
while start + b * beat < dur:
  at = start + b * beat; pos = b % 8
  if pos in (0, 5): add(thump(), at)
  elif pos == 3: add(thump(110, 0.4, 0.18), at)
  else: add(tick(0.05 if pos % 2 else 0.08), at)
  if b % 32 == 0: add(bell(), at)
  b += 1
# fade in/out + normalise to about -16 dBFS RMS, gentle soft clip
fade = np.minimum(1, np.minimum(t / 3, (dur - t) / 3)); mix *= fade
mix *= (10 ** (-16 / 20)) / (np.sqrt(np.mean(mix ** 2)) + 1e-9); mix = np.tanh(mix * 1.2) / 1.2
# small stereo width: slight delay on the right channel
R = np.concatenate([np.zeros(int(0.012 * SR)), mix])[:N]
pcm = (np.stack([mix, R], 1) * 32767).astype('<i2').tobytes()
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '96k', out], input=pcm, check=True)
print('music', out, dur, 's')
