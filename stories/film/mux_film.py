# Frames + voices + music -> final mp4. python3 stories/film/mux_film.py [framesdir=out/frames_film3d_part1] [out=docs/film/film3d_part1.mp4]
# Voice lines (timeline.json cues) are placed at their exact times; the music bed (gen_music.py) sits ~-18 dB under the
# voices and is ducked further by a sidechain compressor while anyone speaks. English subtitles are burnt in by the page;
# the same lines also go into a soft mov_text track (off by default) and an .srt next to the mp4.
import sys, os, json, subprocess
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); FILM = os.path.join(ROOT, 'stories/film')
fd = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'out', 'frames_film3d_part1')
out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'docs/film/film3d_part1.mp4')
tl = json.load(open(os.path.join(fd, 'timeline.json'))); dur = tl['dur']; cues = tl['cues']
lines = json.load(open(os.path.join(FILM, 'audio/lines.json'))); byfile = {v['file']: v for v in lines.values()}
music = os.path.join(FILM, 'audio/music.mp3')
if not os.path.exists(music): subprocess.run([sys.executable, os.path.join(FILM, 'gen_music.py'), str(int(dur) + 1), music], check=True)
def ts(x): h = int(x // 3600); m = int(x % 3600 // 60); s = x % 60; return f'{h:02d}:{m:02d}:{int(s):02d},{int(round((s - int(s)) * 1000)):03d}'
srt = os.path.splitext(out)[0] + '.en.srt'
with open(srt, 'w') as f:
  for k, c in enumerate(cues):
    L = byfile[os.path.basename(c['file'])]; f.write(f"{k + 1}\n{ts(c['t'])} --> {ts(c['t'] + c['dur'] + 0.3)}\n{c['who']}: {L['text']}\n\n")
args = ['ffmpeg', '-y', '-v', 'error', '-stats', '-framerate', str(tl['fps']), '-i', os.path.join(fd, 'f%05d.jpg'), '-i', music]
for c in cues: args += ['-i', os.path.join(FILM, c['file'])]
fc = []
for k, c in enumerate(cues):
  ms = int(round(c['t'] * 1000)); fc.append(f'[{k + 2}:a]aresample=48000,aformat=channel_layouts=stereo,adelay={ms}|{ms}[v{k}]')
fc.append(''.join(f'[v{k}]' for k in range(len(cues))) + f'amix=inputs={len(cues)}:normalize=0:duration=longest,apad,atrim=0:{dur:.3f},asplit=2[voice][sc]')
fc.append(f'[1:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:{dur:.3f},volume=-15dB[mus]')
fc.append('[mus][sc]sidechaincompress=threshold=0.015:ratio=6:attack=30:release=500:makeup=1[duck]')
fc.append('[voice][duck]amix=inputs=2:normalize=0,alimiter=limit=0.95[a]')
args += ['-i', srt, '-filter_complex', ';'.join(fc), '-map', '0:v', '-map', '[a]', '-map', f'{len(cues) + 2}:s',
         '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-ar', '48000',
         '-c:s', 'mov_text', '-metadata:s:s:0', 'language=eng', '-disposition:s:0', '0', '-t', f'{dur:.3f}', '-movflags', '+faststart', out]
STEM = os.environ.get('MUX_STEM')  # 'music' or 'voice': write only that stem to out (wav) for level checks
if STEM:
  fc[-1] = '[voice]anullsink' if STEM == 'music' else '[duck]anullsink'
  args = [x for x in args[:args.index('-filter_complex')] if True]
  args = args[:args.index(srt) - 1] + ['-filter_complex', ';'.join(fc), '-map', '[duck]' if STEM == 'music' else '[voice]', '-t', f'{dur:.3f}', out]
os.makedirs(os.path.dirname(out), exist_ok=True); subprocess.run(args, check=True); print('wrote', out, srt)
