# Mini Maker v127.3 · records the "How to?" guide video from the REAL app (headless Chromium, phone landscape 915x412).
# Owner 2026-12-26: 2-5 min, 1080p, multiple scenes, captions + chapters.
# v130 (2026-12-29): + chapter "Make Film" (script → voices, lip sync, music → MP4).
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
            # v130: Make Film voices from the local Piper copies (this box's Chromium has no internet)
            await ctx.add_init_script("window.__mmTtsBase={ort:'/studio/tests/_tts/ort/',ph:'/studio/tests/_tts/ph/',hf:'/studio/tests/_tts/hf/'};")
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

            # ---------------------------------------------------------------- 0 intro
            chapter("intro", "Welcome · the screen")
            cap("This is Mini Maker: make cartoon videos on your phone.")
            await hold(4.5)
            cap("Top: the video stage. Bottom: the timeline. Right: the tool rail.")
            await hold(5)
            cap("The first time you open a tool, a small yellow tip explains it. ✕ closes it.")
            await rail("project", 1.6); await hold(2.6)
            await tap("#mmtip .mmtipx", 0.6)
            await pg.evaluate("window.__mmNoTips=1")   # the rest of the guide without tips (clean screen)
            # ---------------------------------------------------------------- 1 add
            chapter("add", "＋ Add a character")
            cap("Tap ＋ Add on the rail. Start with a Blank Scene.")
            await rail("add", 1.4); await tap("#blank", 1.8); await hold(1.5)
            cap("＋ Character puts a person on the stage.")
            await tap("#addchar", 2.5); await hold(2.0)
            cap("Pick a look (or 🎲 Random) and tap Done: the character stands on the stage.")
            await hold(1.5); await tap("#padd", 2.5); await hold(2.0)
            for i in range(3):
                if await pg.evaluate("!!(window.MM125&&MM125.top&&MM125.top())"): await esc()
            st = await (await pg.query_selector("#stage")).bounding_box()
            cap("Drag the character on the stage to move it.")
            cx, cy = st["x"] + st["width"] * 0.5, st["y"] + st["height"] * 0.62
            await drag(cx, cy, cx - st["width"] * 0.18, cy, 18); await hold(2.2)
            await drag(cx - st["width"] * 0.18, cy, cx + st["width"] * 0.05, cy, 18); await hold(2)
            cap("People and Objects tabs: make your own characters, props and places.")
            await tap("#tab-people", 2.4); await hold(3)
            await tap("#tab-objects", 2.4); await hold(3)
            for i in range(2):
                if await pg.evaluate("!!(window.MM125&&MM125.top&&MM125.top())"): await esc()
            # ---------------------------------------------------------------- 2 animate
            chapter("animate", "◆ Animate: actions & steps")
            cap("◆ Animate: tell the character what to do.")
            await rail("animate", 1.6); await tap("#tab-prompt", 1.5)
            cap("Write it in the Prompt box, like “Man walks and waves”…")
            if await tap("#prompt", 0.5):
                await pg.fill("#prompt", ""); await pg.type("#prompt", "Man walks and waves", delay=70)
            await hold(1.5)
            cap("…and tap Apply. The actions appear on the timeline.")
            await tap("#apply", 2.5); await hold(2)
            cap("Press ▶ Play on the timeline to watch it.")
            await tap("#tlplay", 0.5); await hold(7)
            if await pg.evaluate("/❚/.test(document.getElementById('play').textContent)"): await tap("#tlplay", 0.6)
            cap("◆ Key saves a pose at the playhead. ⭐ Pro opens the full studio.")
            await hold(5)
            # ---------------------------------------------------------------- 3 edit
            chapter("edit", "✂ Edit the timeline")
            cap("✂ Edit: tap a bar on the timeline to pick it.")
            await rail("edit", 1.6)
            await tap('#tlbox [aria-label^="Clip 1"]', 1.6); await hold(1.5)
            cap("Split, Duplicate or Delete it. Undo / Redo are always on the rail.")
            await tap("#tldup", 1.8); await hold(1.5)
            await tap("#tlundo", 1.8); await hold(1.2)
            cap("− / + zoom the timeline. You can also pinch with two fingers.")
            await tap("#zin", 1.0); await tap("#zin", 1.2); await hold(1); await tap("#zout", 1.0); await tap("#zout", 1.2); await hold(1)
            cap("Edit and Colour tabs change size, speed, effects and colours.")
            await tap("#tab-colour", 2.2); await hold(2.5); await tap("#tab-edit", 2.2); await hold(2)
            # ---------------------------------------------------------------- 4 scene
            chapter("scene", "🎥 Scene · 3D view & 3D Scene")
            cap("🎥 Scene: switch the stage between 2D and 3D.")
            await rail("scene", 1.6)
            async with Cut():
                await tap("#v3_3d", 0.3)
                await pg.wait_for_timeout(9000)
            await hold(4)
            await tap("#v3_2d", 2.0); await hold(1.5)
            cap("🎭 3D Scene Script: write who turns, walks or points, then ▶.")
            async with Cut():
                await tap("#mm127open", 0.3)
                await pg.wait_for_timeout(9000)
            await hold(3)
            await tap("#mm127pp", 0.5); await hold(9)
            cap("✕ closes it. Music, the camera and the 3D Studio are here too.")
            await hold(1.5); await tap("#mm127x", 1.5); await hold(2.5)
            # ---------------------------------------------------------------- 5 story
            chapter("story", "🎬 Story → Build Animation")
            cap("🎬 Story: type or paste a story in English, Telugu, Tenglish or Hindi.")
            await rail("story", 1.6)
            if await tap("#mm125story", 0.6):
                await pg.fill("#mm125story", "")
                await pg.type("#mm125story", "Ravi walks into the park. Sita waves at him. \"Hi Ravi!\" says Sita. Ravi laughs.\n\nAt night, a robot attacks the city road. Ravi runs and punches the robot. Sita cheers.", delay=38)
            await hold(1.2)
            cap("Tap 🎬 Build Animation: people, places, moves and voices are made for you.")
            await tap("#mm125build", 0.4)
            async with Cut():
                for i in range(60):
                    await asyncio.sleep(0.5)
                    if await pg.evaluate("()=>{const b=document.getElementById('mm125build'); return !b||!b.disabled;}"): break
                await asyncio.sleep(1.5)
            await hold(2.5)
            cap("Press ▶ Play to watch your story.")
            await tap("#tlplay", 0.5); await hold(7)
            if await pg.evaluate("/❚/.test(document.getElementById('play').textContent)"): await tap("#tlplay", 0.8)
            await hold(1)
            # ---------------------------------------------------------------- 6 multiple scenes (v129)
            chapter("scenes", "🎞 Multiple scenes")
            cap("A new place or time in your story makes a new scene: here, the park by day and the city road at night.")
            await pg.evaluate("()=>{const l=document.getElementById('mm125player'); if(l) l.scrollIntoView({block:'center'});}")
            await hold(5)
            cap("The scene list shows every scene. Tap a scene to jump to it and play it.")
            await tap('#mm125list [data-m125sc="1"]', 0.6); await hold(6)
            if await pg.evaluate("/❚/.test(document.getElementById('play').textContent)"): await tap("#mm125play", 0.6)
            cap("⏮ Prev scene and Next scene ⏭ move between scenes.")
            await tap("#mm125prev", 1.4); await hold(1.5); await tap("#mm125next", 1.4); await hold(1.5); await tap("#mm125prev", 1.4); await hold(1)
            cap("▶ Play here plays scene by scene, with a title card at the start of each scene.")
            await tap("#mm125play", 0.6); await hold(8)
            if await pg.evaluate("/❚/.test(document.getElementById('play').textContent)"): await tap("#mm125play", 0.6)
            cap("Want more scenes? Write more places or times in your story and build again.")
            await hold(5)
            for i in range(2):
                if await pg.evaluate("!!(window.MM125&&MM125.top&&MM125.top())"): await esc()
            # ---------------------------------------------------------------- 7 make film (v130)
            chapter("film", "🎬 Make Film")
            cap("🎬 Make Film (in Story): paste a script, one line each: Name: what they say.")
            await rail("story", 1.2); await tap("#mm130open", 1.5); await hold(3)
            cap("“Scene 2: …” starts a new scene. Plain lines are the narrator, (brackets) are actions.")
            await pg.evaluate("()=>{const t=document.getElementById('mm130txt'); t.value=MM130.SAMPLE; t.scrollIntoView({block:'center'}); t.scrollTop=0;}")
            await hold(6)
            cap("Tap 🎬 Make Film: every character gets an own English voice, then music is added.")
            await pg.evaluate("()=>document.querySelector('#mm130 .mm130bd').scrollTop=0"); await hold(1.5)
            await tap("#mm130go", 0.4)
            async with Cut():
                for i in range(240):
                    if await pg.evaluate("!MM130.api().busy() && MM130.api().playing()"): break
                    await asyncio.sleep(0.5)
            cap("It plays at once. A mouth moves only while that character speaks; the music goes soft under every line.")
            await hold(10)
            cap("Cast: 🔊 hears a voice, 🔀 picks another one for that character.")
            await pg.evaluate("()=>document.getElementById('mm130cast').scrollIntoView({block:'center'})"); await hold(5)
            cap("Tap a scene to jump to it.")
            await tap('#mm130scenes .mm130sc[data-i="1"]', 0.6); await pg.evaluate("()=>document.querySelector('#mm130 .mm130bd').scrollTop=0"); await hold(7)
            await pg.evaluate("()=>MM130.api().pause()")
            cap("📤 Export MP4 makes the film with voices and music, ready to save or share.")
            await hold(5)
            await tap("#mm130x", 1.0)
            # ---------------------------------------------------------------- 8 export
            chapter("export", "📤 Export your video")
            cap("📤 Export: pick the size (and 9:16 for Reels).")
            await rail("export", 1.6); await tap("#tab-export", 1.5); await hold(4)
            cap("Tap Render. Keep the app open until “Your video is ready”, then save or share.")
            await tap("#render", 1.2); await hold(6)
            for i in range(2):
                if await pg.evaluate("!!(window.MM125&&MM125.top&&MM125.top())"): await esc()
            if await pg.evaluate("()=>{const s=document.getElementById('stop'); return !!s&&!s.disabled&&s.offsetParent!==null;}"): await tap("#stop", 1.2)
            await hold(2)
            # ---------------------------------------------------------------- 9 how to
            chapter("howto", "❓ How to? · watch again")
            cap("Forgot something? Tap ❓ How to? on the rail any time.")
            await tap("#howto", 2.2); await hold(2.5)
            cap("Pick a chapter, watch as many times as you like. ✕ closes it.")
            await tap('#mmguide .mmg-ch[data-ch="3"]', 1.5); await hold(3)
            await tap("#mmgx", 1.5)
            cap("Have fun making your videos!")
            await hold(4)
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
