# Mini Maker v129 · records the "3D edit" guide video (with an English voice-over) from the REAL app
# (headless Chromium, phone landscape 915x412). Owner 2026-12-27: ~3 min, 8 chapters (3D switch, Krishna + Arjuna,
# face left / right, actions, shots, timeline, 3D Scene Script, Export), 1080p, a voice-over for every caption,
# in sync with what happens on the screen.
#   python3 guide/tools/record_3dedit.py OUT_DIR VOICE.onnx     (run from the repo root; needs playwright + piper-tts)
# Each caption is spoken first (Piper, offline) so the recorder knows how long it is and never moves on before the
# voice ends. Writes OUT_DIR/frames/*.jpg, OUT_DIR/frames.json, OUT_DIR/captions.json (+ "wav" per caption),
# OUT_DIR/voice/*.wav. guide/tools/make_3dedit.py turns them into guide/edit3d_1080p.mp4.
import asyncio, json, os, sys, time, base64, subprocess, wave
from playwright.async_api import async_playwright

OUT = sys.argv[1] if len(sys.argv) > 1 else "/tmp/edit3d_rec"
VOICE = sys.argv[2] if len(sys.argv) > 2 else "/workspace/work/voice/en_US-lessac-medium.onnx"
SHOTS = os.environ.get("MM_SHOTS")   # dry run: screenshots at each caption into this folder
os.makedirs(OUT + "/frames", exist_ok=True); os.makedirs(OUT + "/voice", exist_ok=True)
W, H = 915, 412
PORT = os.environ.get("MM_PORT", "8767")
DPR = 1920 / W
UA = "Mozilla/5.0 (Linux; Android 14; RMX5116) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36"

# every caption = what the voice says (English). Key -> text.
T = {
 "i1": "This video shows how to make and edit a 3D scene in Mini Maker.",
 "i2": "Tap Add on the rail, then Blank Scene, to start fresh.",
 "i3": "Open Scene and tap 3D. The stage becomes a 3D world.",
 "c1": "Now the people. Tap Add, then the People tab.",
 "c2": "Open Ramayana and Mahabharata, and tap Krishna, then Arjuna.",
 "c3": "Both stand on the 3D stage, and each gets a bar on the timeline.",
 "f1": "To change someone, tap their name on the timeline, then Change look and actions.",
 "f2": "Open Face and pick Right side. Krishna now faces Arjuna.",
 "f3": "Do the same for Arjuna with Left side, so the two face each other.",
 "a1": "Open Action and tap an action, like Hi. Arjuna greets Krishna.",
 "a2": "Back to Krishna. For moves that follow each other, use Action steps.",
 "a3": "Set From and To in seconds, pick an action, and tap Add Action.",
 "a4": "Krishna waves first, then nods. Each step plays in turn.",
 "s1": "Shot sets how close the camera is: Wide, Full, Mid shot or Close-up.",
 "s2": "In Scene, Camera turns the 3D view: Front, Left three quarter, High or Low.",
 "t1": "Tap Done when you finish editing.",
 "t2": "Press Play on the timeline to watch your scene.",
 "t3": "In Edit, tap a bar to pick it. Zoom with minus and plus.",
 "x1": "For more control, open 3D Scene Script in Scene.",
 "x2": "Write one action per line: A turn to B, A walk to B, D point at C.",
 "x3": "Press Play, and the people act out each line in order.",
 "x4": "The X closes it and takes you back to your video.",
 "e1": "Last, Export. Pick the size, or nine by sixteen for Reels.",
 "e2": "Tap Render, and keep the app open until your video is ready.",
 "e3": "Then save or share it. Have fun making 3D videos!",
}
DUR = {}
def tts():
    for k, txt in T.items():
        f = OUT + "/voice/%s.wav" % k
        if not os.path.exists(f):
            subprocess.run([sys.executable, "-m", "piper", "-m", VOICE, "-f", f, "--length-scale", "1.0", "--sentence-silence", "0.25"],
                           input=txt.encode(), check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        with wave.open(f) as w: DUR[k] = w.getnframes() / w.getframerate()
    print("voice total %.1f s" % sum(DUR.values()))

frames = []; cuts = []; caps = []; keeps = []
state = {"cut": False, "n": 0, "chap": ("intro", ""), "last": None}
def vt(t): return t - T0 - sum(min(b, t) - a for a, b in cuts if a < t)

async def main():
    global T0
    tts()
    root = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
    srv = subprocess.Popen([sys.executable, os.path.join(root, "studio/tests/srv.py"), PORT], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    await asyncio.sleep(1)
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist",
                                              "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required", "--window-size=%d,%d" % (W, H)])
            ctx = await b.new_context(viewport={"width": W, "height": H}, has_touch=True, is_mobile=True, device_scale_factor=DPR, user_agent=UA)
            pg = await ctx.new_page()
            errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
            cdp = await ctx.new_cdp_session(pg)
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
                await asyncio.sleep(0.15)
                bb = await el.bounding_box()
                if not bb or bb["width"] < 1: print("hidden", sel); return False
                await touch(bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2)
                await asyncio.sleep(wait); return True
            async def tapvis(sel, wait=0.8, text=None):   # the first VISIBLE match (a popup can hold a copy of a panel's button)
                n = await pg.evaluate("""([s,t])=>{const v=[...document.querySelectorAll(s)].filter(e=>{const r=e.getBoundingClientRect(); return r.width>2&&r.height>2&&(!t||e.textContent.trim()===t);});
                  document.querySelectorAll('[data-recv]').forEach(e=>e.removeAttribute('data-recv')); if(!v.length) return 0; v[0].setAttribute('data-recv','1'); v[0].scrollIntoView({block:'nearest',inline:'nearest'}); return v.length;}""", [sel, text])
                if not n: print("no visible", sel); return False
                return await tap('[data-recv="1"]', wait)
            async def acc(label, wait=0.9):   # open an accordion group in the People panel (only if shut)
                sel = '#panel-people button.x-acc'
                i = await pg.evaluate("([s,l])=>[...document.querySelectorAll(s)].findIndex(b=>b.textContent.trim()===l)", [sel, label])
                if i < 0: print("no acc", label); return False
                if await pg.evaluate("([s,i])=>document.querySelectorAll(s)[i].getAttribute('aria-expanded')==='true'", [sel, i]): return True
                await pg.evaluate("([s,i])=>document.querySelectorAll(s)[i].setAttribute('data-rec',i)", [sel, i])
                return await tap('#panel-people button.x-acc[data-rec="%d"]' % i, wait)
            def chapter(k, title): state["chap"] = (k, title)
            async def voice_done():   # never start the next caption before the last voice line has ended
                if state["last"]:
                    k, t0 = state["last"]
                    while vt(time.time()) - vt(t0) < DUR[k] + 0.35: await asyncio.sleep(0.05)
            async def cap(k):
                await voice_done()
                now = time.time(); state["last"] = (k, now)
                caps.append((now, state["chap"][0], state["chap"][1], T[k], k))
                if SHOTS:
                    os.makedirs(SHOTS, exist_ok=True); await asyncio.sleep(0.6); await pg.screenshot(path="%s/%02d_%s.png" % (SHOTS, len(caps), k))
            async def hold(s): await asyncio.sleep(s)
            class Keep:   # real-time parts (playback): make_3dedit.py never fast-forwards these
                async def __aenter__(self): self.a = time.time()
                async def __aexit__(self, *a): keeps.append([self.a, time.time()])
            class Cut:
                async def __aenter__(self): state["cut"] = True; self.a = time.time()
                async def __aexit__(self, *a):
                    await asyncio.sleep(0.3); cuts.append([self.a, time.time()]); state["cut"] = False
                    await pg.evaluate("document.body.style.outline='0px solid transparent'")
            async def rail(g, wait=0.9): return await tap('#mmrail [data-rail="%s"]' % g, wait)
            async def esc(): await pg.keyboard.press("Escape"); await asyncio.sleep(0.4)
            async def pops():
                for i in range(3):
                    if await pg.evaluate("!!(window.MM125&&MM125.top&&MM125.top())"): await esc()
            async def playing(): return await pg.evaluate("/❚/.test(document.getElementById('play').textContent)")

            # ---------------- start (left out of the video): fresh project, no tips, Lite OFF (full 3D look)
            state["cut"] = True
            await pg.goto("http://localhost:%s/index.html" % PORT); await asyncio.sleep(3)
            await pg.evaluate("async()=>{ try{localStorage.setItem('mm-v129-lite','off'); localStorage.removeItem('mm-v127-script');}catch(e){} try{ MMGuide.resetTips(); await HSdrafts.fresh(); }catch(e){} }")
            await pg.reload(); await asyncio.sleep(5)
            await pg.evaluate("()=>{ window.__mmNoTips=1; try{MMScript.state().voice=false;}catch(e){} const t=window.MMGuide&&MMGuide.tip&&MMGuide.tip(); if(t) MMGuide.hideTip(); }")
            print("lite", await pg.evaluate("window.MM_LITE"))
            await cdp.send("Page.startScreencast", {"format": "jpeg", "quality": 82, "maxWidth": 1920, "maxHeight": 1000, "everyNthFrame": 1})
            await asyncio.sleep(1.0)
            T0 = time.time(); state["cut"] = False
            await pg.evaluate("document.body.style.outline='0px solid transparent'")

            # ---------------- 1 3D switch
            chapter("3d", "🎥 Switch to 3D")
            await cap("i1"); await hold(2)
            await cap("i2"); await rail("add", 1.2); await tap("#blank", 1.5)
            await cap("i3"); await rail("scene", 1.4)
            async with Cut():
                await tap("#v3_3d", 0.3); await pg.wait_for_timeout(9000)
            await hold(2.5)
            # ---------------- 2 Krishna + Arjuna
            chapter("cast", "🪷 Add Krishna + Arjuna")
            await cap("c1"); await rail("add", 1.0); await tap("#tab-people", 1.2)
            await pg.evaluate("()=>{const d=document.getElementById('pdur'); if(d) d.value=12;}")   # long bars: on screen for the whole demo
            await cap("c2"); await acc("Ramayana & Mahabharata", 0.8)
            await tap('[data-epic="Krishna"]', 0.6)
            async with Cut(): await pg.wait_for_timeout(2500)
            await tap('[data-epic="Arjuna"]', 0.6)
            async with Cut():   # a little more room between the two (Krishna was cut by the left edge at 0.25)
                await pg.evaluate("()=>{const k=chars.find(c=>c.name==='Krishna'), a=chars.find(c=>c.name==='Arjuna'); if(k) k.x=0.36; if(a) a.x=0.64; try{HS.drawNow()}catch(e){}}")
                await pg.wait_for_timeout(2500)
            await cap("c3"); await hold(1.0)
            # ---------------- 3 face left / right
            async def pick(name, show=True):   # timeline name -> Edit -> Change look/actions = edit that person in People
                async def go():
                    await pg.evaluate("([n])=>{document.querySelectorAll('#tltrack .x-thn').forEach(e=>{if(e.textContent.trim()===n) e.setAttribute('data-rec',n)})}", [name])
                    await tap('#tltrack .x-thn[data-rec="%s"]' % name, 0.9)
                    if not await tapvis('button', 1.4, "Change look/actions"):
                        await tap("#edopen", 1.2); await tapvis('button', 1.4, "Change look/actions")
                    if SHOTS: await pg.screenshot(path="%s/pick_%s.png" % (SHOTS, name))
                if show: await go()
                else:
                    async with Cut(): await go(); await pg.wait_for_timeout(600)
            chapter("face", "↔ Face left / right")
            await cap("f1"); await pick("Krishna")
            await cap("f2"); await acc("Face", 0.8); await tap('#pact [data-pf="right"]', 1.5)
            await cap("f3"); await pick("Arjuna", False); await acc("Face", 0.6); await tap('#pact [data-pf="left"]', 1.5)
            # ---------------- 4 actions + steps
            if os.environ.get("MM_STOP") == "face": raise SystemExit("stop")
            chapter("acts", "◆ Actions & steps")
            await cap("a1"); await acc("Action", 0.8); await tap('#pact [data-pa="Hi"]', 2.0)
            await cap("a2"); await pick("Krishna", False); await acc("Action steps", 0.8)
            await cap("a3")
            await pg.fill("#psf", "0"); await pg.fill("#pst", "3")
            await acc("Action", 0.5); await tap('#pact [data-pa="Wave"]', 0.6)
            await acc("Action steps", 0.5); await tap("#pstadd", 0.8)
            async with Cut():
                await pg.fill("#psf", "3"); await pg.fill("#pst", "6")
                await acc("Action", 0.3); await tap('#pact [data-pa="Nod"]', 0.4)
                await acc("Action steps", 0.3); await tap("#pstadd", 0.6)
            await hold(0.8)
            await cap("a4")
            async with Keep(): await tap("#tlplay", 0.5); await hold(6)
            if await playing(): await tap("#tlplay", 0.5)
            # ---------------- 5 shots
            chapter("shots", "🎬 Camera shots")
            await cap("s1"); await acc("Shot", 0.8); await tap('#pact [data-ps="mid"]', 1.8); await tap('#pact [data-ps="close"]', 1.8); await tap('#pact [data-ps="full"]', 1.2)
            await cap("s2"); await rail("scene", 1.0)
            for v in ["tql", "high", "front"]:
                await pg.select_option("#v3ang", v); await hold(1.6)
            # ---------------- 6 timeline
            chapter("timeline", "▶ Timeline & play")
            await cap("t1"); await rail("add", 0.8); await tap("#tab-people", 0.8); await tap("#pedit", 1.2)
            await cap("t2")
            async with Keep(): await tap("#tlplay", 0.5); await hold(6.5)
            if await playing(): await tap("#tlplay", 0.6)
            await cap("t3"); await rail("edit", 1.2)
            await tap("#zin", 0.9); await tap("#zin", 1.0); await tap("#zout", 0.9); await tap("#zout", 1.0)
            # ---------------- 7 3D Scene Script
            chapter("script", "🎭 3D Scene Script")
            await cap("x1"); await rail("scene", 1.2)
            async with Cut():
                await tap("#mm127open", 0.3); await pg.wait_for_timeout(9000)
            await hold(1)
            await cap("x2"); await tap("#mm127en", 1.0); await pg.evaluate("()=>{const t=document.getElementById('mm127txt'); t.scrollTop=0;}"); await hold(1)
            await cap("x3")
            async with Keep(): await tap("#mm127pp", 0.5); await hold(12)
            await cap("x4"); await hold(1.5); await tap("#mm127x", 1.5)
            # ---------------- 8 export
            chapter("export", "📤 Export")
            await cap("e1"); await rail("export", 1.4); await tap("#tab-export", 1.5)
            await cap("e2"); await tap("#render", 1.2); await hold(3)
            await pops()
            if await pg.evaluate("()=>{const s=document.getElementById('stop'); return !!s&&!s.disabled&&s.offsetParent!==null;}"): await tap("#stop", 1.2)
            await cap("e3"); await hold(1.0)
            await voice_done(); await hold(0.8)
            Tend = time.time()
            await cdp.send("Page.stopScreencast")
            print("page errors", errs[:8])
            await b.close()
    finally:
        srv.terminate()
    fr = [{"t": round(vt(t), 3), "f": f} for t, f in frames]
    json.dump({"frames": fr, "end": round(vt(Tend), 3), "keep": [[round(vt(a), 3), round(vt(b), 3)] for a, b in keeps]}, open(OUT + "/frames.json", "w"))
    json.dump([{"t": round(vt(t), 3), "k": k, "title": ti, "en": en, "te": "", "wav": "voice/%s.wav" % key, "dur": round(DUR[key], 3)}
               for t, k, ti, en, key in caps], open(OUT + "/captions.json", "w"), ensure_ascii=False, indent=1)
    print("frames", len(fr), "video length", round(vt(Tend), 1), "s")

asyncio.run(main())
