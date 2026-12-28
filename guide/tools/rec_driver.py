# Mini Maker v127.3 · records the "How to?" guide video from the REAL app (headless Chromium, phone landscape 915x412).
# Owner 2026-12-26: 2-5 min, 1080p, multiple scenes, captions + chapters.
# v129 (2026-12-27): English-only captions (no Telugu line) + new chapter "Multiple scenes" (story with 2 places →
# scene list, Next / Prev scene, tap a scene to play it).
#   python3 guide/tools/record_guide.py OUT_DIR        (run from the repo root; needs playwright + chromium)
# Writes OUT_DIR/frames/*.jpg (CDP screencast frames, 1920x865), OUT_DIR/frames.json (video time of each frame),
# OUT_DIR/captions.json (caption + chapter timeline). guide/tools/make_guide.py turns them into guide/guide_1080p.mp4.
import asyncio, json, os, sys, time, base64, subprocess
from playwright.async_api import async_playwright

OUT = sys.argv[1] if len(sys.argv) > 1 else "/tmp/guide_rec"
os.makedirs(OUT + "/frames", exist_ok=True)
W, H = 915, 412
PORT = os.environ.get("MM_PORT", "8767")   # not the tests' 8766, so a test can run while the guide records
DPR = 1920 / W
UA = "Mozilla/5.0 (Linux; Android 14; RMX5116) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36"
frames = []      # (wall, file)
cuts = []        # [a, b] wall intervals left out of the video
caps = []        # (wall, chapter_key, chapter_title, en, te)
state = {"cut": False, "n": 0, "chap": ("intro", "")}

def vt(t):  # wall time -> video time
    return t - T0 - sum(min(b, t) - a for a, b in cuts if a < t)

async def main():
    global T0
    root = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
    srv = subprocess.Popen([sys.executable, os.path.join(root, "studio/tests/srv.py"), PORT], cwd=root,
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    await asyncio.sleep(1)
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist",
                                              "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required", "--window-size=%d,%d" % (W, H)])
            ctx = await b.new_context(viewport={"width": W, "height": H}, has_touch=True, is_mobile=True, device_scale_factor=DPR, user_agent=UA)
            _tb="http://localhost:%s/studio/tests/_tts/"%PORT
            await ctx.add_init_script("window.__mmTtsBase=%s;"%json.dumps({"ort":_tb+"ort/","ph":_tb+"piper/","hf":_tb+"hf/"}))
            pg = await ctx.new_page()
            cdp = await ctx.new_cdp_session(pg)
            # the headless screencast follows the WINDOW (800x600 by default), not the page viewport: pin both to 915x412
            await cdp.send("Emulation.setDeviceMetricsOverride", {"width": W, "height": H, "deviceScaleFactor": DPR, "mobile": True,
                                                                "screenOrientation": {"type": "landscapePrimary", "angle": 90}})

            async def on_frame(ev):
                try: await cdp.send("Page.screencastFrameAck", {"sessionId": ev["sessionId"]})
                except Exception: pass
                if state["cut"]: return
                state["n"] += 1; fn = "%05d.jpg" % state["n"]
                open(OUT + "/frames/" + fn, "wb").write(base64.b64decode(ev["data"]))
                frames.append((time.time(), fn))
            cdp.on("Page.screencastFrame", lambda ev: asyncio.ensure_future(on_frame(ev)))

            async def touch(x, y):
                await pg.evaluate("""([x,y])=>{let d=document.getElementById('__tapdot'); if(!d){d=document.createElement('div');d.id='__tapdot';
                  d.style.cssText='position:fixed;z-index:2147483647;pointer-events:none;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;border:3px solid #fff;background:rgba(255,214,10,.55);box-shadow:0 0 0 2px rgba(0,0,0,.5);transition:opacity .5s;';
                  document.documentElement.appendChild(d);} d.style.left=x+'px'; d.style.top=y+'px'; d.style.opacity='1'; clearTimeout(window.__tapT); window.__tapT=setTimeout(()=>d.style.opacity='0',650);}""", [x, y])
                await asyncio.sleep(0.25)
                await cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x, "y": y}]})
                await asyncio.sleep(0.05)
                await cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})

            async def tap(sel, wait=0.8):
                el = await pg.query_selector(sel)
                if not el: print("missing", sel); return False
                try: await el.scroll_into_view_if_needed(timeout=2000)
                except Exception: pass
                bb = await el.bounding_box()
                if not bb: print("hidden", sel); return False
                await touch(bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2)
                await asyncio.sleep(wait); return True

            async def drag(x0, y0, x1, y1, steps=14):
                await cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x0, "y": y0}]})
                for i in range(1, steps + 1):
                    await asyncio.sleep(0.04)
                    await cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x0 + (x1 - x0) * i / steps, "y": y0 + (y1 - y0) * i / steps}]})
                await cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})

            def chapter(k, title): state["chap"] = (k, title)
            def cap(en, te=""):
                caps.append((time.time(), state["chap"][0], state["chap"][1], en, te))
            async def hold(s): await asyncio.sleep(s)
            class Cut:
                async def __aenter__(self): state["cut"] = True; self.a = time.time()
                async def __aexit__(self, *a):
                    await asyncio.sleep(0.3); cuts.append([self.a, time.time()]); state["cut"] = False
                    await pg.evaluate("document.body.style.outline='0px solid transparent'")  # a tiny change -> fresh frame
            async def rail(g, wait=0.9): return await tap('#mmrail [data-rail="%s"]' % g, wait)
            async def esc(): await pg.keyboard.press("Escape"); await asyncio.sleep(0.4)

            # ---------------------------------------------------------------- start (left out of the video)
            state["cut"] = True
            await pg.goto("http://localhost:%s/index.html" % PORT); await asyncio.sleep(4)
            await pg.evaluate("async()=>{ try{MMScript.state().voice=false;}catch(e){} try{ MMGuide.resetTips(); await HSdrafts.fresh(); }catch(e){} }")
            await asyncio.sleep(2)
            await pg.evaluate("()=>{ const t=MMGuide.tip&&MMGuide.tip(); if(t) MMGuide.hideTip(); }")
            await cdp.send("Page.startScreencast", {"format": "jpeg", "quality": 82, "maxWidth": 1920, "maxHeight": 1000, "everyNthFrame": 1})
            await asyncio.sleep(1.0)
            T0 = time.time(); state["cut"] = False
            await pg.evaluate("document.body.style.outline='0px solid transparent'")

            await pg.evaluate("window.__mmNoTips=1")
            STORY = open("stories/film/own/driver_billionaire_te.txt", encoding="utf-8").read()
            async def waitjs(js, secs):
                t = time.time()
                while time.time() - t < secs:
                    if await pg.evaluate(js): return True
                    await asyncio.sleep(0.5)
                return False
            async def setsel(sel, v):
                await pg.evaluate("([s,v])=>{const e=document.querySelector(s); e.value=v; e.dispatchEvent(new Event('change',{bubbles:true}));}", [sel, v])
            chapter("open", "🎬 Open Make Film")
            cap("Your own story as an animation film: Driver and Billionaire, in a luxury car.")
            await hold(3.5)
            cap("Right rail: tap Story, then 🎬 Make Film.")
            await rail("story", 1.4); await tap("#mkfilm", 1.5)
            await waitjs("!!document.getElementById('mmf-src')&&document.getElementById('mmf-src').options.length>1", 30); await hold(1.5)
            chapter("story", "✍ Write your story")
            cap("Story: pick ✍ My own story.")
            await tap("#mmf-src", 0.6); await setsel("#mmf-src", "own"); await hold(2)
            cap("Write it: Name: dialogue on each line. Lines without a name = narrator. # Title = new scene.")
            await pg.evaluate("(s)=>{const t=document.getElementById('mmf-own'); t.scrollIntoView({block:'center'}); t.value=''; t.focus();}", STORY)
            lines = STORY.split("\n")
            for i in range(1, len(lines) + 1):
                await pg.evaluate("(s)=>{const t=document.getElementById('mmf-own'); t.value=s; t.scrollTop=t.scrollHeight; t.dispatchEvent(new Event('input',{bubbles:true}));}", "\n".join(lines[:i]))
                await asyncio.sleep(0.35)
            await hold(2.5)
            cap("# Title @car:Name = the scene happens in a moving car, Name drives. @car-stop = car stopped.")
            await pg.evaluate("()=>{const t=document.getElementById('mmf-own'); t.scrollTop=0;}"); await hold(5)
            cap("Feelings: write (బాధ) or (sad), (సంతోషం) or (happy) after the name. Example: రాము (బాధ): ...")
            await hold(5)
            chapter("lang", "🗣 Language")
            cap("Language: Telugu (తెలుగు). The voices read the Telugu words.")
            await pg.evaluate("document.getElementById('mmf-lang').scrollIntoView({block:'center'})")
            await tap("#mmf-lang", 0.6); await setsel("#mmf-lang", "te"); await hold(3)
            chapter("cast", "🎭 Characters and voices")
            cap("Each speaker gets a character. Ramu (driver): pick Man.")
            await pg.evaluate("document.getElementById('mmf-castbox').scrollIntoView({block:'center'})"); await asyncio.sleep(0.8)
            await tap('select[data-rig="రాము"]', 0.6); await setsel('select[data-rig="రాము"]', "man"); await hold(2.5)
            cap("Billionaire: pick Grandpa (kurta). Voices: Telugu man voice, each a little different.")
            await tap('select[data-rig="బిలియనీర్"]', 0.6); await setsel('select[data-rig="బిలియనీర్"]', "oldman"); await hold(4)
            cap("Background music and Subtitles: keep them ticked.")
            await pg.evaluate("document.getElementById('mmf-music').scrollIntoView({block:'center'})"); await hold(3)
            chapter("build", "⚙ Make film")
            cap("Tap 🎬 Make film. First time the Telugu voice downloads (about 64 MB). Wait till ✅ Film ready.")
            await tap("#mmf-make", 1.0); await hold(2)
            async with Cut():
                await waitjs("MMFILM.state().ready||/⚠/.test(document.getElementById('mmf-st').textContent)", 900)
            print("status", await pg.evaluate("document.getElementById('mmf-st').textContent"))
            cap("✅ Film ready: 3 car scenes, voices, music, subtitles, lip sync, feelings.")
            await pg.evaluate("document.getElementById('mmf-st').scrollIntoView({block:'center'})"); await hold(3.5)
            chapter("preview", "▶ Preview")
            cap("Tap ▶ to watch the film.")
            await tap("#mmf-play", 0.5); await hold(14)
            cap("Drag the bar to jump to any scene.")
            await tap("#mmf-play", 0.5)
            await pg.evaluate("()=>{const s=document.getElementById('mmf-seek'); s.value=String(+s.max*0.7); s.dispatchEvent(new Event('input',{bubbles:true}));}"); await hold(1)
            await tap("#mmf-play", 0.5); await hold(8); await tap("#mmf-play", 0.5)
            chapter("export", "⬇ Export MP4")
            cap("Tap ⬇ Export MP4. Keep the app open till it saves.")
            await tap("#mmf-exp", 1.0); await hold(3)
            async with Cut():
                await waitjs("!!(window.MMFILM&&MMFILM.last)", 1200)
            cap("Saved to your phone: MiniMaker-Film-my-story-te.mp4. Share it anywhere.")
            await pg.evaluate("document.getElementById('mmf-st').scrollIntoView({block:'center'})"); await hold(4.5)
            b64 = await pg.evaluate("""async()=>{const b=MMFILM.last.blob; const u=new Uint8Array(await b.arrayBuffer()); let s=''; for(let i=0;i<u.length;i+=32768) s+=String.fromCharCode.apply(null,u.subarray(i,i+32768)); return btoa(s);}""")
            open(OUT + "/film.mp4", "wb").write(base64.b64decode(b64))
            print("film", await pg.evaluate("JSON.stringify({d:MMFILM.last.dur,mb:MMFILM.last.size/1048576,v:MMFILM.last.video,a:MMFILM.last.audio,secs:MMFILM.last.secs})"))
            chapter("close", "✕ Close")
            cap("✕ or the phone Back button closes Make Film.")
            await tap("#mmf-close", 1.5); await hold(2.5)
            Tend = time.time()
            await cdp.send("Page.stopScreencast")
            await b.close()
    finally:
        srv.terminate()
    fr = [{"t": round(vt(t), 3), "f": f} for t, f in frames]
    json.dump({"frames": fr, "end": round(vt(Tend), 3)}, open(OUT + "/frames.json", "w"))
    json.dump([{"t": round(vt(t), 3), "k": k, "title": ti, "en": en, "te": te} for t, k, ti, en, te in caps], open(OUT + "/captions.json", "w"), ensure_ascii=False, indent=1)
    print("frames", len(fr), "video length", round(vt(Tend), 1), "s")

asyncio.run(main())
