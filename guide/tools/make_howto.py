# Mini Maker · builds docs/howto/howto_film.mp4 (+ poster.jpg, chapters.json) "How this film was made" from:
#   - the app recordings of record_howto.py (runs tools / keys2d / three / artrig, each REC_ROOT/<run>/)
#   - code cards (real snippets read from the repo files at build time, drawn by Chromium) with the voice-over
#   - the finished Driver & Billionaire film (howto_prep_film.py: the app's own Make Film export) and docs/film/film3d_part1.mp4
#   python3 guide/tools/make_howto.py REC_ROOT [crf]          (run from the repo root)
# Every piece: 1920x1080 24 fps H.264 + AAC 48 kHz stereo; chapter bar on top (75 px), picture 1920x865, caption bar (140 px).
# Pacing of app recordings = make_3dedit.py (v129): each voice line at 1x, the quiet stretch after it squeezed (never Keep parts).
import asyncio, json, os, sys, subprocess, html, base64, bisect, wave, re
import numpy as np
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(__file__))
from howto_text import T, voice_file

REC = sys.argv[1]; CRF = sys.argv[2] if len(sys.argv) > 2 else "26"
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUTD = os.path.join(ROOT, "docs/howto"); os.makedirs(OUTD, exist_ok=True)
WORK = os.path.join(REC, "comp"); os.makedirs(WORK, exist_ok=True)
FILM = os.environ.get("MM_FILM", os.path.join(REC, "driver_film.mp4"))
FILM3D = os.path.join(ROOT, "docs/film/film3d_part1.mp4")
FONT = "data:font/woff2;base64," + base64.b64encode(open(os.path.join(ROOT, "fonts/NotoSansTelugu.woff2"), "rb").read()).decode()
CHAP = [("intro", "🎬 The finished film"), ("tools", "🧰 Tools used"), ("timeline", "⏱ Timeline"), ("keys", "◆ Keys"),
        ("2d", "🖼 The 2D way"), ("3d", "🧊 The 3D way"), ("artrig", "🦴 The Art Rig way"), ("export", "⬇ Export & tips")]
CK = [c[0] for c in CHAP]
def wavdur(k):
    with wave.open(voice_file(k)) as w: return w.getnframes() / w.getframerate()

# ------------------------------------------------------------------ real code snippets (read from the repo now)
def src(path): return open(os.path.join(ROOT, path), encoding="utf-8").read()
MF = src("makefilm.js")
def grab(pat, text=MF, n=1):
    i = text.find(pat)
    if i < 0: raise SystemExit("snippet not found: " + pat)
    a = text.rfind("\n", 0, i) + 1; b = a
    for _ in range(n): b = text.find("\n", b + 1)
    return text[a:b].strip("\n")
def lineno(pat, path="makefilm.js"): return src(path)[: src(path).find(pat)].count("\n") + 1
def nlines(path): return src(path).count("\n")
def brk(s):   # long one-line JS: a new line after each "; " outside ( ) for reading (the code itself is unchanged)
    out, d = [], 0
    for i, ch in enumerate(s):
        out.append(ch)
        if ch == "(": d += 1
        elif ch == ")": d = max(0, d - 1)
        elif ch == ";" and d == 0 and s[i + 1:i + 2] == " ": out.append("\n   ")
    return "".join(out)
FILES = [("makefilm.js", "Make Film screen: story → timeline → frames → music → MP4"),
         ("tts.js", "Piper voices, offline in the phone (ONNX)"), ("ttsvoices.js", "60 languages / 144 voice models"),
         ("art/rig2/artrig2.js", "Art Rig 2: bones, joints, faces (sad / smile / talk)"), ("art/rig2/cast.js", "33 characters (Meera, Man, Grandpa …)"),
         ("studio/lib/mp4.js", "MP4 muxer (H.264 + AAC)"), ("stories/film/own/driver_billionaire_te.txt", "the story itself (Telugu)")]
def filelist():
    rows = "".join('<tr><td class="f">%s</td><td class="n">%d lines · %d KB</td><td>%s</td></tr>' % (html.escape(f), nlines(f), os.path.getsize(os.path.join(ROOT, f)) // 1024, html.escape(d)) for f, d in FILES)
    return '<h2>The code behind it</h2><table>%s</table>' % rows
def code(title, parts):
    out = '<h2>%s</h2>' % html.escape(title)
    for part in parts:
        path, pat, n, hl = part[:4]
        s = grab(pat, src(path), n)
        if len(part) > 4:   # only a fragment of a long line: from pat, part[4] characters (marked with …)
            i = s.find(pat); s = "… " + s[i:i + part[4]].rstrip() + " …"
        s = brk(s) if len(s) > 160 else s
        body = html.escape(s)
        for h in hl: body = body.replace(html.escape(h), '<mark>%s</mark>' % html.escape(h))
        out += '<div class="fn">%s · line %d</div><pre>%s</pre>' % (html.escape(path), lineno(pat, path), body)
    return out
CARD_STORY = code("Story syntax → scenes (makefilm.js parseOwn)", [
    ("makefilm.js", "mm = String(title", 1, ["@(car|కారు)(-stop|-ఆగింది)?", "pl = \"car\"", "stp = !!mm[2]"]),
    ("makefilm.js", "var EMO = ", 1, ["\"Sad\"", "\"Happy\""])])
CARD_TIME = code("Timeline: voice length drives each shot (makefilm.js timeline)", [
    ("makefilm.js", "var A = sh.who ? actors[sh.who] : null, v = sh.text", 1, ["Math.max(2.4, v.r.dur + 0.9)"]),
    ("makefilm.js", "if (A) { A.play(lt, ACT", 1, ["A.say(lt + 0.35, sh.text, v.r.dur)"]),
    ("makefilm.js", "var op = A.pose; A.pose", 1, ["P.face.talk = a > 0.05"])])
CARD_KEYS = code("Keys per shot: action, face, camera (makefilm.js)", [
    ("makefilm.js", "cur.shots.push({ who: who", 1, ["action: cur.shots.length ? \"\" : \"Hi\"", "camera: [\"push_in\", \"\", \"pull_out\", \"\"]", "shot: [\"mid\", \"full\", \"mid\", \"wide\"]"], 270),
    ("makefilm.js", "var EXPR = ", 1, ["Sad: \"sad\""]),
    ("makefilm.js", "if (sh.camera === \"push_in\")", 1, ["zz * (1 + 0.12 * f)"])])
CARD_CAR = code("The car is keyed by the clock (makefilm.js)", [
    ("makefilm.js", "var o2 = (t * 520) % 340", 1, ["(t * 520) % 340"], 120),
    ("makefilm.js", "function carBody(g, t) {", 2, ["2 * Math.sin(t * 9)"], 110),
    ("makefilm.js", "var ct = seg.s.stop ? 0 : t", 1, ["seg.s.stop ? 0 : t"], 90)])
CARD_TIPS = ('<h2>Tips</h2><ul><li>Short lines · one feeling per line: <b>Name (sad): …</b> / <b>(happy)</b> / <b>(బాధ)</b> / <b>(సంతోషం)</b></li>'
             '<li><b># Title @car:Name</b> = moving car, Name drives · <b>@car-stop</b> = car stopped</li>'
             '<li>First time: Wi-Fi (each voice downloads once, ~63 MB) · then everything works offline</li>'
             '<li>Change the story text → 🎬 Make film again → the timeline is rebuilt</li>'
             '<li>Hand keys: main editor ◆ Key + 🦴 Body pose · 3D: Scene → 3D · Art Rig: + Art Rig 2</li></ul>')
# ------------------------------------------------------------------ the pieces, in order
PIECES = [
    {"type": "clip", "chap": "intro", "src": FILM, "ss": 0.0, "pre": 5.0, "lines": ["i1", "i2"], "duck": 0.18, "precap": "The finished film · ఆనందమైన రోజు (A Happy Day) · made with Make Film"},
    {"type": "rec", "run": "tools", "to": "l1"},
    {"type": "card", "chap": "tools", "lines": [("c1", filelist()), ("c2", CARD_STORY)]},
    {"type": "rec", "run": "tools", "from": "l1"},
    {"type": "card", "chap": "timeline", "lines": [("c3", CARD_TIME)]},
    {"type": "card", "chap": "keys", "lines": [("c5", CARD_KEYS), ("c6", CARD_CAR)]},
    {"type": "rec", "run": "keys2d", "to": "d1"},
    {"type": "rec", "run": "keys2d", "from": "d1"},
    {"type": "rec", "run": "three"},
    {"type": "rec", "run": "artrig", "to": "x1"},
    {"type": "clip", "chap": "artrig", "src": FILM3D, "ss": 13.0, "pre": 0.6, "lines": ["r1"], "duck": 0.22},
    {"type": "rec", "run": "artrig", "from": "x1"},
    {"type": "card", "chap": "export", "lines": [("p1", CARD_TIPS), ("p2", CARD_TIPS)]},
]
CSS = """@font-face{font-family:'Te';src:url('%s') format('woff2')}
html,body{margin:0;width:1920px;height:1080px;background:transparent;font-family:system-ui,'Te',sans-serif;overflow:hidden}
.top{position:absolute;left:0;top:0;width:1920px;height:75px;background:#111113;color:#fff;display:flex;align-items:center;gap:22px;padding:0 34px;box-sizing:border-box}
.top b{font:800 30px system-ui,sans-serif;color:#ffd60a}.top span{font:700 30px system-ui,'Te',sans-serif}.top i{margin-left:auto;font:600 24px system-ui;color:#8e8e93;font-style:normal}
.bot{position:absolute;left:0;top:940px;width:1920px;height:140px;background:#111113;color:#fff;box-sizing:border-box;padding:12px 40px;display:flex;flex-direction:column;justify-content:center}
.bot .en{font:700 38px/1.25 system-ui,'Te',sans-serif}
.cardbg{position:absolute;left:0;top:75px;width:1920px;height:865px;background:#1c1c1e;color:#f2f2f7;box-sizing:border-box;padding:34px 70px;font-family:system-ui,'Te',sans-serif}
.cardbg h2{margin:0 0 22px;font:800 46px system-ui,'Te',sans-serif;color:#ffd60a}
.cardbg table{border-collapse:collapse;font-size:31px}.cardbg td{padding:12px 22px;border-bottom:1px solid #3a3a3c;color:#e5e5ea}.cardbg td.f{font-family:ui-monospace,monospace;color:#64d2ff;font-weight:700}.cardbg td.n{color:#8e8e93;white-space:nowrap}
.cardbg .fn{font:600 24px ui-monospace,monospace;color:#8e8e93;margin:14px 0 6px}
.cardbg pre{margin:0;background:#0d0d0f;border-radius:14px;padding:16px 22px;font:500 23px/1.4 ui-monospace,'DejaVu Sans Mono',monospace,'Te';white-space:pre-wrap;word-break:break-all;color:#e5e5ea;max-height:250px;overflow:hidden}
.cardbg mark{background:#ffd60a;color:#000;border-radius:5px;padding:0 4px}
.cardbg ul{font:600 36px/1.5 system-ui,'Te',sans-serif;padding-left:40px}.cardbg li{margin:10px 0}.cardbg b{color:#64d2ff}
.card{position:absolute;inset:0;background:#1c1c1e;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:26px}
.card h1{margin:0;font:800 92px system-ui,'Te',sans-serif}.card p{margin:0;font:600 44px system-ui,'Te',sans-serif;color:#ffd60a}.card small{font:500 34px system-ui;color:#aeaeb2}
""" % FONT
def bar(chap, text):
    ci = CK.index(chap) + 1
    return '<div class="top"><b>%d / %d</b><span>%s</span><i>Mini Maker · How this film was made</i></div><div class="bot"><div class="en">%s</div></div>' % (
        ci, len(CK), html.escape(dict(CHAP)[chap]), html.escape(text.replace("\uff0b", "+")))

class Page:
    async def __aenter__(self):
        self.p = await async_playwright().start(); self.b = await self.p.chromium.launch()
        self.pg = await self.b.new_page(viewport={"width": 1920, "height": 1080}); return self
    async def __aexit__(self, *a): await self.b.close(); await self.p.stop()
    async def shot(self, body, path, transparent=True):
        await self.pg.set_content("<style>%s</style>%s" % (CSS, body)); await self.pg.evaluate("document.fonts.ready")
        await self.pg.screenshot(path=path, omit_background=transparent); return path

def voice_track(items, dur, path):   # [(t, key)] -> 48 kHz mono wav
    SR = 22050; mix = np.zeros(int((dur + 1) * SR), dtype=np.float32)
    for t, k in items:
        with wave.open(voice_file(k)) as w: a = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
        i = int(max(0, t) * SR); j = min(len(mix), i + len(a)); mix[i:j] += a[: j - i]
    mix = np.clip(mix * 0.95, -1, 1)
    with wave.open(path, "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
ENC = ["-c:v", "libx264", "-preset", "veryfast", "-crf", CRF, "-tune", "animation", "-profile:v", "high", "-level", "4.0", "-g", "48",
       "-pix_fmt", "yuv420p", "-r", "24", "-c:a", "aac", "-b:a", "128k", "-ar", "48000", "-ac", "2"]
def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode: print(r.stderr[-3000:]); raise SystemExit("ffmpeg failed")
def concat_list(path, items, end):   # [(t, file)] -> concat demuxer list with durations up to end
    with open(path, "w") as o:
        for i, (t, f) in enumerate(items):
            e = items[i + 1][0] if i + 1 < len(items) else end
            o.write("file '%s'\nduration %.3f\n" % (f, max(0.001, e - max(0, t))))
        o.write("file '%s'\n" % items[-1][1])

def paced(run_dir):
    fr = json.load(open(run_dir + "/frames.json")); caps = json.load(open(run_dir + "/captions.json")); END = fr["end"]; KEEP = fr.get("keep", [])
    knots = [(0.0, 0.0)]
    def addseg(a, b, k):
        o, n = knots[-1]
        if a > o: knots.append((a, n + (a - o)))
        o, n = knots[-1]; knots.append((b, n + (b - a) / k))
    for i, c in enumerate(caps):
        nxt = caps[i + 1]["t"] if i + 1 < len(caps) else END
        a = c["t"] + c["dur"] + 0.6
        if nxt - a < 2.0: continue
        parts, cur = [], a
        for ka, kb in KEEP:
            if kb <= a or ka >= nxt: continue
            if ka > cur: parts.append((cur, ka, True))
            parts.append((max(ka, cur), min(kb, nxt), False)); cur = min(kb, nxt)
        if cur < nxt: parts.append((cur, nxt, True))
        L = sum(b - a2 for a2, b, f in parts if f)
        if L <= 2.0: continue
        k = min(8.0, L / max(1.2, L / 5.0))
        for a2, b, f in parts:
            if b > a2: addseg(a2, b, k if f else 1.0)
    o, n = knots[-1]
    if END > o: knots.append((END, n + END - o))
    KX = [x for x, y in knots]
    def remap(t):
        t = max(0.0, t); i = max(0, bisect.bisect_right(KX, t) - 1)
        if i >= len(knots) - 1: return knots[-1][1] + (t - knots[-1][0])
        (x0, y0), (x1, y1) = knots[i], knots[i + 1]
        return y0 + (t - x0) * (y1 - y0) / max(1e-9, x1 - x0)
    for x in fr["frames"]: x["t"] = remap(x["t"])
    for c in caps: c["t"] = remap(c["t"])
    return fr["frames"], caps, remap(END)

async def piece_rec(P, pc, i):
    d = os.path.join(REC, pc["run"]); F, caps, END = paced(d)
    keys = [c["key"] for c in caps]
    a = caps[keys.index(pc["from"])]["t"] - 0.3 if pc.get("from") else 0.0
    e = caps[keys.index(pc["to"])]["t"] - 0.3 if pc.get("to") else END
    cs = [c for c in caps if a - 0.31 <= c["t"] < e - 0.01]
    imgs = []
    for j, c in enumerate(cs): imgs.append((max(0, c["t"] - a) if j else 0.0, await P.shot(bar(c["k"], c["en"]), "%s/p%02d_cap%02d.png" % (WORK, i, j))))
    fl = [(x["t"] - a, os.path.join(d, "frames", x["f"])) for x in F if a - 2 <= x["t"] < e]
    prev = [x for x in fl if x[0] <= 0]; fl = ([(0.0, prev[-1][1])] if prev else []) + [x for x in fl if x[0] > 0]
    dur = e - a
    concat_list(WORK + "/p%02d_screen.txt" % i, fl, dur); concat_list(WORK + "/p%02d_caps.txt" % i, imgs, dur)
    voice_track([(c["t"] - a, c["key"]) for c in cs], dur, WORK + "/p%02d_voice.wav" % i)
    SUBS.append([(c["t"] - a, c["key"]) for c in cs])
    out = WORK + "/p%02d.mp4" % i
    run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", WORK + "/p%02d_screen.txt" % i, "-f", "concat", "-safe", "0", "-i", WORK + "/p%02d_caps.txt" % i,
         "-i", WORK + "/p%02d_voice.wav" % i, "-filter_complex",
         "[0:v]scale=1920:865:flags=lanczos,setsar=1,fps=24,pad=1920:1080:0:75:color=0x111113,format=yuv420p[a];[1:v]fps=24,format=rgba[c];[a][c]overlay=0:0:format=auto,format=yuv420p[v]",
         "-map", "[v]", "-map", "2:a", "-t", "%.3f" % dur] + ENC + [out])
    return out, [(c["t"] - a, c["k"]) for c in cs]

async def piece_card(P, pc, i):
    t, items, imgs, vo = 0.0, [], [], []
    for j, (k, body) in enumerate(pc["lines"]):
        imgs.append((t, await P.shot('<div class="cardbg">%s</div>' % body + bar(pc["chap"], T[k]), "%s/p%02d_card%02d.png" % (WORK, i, j), False)))
        vo.append((t + 0.4, k)); t += 0.4 + wavdur(k) + 0.5
    concat_list(WORK + "/p%02d_caps.txt" % i, imgs, t); voice_track(vo, t, WORK + "/p%02d_voice.wav" % i); SUBS.append(vo)
    out = WORK + "/p%02d.mp4" % i
    run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", WORK + "/p%02d_caps.txt" % i, "-i", WORK + "/p%02d_voice.wav" % i,
         "-filter_complex", "[0:v]fps=24,scale=1920:1080,format=yuv420p[v]", "-map", "[v]", "-map", "1:a", "-t", "%.3f" % t] + ENC + [out])
    return out, [(0.0, pc["chap"])]

async def piece_clip(P, pc, i):
    t = pc["pre"]; vo = []; imgs = []
    if pc.get("precap"): imgs.append((0.0, await P.shot(bar(pc["chap"], pc["precap"]), "%s/p%02d_cap_pre.png" % (WORK, i))))
    for k in pc["lines"]:
        imgs.append((t if imgs else 0.0, await P.shot(bar(pc["chap"], T[k]), "%s/p%02d_cap_%s.png" % (WORK, i, k)))); vo.append((t, k)); t += wavdur(k) + 0.5
    dur = t + 0.6
    concat_list(WORK + "/p%02d_caps.txt" % i, imgs, dur); voice_track(vo, dur, WORK + "/p%02d_voice.wav" % i); SUBS.append(vo)
    out = WORK + "/p%02d.mp4" % i; d0 = pc["pre"] - 0.4
    run(["ffmpeg", "-y", "-loglevel", "error", "-ss", "%.2f" % pc["ss"], "-t", "%.3f" % dur, "-i", pc["src"], "-f", "concat", "-safe", "0", "-i", WORK + "/p%02d_caps.txt" % i,
         "-i", WORK + "/p%02d_voice.wav" % i, "-filter_complex",
         "[0:v]scale=-2:865:flags=lanczos,setsar=1,fps=24,pad=1920:1080:(ow-iw)/2:75:color=0x111113,format=yuv420p[a];[1:v]fps=24,format=rgba[c];[a][c]overlay=0:0:format=auto,format=yuv420p[v];"
         "[0:a]aresample=48000,aformat=channel_layouts=stereo,volume='if(lt(t,%.2f),1,%.2f)':eval=frame[fa];[2:a]aresample=48000,aformat=channel_layouts=stereo[va];[fa][va]amix=inputs=2:normalize=0:duration=first[aa]" % (d0, pc["duck"]),
         "-map", "[v]", "-map", "[aa]", "-t", "%.3f" % dur] + ENC + [out])
    return out, [(0.0, pc["chap"])]

SUBS = []   # per piece: [(voice start in the piece, key)] -> docs/howto/howto_film.srt (same text as the burned-in caption bar)
def srt_time(x):
    ms = int(round(x * 1000)); return "%02d:%02d:%02d,%03d" % (ms // 3600000, ms // 60000 % 60, ms // 1000 % 60, ms % 1000)
def write_srt(path, items, total):
    items = sorted(items); out = []
    for n, (t, k) in enumerate(items):
        e = t + wavdur(k) + 0.25
        if n + 1 < len(items): e = min(e, items[n + 1][0] - 0.05)
        out.append("%d\n%s --> %s\n%s\n" % (n + 1, srt_time(max(0, t)), srt_time(min(e, total)), T[k].replace("\uff0b", "+")))
    open(path, "w", encoding="utf-8").write("\n".join(out))
def probe(f): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).decode())
async def main():
    outs, marks, t, subs_all = [], [], 0.0, []
    async with Page() as P:
        for i, pc in enumerate(PIECES):
            f, ms = await {"rec": piece_rec, "card": piece_card, "clip": piece_clip}[pc["type"]](P, pc, i)
            d = probe(f); print("piece", i, pc["type"], pc.get("run", pc.get("chap")), round(d, 2), flush=True)
            for mt, k in ms: marks.append((t + mt, k))
            subs_all.extend((t + st, k) for st, k in SUBS[-1])
            outs.append(f); t += d
        chap = []
        for mt, k in marks:
            if not chap or chap[-1]["k"] != k: chap.append({"t": round(mt, 1), "k": k, "en": dict(CHAP)[k]})
        chap[0]["t"] = 0.0
        tot = t
        await P.shot('<div class="card"><h1>🎬 How this film was made</h1><p>Driver &amp; Billionaire · ఆనందమైన రోజు</p><small>Tools · Timeline · Keys · 2D · 3D · Art Rig · Export — %d:%02d</small></div>' % (int(tot) // 60, int(tot) % 60), WORK + "/poster_full.png", False)
    run(["ffmpeg", "-y", "-loglevel", "error", "-i", WORK + "/poster_full.png", "-vf", "scale=1280:720", "-q:v", "4", OUTD + "/poster.jpg"])
    with open(WORK + "/all.txt", "w") as o:
        for f in outs: o.write("file '%s'\n" % f)
    out = OUTD + "/howto_film.mp4"
    run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", WORK + "/all.txt", "-c", "copy", "-movflags", "+faststart", out])
    json.dump(chap, open(OUTD + "/chapters.json", "w"), ensure_ascii=False, indent=1)
    write_srt(OUTD + "/howto_film.srt", subs_all, probe(out))
    print("OUT", out, os.path.getsize(out), "bytes; length %.1f s" % probe(out), "chapters", [(c["k"], c["t"]) for c in chap])
async def cards_only():   # MM_CARDS_ONLY=1: just draw the code cards (a quick look before a full build)
    async with Page() as P:
        for i, pc in enumerate(PIECES):
            if pc["type"] == "card":
                for j, (k, body) in enumerate(pc["lines"]): print(await P.shot('<div class="cardbg">%s</div>' % body + bar(pc["chap"], T[k]), "%s/look_%02d_%d.png" % (WORK, i, j), False))
asyncio.run(cards_only() if os.environ.get("MM_CARDS_ONLY") else main())
