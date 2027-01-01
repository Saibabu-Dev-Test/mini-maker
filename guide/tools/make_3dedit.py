# Mini Maker v129 · builds guide/edit3d_1080p.mp4 (+ guide/edit3d_poster.jpg, guide/edit3d_chapters.json) from record_3dedit.py output:
# the screen + chapter bar + caption bar (as make_guide.py) AND the English voice-over (each caption's wav at its caption time).
#   python3 guide/tools/make_3dedit.py REC_DIR [crf]
# Layout of each 1920x1080 frame: chapter bar on top (75 px), the app (1920x865), caption bar at the bottom (140 px,
# English only since v129, 2026-12-27). Captions are drawn by Chromium.
import asyncio, json, os, sys, subprocess, html
from playwright.async_api import async_playwright

REC = sys.argv[1]; CRF = sys.argv[2] if len(sys.argv) > 2 else "30"
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUTD = os.path.join(ROOT, "guide"); WORK = os.path.join(REC, "comp"); os.makedirs(WORK, exist_ok=True)
import base64
# the font as a data: URL (a file:// URL is blocked on the about:blank page set_content uses -> Telugu came out as boxes)
FONT = "data:font/woff2;base64," + base64.b64encode(open(os.path.join(ROOT, "fonts/NotoSansTelugu.woff2"), "rb").read()).decode()
FW = lambda s: s.replace("\uff0b", "+")   # full-width plus: no glyph in the headless fonts
fr = json.load(open(REC + "/frames.json")); caps = json.load(open(REC + "/captions.json"))
END = fr["end"]
# ---- pacing: the headless 3D app is slow (taps wait on swiftshader frames), so the quiet stretch after each voice line
# is fast-forwarded: the line plays at 1x, then up to the next caption the footage (minus "keep" = playback parts) is
# squeezed to at most max(2 s, its length / 3.5), never faster than 6x. Frame, caption and voice times all follow.
KEEP = fr.get("keep", [])
knots = [(0.0, 0.0)]
def addseg(a, b, k):   # map [a,b] (old) at speed k
    o, n = knots[-1]
    if a > o: knots.append((a, n + (a - o)))
    o, n = knots[-1]; knots.append((b, n + (b - a) / k))
for i, c in enumerate(caps):
    nxt = caps[i + 1]["t"] if i + 1 < len(caps) else END
    a = c["t"] + c["dur"] + 1.0
    if nxt - a < 2.5: continue
    parts, cur = [], a
    for ka, kb in KEEP:
        if kb <= a or ka >= nxt: continue
        if ka > cur: parts.append((cur, ka, True))
        parts.append((max(ka, cur), min(kb, nxt), False)); cur = min(kb, nxt)
    if cur < nxt: parts.append((cur, nxt, True))
    L = sum(b - a2 for a2, b, f in parts if f)
    if L <= 2.5: continue
    k = min(6.0, L / max(2.0, L / 3.5))
    for a2, b, f in parts:
        if b > a2: addseg(a2, b, k if f else 1.0)
o, n = knots[-1]
if END > o: knots.append((END, n + END - o))
import bisect
KX = [x for x, y in knots]
def remap(t):
    t = max(0.0, t); i = max(0, bisect.bisect_right(KX, t) - 1)
    if i >= len(knots) - 1: return knots[-1][1] + (t - knots[-1][0])
    (x0, y0), (x1, y1) = knots[i], knots[i + 1]
    return y0 + (t - x0) * (y1 - y0) / max(1e-9, x1 - x0)
for x in fr["frames"]: x["t"] = remap(x["t"])
for c in caps: c["t"] = remap(c["t"])
END = remap(END)
print("paced length %.1f s" % END)
chap = []
for c in caps:
    if not chap or chap[-1]["k"] != c["k"]: chap.append({"k": c["k"], "t": max(0.0, c["t"]), "title": c["title"]})
chap[0]["t"] = 0.0
CSS = """@font-face{font-family:'Te';src:url('%s') format('woff2')}
html,body{margin:0;width:1920px;height:1080px;background:transparent;font-family:system-ui,'Te',sans-serif;overflow:hidden}
.top{position:absolute;left:0;top:0;width:1920px;height:75px;background:#111113;color:#fff;display:flex;align-items:center;gap:22px;padding:0 34px;box-sizing:border-box}
.top b{font:800 30px system-ui,sans-serif;color:#ffd60a}.top span{font:700 30px system-ui,'Te',sans-serif}.top i{margin-left:auto;font:600 24px system-ui;color:#8e8e93;font-style:normal}
.bot{position:absolute;left:0;top:940px;width:1920px;height:140px;background:#111113;color:#fff;box-sizing:border-box;padding:14px 40px;display:flex;flex-direction:column;justify-content:center;gap:6px}
.bot .en{font:700 42px/1.25 system-ui,sans-serif}.bot .te{font:500 31px/1.3 'Te',system-ui,sans-serif;color:#ffd60a}
.card{position:absolute;inset:0;background:#1c1c1e;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:26px}
.card h1{margin:0;font:800 96px system-ui,sans-serif}.card p{margin:0;font:600 44px system-ui,'Te',sans-serif;color:#ffd60a}.card small{font:500 34px system-ui;color:#aeaeb2}
""" % FONT
async def render():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width": 1920, "height": 1080})
        outs = []
        for i, c in enumerate(caps):
            ci = [x["k"] for x in chap].index(c["k"]) + 1
            body = '<div class="top"><b>%d / %d</b><span>%s</span><i>Mini Maker · 3D edit</i></div><div class="bot"><div class="en">%s</div></div>' % (
                ci, len(chap), html.escape(FW(c["title"])), html.escape(FW(c["en"])))
            await pg.set_content("<style>%s</style>%s" % (CSS, body)); await pg.evaluate("document.fonts.ready")
            f = WORK + "/cap%02d.png" % i; await pg.screenshot(path=f, omit_background=True); outs.append(f)
        await pg.set_content('<style>%s</style><div class="card"><h1>🎬 Mini Maker</h1><p>Make &amp; edit a 3D scene</p><small>%d chapters · %d:%02d</small></div>' % (CSS, len(chap), int(END) // 60, int(END) % 60))
        await pg.evaluate("document.fonts.ready"); await pg.screenshot(path=OUTD + "/edit3d_poster_full.png")
        await b.close(); return outs
capf = asyncio.run(render())
subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", OUTD + "/edit3d_poster_full.png", "-vf", "scale=1280:720", "-q:v", "4", OUTD + "/edit3d_poster.jpg"], check=True)
os.remove(OUTD + "/edit3d_poster_full.png")
# concat lists (variable durations)
F = fr["frames"]; F = [x for x in F if x["t"] < END]
with open(WORK + "/screen.txt", "w") as o:
    for i, x in enumerate(F):
        d = (F[i + 1]["t"] if i + 1 < len(F) else END) - max(0, x["t"]); d = max(d, 0.001)
        o.write("file '%s'\nduration %.3f\n" % (os.path.join(REC, "frames", x["f"]), d))
    o.write("file '%s'\n" % os.path.join(REC, "frames", F[-1]["f"]))
with open(WORK + "/caps.txt", "w") as o:
    for i, c in enumerate(caps):
        a = 0 if i == 0 else c["t"]; e = caps[i + 1]["t"] if i + 1 < len(caps) else END
        o.write("file '%s'\nduration %.3f\n" % (capf[i], max(0.04, e - a)))
    o.write("file '%s'\n" % capf[-1])
# voice-over track: every caption's wav placed at its caption's video time (Piper 22.05 kHz mono, 16-bit)
import wave, numpy as np
SR = 22050
mix = np.zeros(int((END + 1) * SR), dtype=np.float32)
for c in caps:
    with wave.open(os.path.join(REC, c["wav"])) as w:
        assert w.getframerate() == SR and w.getsampwidth() == 2
        a = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
    i = int(max(0, c["t"]) * SR); j = min(len(mix), i + len(a)); mix[i:j] += a[: j - i]
mix = np.clip(mix * 0.95, -1, 1)
with wave.open(WORK + "/voice.wav", "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
out = OUTD + "/edit3d_1080p.mp4"
cmd = ["ffmpeg", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", WORK + "/screen.txt", "-f", "concat", "-safe", "0", "-i", WORK + "/caps.txt", "-i", WORK + "/voice.wav",
       "-filter_complex", "[0:v]scale=1920:865:flags=lanczos,setsar=1,fps=24,pad=1920:1080:0:75:color=0x111113,format=yuv420p[a];"
       "[1:v]fps=24,format=rgba[c];[a][c]overlay=0:0:format=auto,format=yuv420p[v]",
       "-map", "[v]", "-map", "2:a", "-c:a", "aac", "-b:a", "96k", "-ar", "44100", "-t", "%.2f" % END, "-c:v", "libx264", "-preset", "faster", "-crf", CRF, "-tune", "animation", "-profile:v", "high", "-level", "4.0",
       "-g", "48", "-movflags", "+faststart", "-pix_fmt", "yuv420p", out]
subprocess.run(cmd, check=True)
json.dump([{"t": round(c["t"], 1), "k": c["k"], "en": c["title"]} for c in chap], open(OUTD + "/edit3d_chapters.json", "w"), ensure_ascii=False, indent=1)
print("OUT", out, os.path.getsize(out), "bytes; length", END, "s; chapters", [(c["k"], round(c["t"], 1)) for c in chap])
