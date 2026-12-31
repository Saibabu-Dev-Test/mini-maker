# English voice per character for the 3D film (edge-tts neural voices) + mouth envelopes for lip sync.
# python3 stories/film/gen_voice.py [scenes=0,1]  -> stories/film/audio/<id>.mp3 + stories/film/audio/lines.json
# lines.json: {id: {who, text, file, dur, env:[0..1 at ENV_HZ]}}; ids n<scene> (narration) and s<scene>_<shot>.
# Needs internet to the edge-tts service; the proxy vars are dropped for it (the sandbox proxy breaks aiohttp auth).
import sys, os, json, subprocess, asyncio, array, math
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'stories/film/audio'); os.makedirs(OUT, exist_ok=True)
ENV_HZ = 50
# voice, pitch, rate, volume per character (distinct timbre for each)
VOICES = {
  'Narrator':     ('en-IN-PrabhatNeural',     '-4Hz',  '-8%',  '+0%'),
  'Bhishma':      ('en-US-ChristopherNeural', '-14Hz', '-14%', '+0%'),   # deep, old
  'Kunti':        ('en-IN-NeerjaNeural',      '-2Hz',  '-6%',  '+0%'),   # mother
  'Yudhishthira': ('en-GB-OliverNeural',      '-4Hz',  '-10%', '+0%'),   # calm
  'Bhima':        ('en-US-GuyNeural',         '-8Hz',  '+6%',  '+20%'),  # loud
  'Arjuna':       ('en-US-BrianNeural',       '+6Hz',  '+4%',  '+0%'),   # young
  'Draupadi':     ('en-US-AriaNeural',        '+0Hz',  '-4%',  '+0%'),
  'Krishna':      ('en-US-AndrewNeural',      '+0Hz',  '-6%',  '+0%'),
  'Duryodhana':   ('en-US-EricNeural',        '-6Hz',  '+0%',  '+10%'),
  'Karna':        ('en-US-SteffanNeural',     '-2Hz',  '-4%',  '+0%'),
  'Shakuni':      ('en-US-RogerNeural',       '-4Hz',  '-6%',  '+0%'),
  'Drona':        ('en-GB-OliverNeural',      '-12Hz', '-12%', '+0%'),
}
DEFAULT = ('en-IN-PrabhatNeural', '+0Hz', '+0%', '+0%')

def env_of(path):
  raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True, check=True).stdout
  a = array.array('h'); a.frombytes(raw); hop = 16000 // ENV_HZ; e = []
  for i in range(0, len(a), hop):
    seg = a[i:i + hop]; e.append(math.sqrt(sum(x * x for x in seg) / max(1, len(seg))) / 32768)
  pk = sorted(e)[int(len(e) * 0.95)] or 1
  return [round(min(1, x / pk), 3) for x in e], len(a) / 16000

async def tts(text, who, path):
  import edge_tts
  v, p, r, vol = VOICES.get(who, DEFAULT)
  for k in range(4):
    try: await edge_tts.Communicate(text, v, pitch=p, rate=r, volume=vol).save(path); return
    except Exception as ex:
      print('  retry', k, who, type(ex).__name__, flush=True); await asyncio.sleep(2 + 3 * k)
  raise RuntimeError('edge-tts failed for ' + who)

def main():
  for k in ['HTTPS_PROXY', 'HTTP_PROXY', 'https_proxy', 'http_proxy', 'ALL_PROXY', 'all_proxy']: os.environ.pop(k, None)
  idx = [int(x) for x in (sys.argv[1] if len(sys.argv) > 1 else '0,1').split(',')]
  plan = json.load(open(os.path.join(ROOT, 'stories/film/plan.json')))
  jf = os.path.join(OUT, 'lines.json'); lines = json.load(open(jf)) if os.path.exists(jf) else {}
  todo = []
  for si in idx:
    s = plan['scenes'][si]; todo.append((f'n{si}', 'Narrator', s['narr_en']))
    for k, sh in enumerate(s['shots']):
      if sh.get('say_en'): todo.append((f's{si}_{k}', sh['who'], sh['say_en']))
  for lid, who, text in todo:
    f = lid + '.mp3'; path = os.path.join(OUT, f)
    if lines.get(lid, {}).get('text') != text or lines[lid].get('voice') != list(VOICES.get(who, DEFAULT)) or not os.path.exists(path):
      asyncio.run(tts(text, who, path))
    env, dur = env_of(path)
    lines[lid] = {'who': who, 'text': text, 'file': f, 'voice': list(VOICES.get(who, DEFAULT)), 'dur': round(dur, 3), 'env': env}
    print(lid, who, round(dur, 2), 's', flush=True)
  json.dump(lines, open(jf, 'w'), ensure_ascii=False, separators=(',', ':'))

if __name__ == '__main__': main()
