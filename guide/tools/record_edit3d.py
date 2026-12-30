# Mini Maker · records the "3D edit" video (guide/edit3d_1080p.mp4) from the REAL app (headless Chromium, 915x412).
# Owner plan (STORY block): ~3 min, 8 chapters, English captions: 3D switch, add Krishna + Arjuna, face left / right,
# actions, shots (camera angle + zoom), timeline, 3D Scene Script, Export. Same harness as record_guide.py.
#   python3 guide/tools/record_edit3d.py OUT_DIR   then   python3 guide/tools/make_edit3d.py OUT_DIR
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
PORT = os.environ.get("MM_PORT", "8768")   # not the tests' 8766, so a test can run while the guide records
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

            async def pick(sel, val, wait=1.2):
                await tap(sel, 0.4)
                await pg.select_option(sel, val); await pg.evaluate("s=>document.querySelector(s).dispatchEvent(new Event('change',{bubbles:true}))", sel)
                await asyncio.sleep(wait)
            async def slide(sel, val, wait=1.0):
                await pg.evaluate("([s,v])=>{const e=document.querySelector(s); e.value=v; e.dispatchEvent(new Event('input',{bubbles:true})); e.dispatchEvent(new Event('change',{bubbles:true}));}", [sel, val])
                await asyncio.sleep(wait)
            async def prompt(text, wait=2.5):
                await rail("animate", 1.0); await tap("#tab-prompt", 0.8)
                if await tap("#prompt", 0.4):
                    await pg.fill("#prompt", ""); await pg.type("#prompt", text, delay=55)
                await asyncio.sleep(0.8); await tap("#apply", wait)
            async def play(s):
                await tap("#tlplay", 0.4); await hold(s)
                if await pg.evaluate("/❚/.test(document.getElementById('play').textContent)"): await tap("#tlplay", 0.6)
            async def closepops():
                for i in range(3):
                    if await pg.evaluate("!!(window.MM125&&MM125.top&&MM125.top())"): await esc()
            await pg.evaluate("window.__mmNoTips=1")
            # ---------------------------------------------------------------- 1 3D switch
            chapter("v3d", "🧊 Switch to 3D")
            cap("Make a 3D scene in Mini Maker. Start with ＋ Add → Blank Scene.")
            await rail("add", 1.2); await tap("#blank", 1.8); await hold(1.5)
            cap("🎥 Scene on the rail → tap 3D. The stage becomes a 3D set.")
            await rail("scene", 1.4)
            async with Cut():
                await tap("#v3_3d", 0.3); await pg.wait_for_timeout(9000)
            await hold(3)
            cap("Set picks the place: Park, Road, Room or Studio.")
            await pick("#v3env", "road", 3); await pick("#v3env", "park", 3)
            # ---------------------------------------------------------------- 2 add Krishna + Arjuna
            chapter("cast", "🏹 Add Krishna and Arjuna")
            cap("＋ Add → People: the Ramayana & Mahabharata characters are ready to use.")
            await rail("add", 1.2); await tap("#tab-people", 1.6); await hold(1.5)
            cap("Tap Krishna, then Arjuna. Each one comes with the right look and clothes.")
            async with Cut():
                await pg.evaluate("()=>{const b=[...document.querySelectorAll('[data-epic]')].find(x=>x.getAttribute('data-epic')==='Krishna'); if(b) b.click();}")
                await pg.wait_for_timeout(6000)
            await hold(3)
            async with Cut():
                await pg.evaluate("()=>{const b=[...document.querySelectorAll('[data-epic]')].find(x=>x.getAttribute('data-epic')==='Arjuna'); if(b) b.click();}")
                await pg.wait_for_timeout(6000)
            await hold(3.5)
            await closepops()
            cap("Each character gets its own row on the timeline.")
            await hold(4)
            async def editchar(i, wait=1.0):
                # v133: the People list is hidden since v86; the real way is a tap on the character's name on its timeline bar
                okb = await pg.evaluate("""i=>{const c=window.chars[i]; const bar=[...document.querySelectorAll('#tltrack *')].find(e=>e._it&&e._it.kind==='char'&&e._it.ref===c);
                  const sp=bar&&bar.querySelector('span'); if(!sp) return false; sp.id='__cbar'+i; return true;}""", i)
                if okb and await tap("#__cbar%d" % i, wait):
                    # the bar's tools open; "Change look/actions" opens the People editor for that character
                    if await pg.evaluate("""()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='Change look/actions'&&x.getBoundingClientRect().width>0); if(!b) return false; b.id='__clook'; return true;}"""):
                        await tap("#__clook", wait)
                else:
                    await pg.evaluate("i=>window.HSopenChar(window.chars[i])", i); await asyncio.sleep(wait)
                if not await pg.evaluate("i=>{const b=document.querySelector('#plist li.is-edit [data-ed]'); return !!b&&+b.dataset.ed===i;}", i):
                    await pg.evaluate("i=>window.HSopenChar(window.chars[i])", i); await asyncio.sleep(wait)
            async def section(name):
                ok = await pg.evaluate("n=>{const b=[...document.querySelectorAll('#pact > button')].find(x=>x.textContent.trim()===n); if(!b) return false; const s=b.nextElementSibling; return !!(s&&s.offsetParent);}", name)
                if not ok:
                    await pg.evaluate("n=>{const b=[...document.querySelectorAll('#pact > button')].find(x=>x.textContent.trim()===n); if(b){ b.id=b.id||('__sec_'+n.replace(/\\W/g,'')); }}", name)
                    await tap("#__sec_" + "".join(ch for ch in name if ch.isalnum()), 0.8)
            # ---------------------------------------------------------------- 3 face left / right + position
            chapter("face", "↔ Place and face")
            st = await (await pg.query_selector("#stage")).bounding_box()
            cap("Drag a character on the stage to move it.")
            cx, cy = st["x"] + st["width"] * 0.42, st["y"] + st["height"] * 0.62
            await drag(cx, cy, cx - st["width"] * 0.08, cy, 18); await hold(2.2)
            cap("Tap Krishna's name on the timeline, then Change look/actions. Open Face and pick Right side.")
            await editchar(0); await section("Face"); await tap('[data-pf="right"]', 1.6); await tap("#pedit", 1.6); await hold(1)
            cap("Same for Arjuna: pick Left side. They face each other, ready to talk.")
            await editchar(1); await section("Face"); await tap('[data-pf="left"]', 1.6); await tap("#pedit", 1.6); await hold(3)
            # ---------------------------------------------------------------- 4 actions
            chapter("actions", "◆ Actions")
            cap("In the same editor, Action gives a move: here Arjuna waves.")
            await editchar(1); await section("Action"); await tap('[data-pa="Wave"]', 1.6)
            cap("Shot picks how close the camera is for that character: Wide, Mid shot, Close-up.")
            await section("Shot"); await tap('[data-ps="mid"]', 1.8); await tap("#pedit", 1.4)
            cap("Or just write it: ◆ Animate → Prompt, “Krishna points”, then Apply.")
            await prompt("Krishna points", 2.2)
            cap("▶ Play to watch the moves together.")
            await play(7)
            # ---------------------------------------------------------------- 5 shots
            chapter("shots", "🎬 Camera shots")
            await rail("scene", 1.2)
            cap("Camera: Front, Left 3/4, Right 3/4, Side, High, Low or Top.")
            for v in ("tql", "tqr", "high", "low", "front"): await pick("#v3ang", v, 2.4)
            cap("Zoom in for a close shot, out for a wide shot.")
            await slide("#v3zoom", "1.8", 2.5); await slide("#v3zoom", "0.7", 2.5); await slide("#v3zoom", "1", 1.5)
            cap("Height lifts the camera. Reset camera puts it back.")
            await slide("#v3h", "2.5", 2.2); await tap("#v3reset", 2.2)
            # ---------------------------------------------------------------- 6 timeline
            chapter("timeline", "✂ Timeline")
            cap("✂ Edit: tap a bar on the timeline to pick it.")
            await rail("edit", 1.2); await tap('#tlbox [aria-label^="Character Arjuna"]', 1.6); await hold(1.2)
            cap("Duplicate copies it, Delete removes it, Undo brings it back.")
            await tap("#tldup", 1.8); await tap("#tlundo", 1.8); await hold(1)
            cap("− / + zoom the timeline, then ▶ Play.")
            await tap("#zin", 1.0); await tap("#zin", 1.0); await tap("#zout", 1.0); await tap("#zout", 1.0)
            await play(5)
            # ---------------------------------------------------------------- 7 3D Scene Script
            chapter("script", "🎭 3D Scene Script")
            cap("🎥 Scene → 🎭 3D Scene Script: one line per move, for people A, B, C, D.")
            await rail("scene", 1.2)
            async with Cut():
                await tap("#mm127open", 0.3); await pg.wait_for_timeout(9000)
            await hold(2)
            cap("Write lines like “A turn to B”, “A walk to B”, “C kick D”.")
            if await tap("#mm127txt", 0.4):
                await pg.fill("#mm127txt", ""); await pg.type("#mm127txt", 'A turn to B\nB turn to A\nA walk to B\nB point at A "Listen!"\nA wave at B', delay=45)
            await hold(1)
            cap("▶ plays it, ❚❚ pauses, ⟲ replays from the start.")
            await tap("#mm127pp", 0.4); await hold(6); await tap("#mm127pp", 1.2); await hold(1.2); await tap("#mm127rep", 0.4); await hold(7)
            await tap("#mm127x", 1.5); await closepops()
            # ---------------------------------------------------------------- 8 export
            chapter("export", "📤 Export 720p")
            cap("📤 Export: pick 720p and tap Render.")
            await rail("export", 1.2); await tap("#tab-export", 1.5); await hold(3)
            cap("Keep the app open until “Your video is ready”, then save or share.")
            await tap("#render", 1.2); await hold(6)
            await closepops()
            if await pg.evaluate("()=>{const s=document.getElementById('stop'); return !!s&&!s.disabled&&s.offsetParent!==null;}"): await tap("#stop", 1.2)
            cap("That's 3D editing in Mini Maker. Have fun!")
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
