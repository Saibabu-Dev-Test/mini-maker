# Render a film page to numbered JPEG frames on disk (resumable: existing frames are skipped), plus a timeline json
# (dur, audio cues, subtitle segments, mouth-open samples) for mux_film.py.
# FILM_PAGE=film3d.html python3 stories/film/record_frames.py [scenes=0,1] [outdir=out/frames_film3d_part1]
import sys, os, json, subprocess, time, base64
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); PORT = os.environ.get('FILM_PORT', '8781'); FPS = 24
idx = [int(x) for x in (sys.argv[1] if len(sys.argv) > 1 else '0,1').split(',')]
PAGE = os.environ.get('FILM_PAGE', 'film3d.html')
odir = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'out', 'frames_film3d_part1'); os.makedirs(odir, exist_ok=True)
srv = subprocess.Popen([sys.executable, os.path.join(ROOT, 'studio/tests/srv.py'), PORT], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
errs = []
try:
  with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 1280, 'height': 720})
    pg.on('console', lambda m: m.type == 'error' and errs.append(m.text)); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(f'http://127.0.0.1:{PORT}/stories/film/' + PAGE); plan = json.load(open(os.path.join(ROOT, 'stories/film/plan.json')))
    pg.wait_for_function('window.FILM&&FILM.ready()', timeout=120000); pg.evaluate('document.fonts.ready')
    r = pg.evaluate('([p,i])=>FILM.build(p,i)', [plan, idx]); dur = r['dur']; n = int(dur * FPS)
    tl = os.path.join(odir, 'timeline.json')
    if not os.path.exists(tl):
      subs = pg.evaluate('()=>[]')  # subtitles = the voice cues (text burnt into frames by the page)
      mouths = [{'t': round(i / 10, 2), 'm': pg.evaluate('t=>FILM.mouths(t)', i / 10)} for i in range(int(dur * 10))]
      json.dump({'dur': dur, 'frames': n, 'fps': FPS, 'cues': r['cues'], 'mouths': mouths}, open(tl, 'w'))
    print('dur', dur, 'frames', n, flush=True); t0 = time.time(); done = 0
    for i in range(n):
      f = os.path.join(odir, f'f{i:05d}.jpg')
      if os.path.exists(f): continue
      d = pg.evaluate('t=>{FILM.frame(t);return document.getElementById("c").toDataURL("image/jpeg",.92)}', i / FPS)
      open(f + '.tmp', 'wb').write(base64.b64decode(d.split(',', 1)[1])); os.replace(f + '.tmp', f); done += 1
      if done % 48 == 0: print('frame', i, 'of', n, round((time.time() - t0) / done, 3), 's/f', flush=True)
    b.close()
finally: srv.terminate()
print('errors', errs); print('ALLDONE', flush=True)
