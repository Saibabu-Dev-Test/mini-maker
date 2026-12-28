# Mini Maker v127.3 · builds guide/guide_1080p.mp4 (+ guide/poster.jpg, guide/chapters.json) from record_guide.py output.
#   python3 guide/tools/make_guide.py REC_DIR [crf]
# Layout of each 1920x1080 frame: chapter bar on top (75 px), the app (1920x865), caption bar at the bottom (140 px,
# English only since v129, 2026-12-27). Captions are drawn by Chromium.
import asyncio, json, os, sys, subprocess, html
from playwright.async_api import async_playwright

REC = sys.argv[1]; CRF = sys.argv[2] if len(sys.argv) > 2 else "30"
# MM_GUIDE_NAME (default "guide") names the outputs: guide/<name>_1080p.mp4, guide/<name>_poster.jpg / poster.jpg, guide/<name>_chapters.json / chapters.json;
# MM_GUIDE_TAG = the top-right label (default "Mini Maker · How to?"). make_edit3d.py sets both for the 3D edit video.
NAME = os.environ.get("MM_GUIDE_NAME", "guide"); TAG = os.environ.get("MM_GUIDE_TAG", "Mini Maker · How to?")
PRE = "" if NAME == "guide" else NAME + "_"
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUTD = os.path.join(ROOT, "guide"); WORK = os.path.join(REC, "comp"); os.makedirs(WORK, exist_ok=True)
import base64
# the font as a data: URL (a file:// URL is blocked on the about:blank page set_content uses -> Telugu came out as boxes)
FONT = "data:font/woff2;base64," + base64.b64encode(open(os.path.join(ROOT, "fonts/NotoSansTelugu.woff2"), "rb").read()).decode()
FW = lambda s: s.replace("\uff0b", "+")   # full-width plus: no glyph in the headless fonts
fr = json.load(open(REC + "/frames.json")); caps = json.load(open(REC + "/captions.json"))
END = fr["end"]
ORDER = ["intro", "add", "animate", "edit", "scene", "story", "scenes", "export", "howto"]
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
            body = '<div class="top"><b>%d / %d</b><span>%s</span><i>%s</i></div><div class="bot"><div class="en">%s</div></div>' % (
                ci, len(chap), html.escape(FW(c["title"])), html.escape(TAG), html.escape(FW(c["en"])))
            await pg.set_content("<style>%s</style>%s" % (CSS, body)); await pg.evaluate("document.fonts.ready")
            f = WORK + "/cap%02d.png" % i; await pg.screenshot(path=f, omit_background=True); outs.append(f)
        await pg.set_content('<style>%s</style><div class="card"><h1>🎬 Mini Maker</h1><p>How to use the app</p><small>%d chapters · %d:%02d</small></div>' % (CSS, len(chap), int(END) // 60, int(END) % 60))
        await pg.evaluate("document.fonts.ready"); await pg.screenshot(path=OUTD + "/poster_full.png")
        await b.close(); return outs
capf = asyncio.run(render())
subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", OUTD + "/poster_full.png", "-vf", "scale=1280:720", "-q:v", "4", OUTD + "/" + PRE + "poster.jpg"], check=True)
os.remove(OUTD + "/poster_full.png")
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
out = OUTD + "/" + NAME + "_1080p.mp4"
cmd = ["ffmpeg", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", WORK + "/screen.txt", "-f", "concat", "-safe", "0", "-i", WORK + "/caps.txt",
       "-filter_complex", "[0:v]scale=1920:865:flags=lanczos,setsar=1,fps=24,pad=1920:1080:0:75:color=0x111113,format=yuv420p[a];"
       "[1:v]fps=24,format=rgba[c];[a][c]overlay=0:0:format=auto,format=yuv420p[v]",
       "-map", "[v]", "-t", "%.2f" % END, "-c:v", "libx264", "-preset", "faster", "-crf", CRF, "-tune", "animation", "-profile:v", "high", "-level", "4.0",
       "-g", "48", "-movflags", "+faststart", "-pix_fmt", "yuv420p", out]
subprocess.run(cmd, check=True)
json.dump([{"t": round(c["t"], 1), "k": c["k"], "en": c["title"]} for c in chap], open(OUTD + "/" + PRE + "chapters.json", "w"), ensure_ascii=False, indent=1)
print("OUT", out, os.path.getsize(out), "bytes; length", END, "s; chapters", [(c["k"], round(c["t"], 1)) for c in chap])
