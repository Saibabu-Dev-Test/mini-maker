# Mini Maker · records the "How this film was made" guide (docs/howto/howto_film.mp4) from the REAL app, with an English
# voice-over (Piper, offline) for every caption. Owner 2026-12-29: "as per screenshot aa video ela chesavo guidance video chey,
# which tools used, how maintained timeline, key, etc, 2d and 3d lo and with art rig also."
# Built on record_3dedit.py (v129): headless Chromium, phone landscape 915x412, CDP screencast frames; each caption is spoken
# first so the recorder never moves on before its voice ends; Cut() = waits left out of the video; Keep() = real-time parts.
#   python3 guide/tools/record_howto.py RUN OUT_DIR [VOICE.onnx]      RUN = tools | keys2d | three | artrig
#   (run from the repo root; MM_PORT default 8792; MM_SHOTS=dir = dry run screenshot at every caption)
# Writes OUT_DIR/frames/*.jpg, OUT_DIR/frames.json, OUT_DIR/captions.json (+ "wav" per caption), OUT_DIR/voice/*.wav.
# guide/tools/make_howto.py joins the runs, the code cards and the film clips into docs/howto/howto_film.mp4.
import asyncio, json, os, sys, time, base64, subprocess, wave
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(__file__))
from howto_text import T, SAY, voice_file

RUN = sys.argv[1]
OUT = sys.argv[2] if len(sys.argv) > 2 else "/tmp/howto_" + RUN
VOICE = sys.argv[3] if len(sys.argv) > 3 else "/workspace/work/voice/en_US-lessac-medium.onnx"
SHOTS = os.environ.get("MM_SHOTS")
os.makedirs(OUT + "/frames", exist_ok=True)
W, H = 915, 412
PORT = os.environ.get("MM_PORT", "8792")
DPR = 1920 / W
UA = "Mozilla/5.0 (Linux; Android 14; RMX5116) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36"
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
DUR = {}
frames = []; cuts = []; caps = []; keeps = []
state = {"cut": False, "n": 0, "chap": ("intro", ""), "last": None}
def vt(t): return t - T0 - sum(min(b, t) - a for a, b in cuts if a < t)

DRIVER = open(os.path.join(ROOT, "stories/film/own/driver_billionaire_te.txt"), encoding="utf-8").read()
MEERA = ("# A New Start @car:Ravi\n"
         "Ravi drives Meera home after work.\n"
         "Ravi: Meera, why are you so quiet today?\n"
         "Meera (sad): I did not get the job. I feel so tired.\n"
         "Ravi: Don't worry. A better job is coming for you.\n"
         "Meera (happy): Thank you, Ravi. I feel better now.")
STORY2D = ('Ramu drives the car on the city road. Raju sits in the back and smiles. '
           '"Ramu, what do you want today?" says Raju. Ramu laughs and waves.')

async def main():
    global T0
    srv = subprocess.Popen([sys.executable, os.path.join(ROOT, "studio/tests/srv.py"), PORT], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    await asyncio.sleep(1)
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist",
                                              "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required", "--window-size=%d,%d" % (W, H)])
            ctx = await b.new_context(viewport={"width": W, "height": H}, has_touch=True, is_mobile=True, device_scale_factor=DPR, user_agent=UA)
            tb = "http://localhost:%s/studio/tests/_tts/" % PORT
            await ctx.add_init_script("window.__mmTtsBase=%s;" % json.dumps({"ort": tb + "ort/", "ph": tb + "piper/", "hf": tb + "hf/"}))
            # the Pro options without the pay sheet (as studio/tests/run.py; the owner has everything free)
            await ctx.add_init_script("try{if(!localStorage.getItem('mm-v111-init')){localStorage.setItem('mm-v111-init','1');localStorage.setItem('mm-unlock2-test',JSON.stringify({pro:{test:1,exp:Date.now()+30*864e5},vids:{}}));}}catch(e){}")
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

            async def dot(x, y):
                await pg.evaluate("""([x,y])=>{let d=document.getElementById('__tapdot'); if(!d){d=document.createElement('div');d.id='__tapdot';
                  d.style.cssText='position:fixed;z-index:2147483647;pointer-events:none;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;border:3px solid #fff;background:rgba(255,214,10,.55);box-shadow:0 0 0 2px rgba(0,0,0,.5);transition:opacity .5s;';
                  document.documentElement.appendChild(d);} d.style.left=x+'px'; d.style.top=y+'px'; d.style.opacity='1'; clearTimeout(window.__tapT); window.__tapT=setTimeout(()=>d.style.opacity='0',650);}""", [x, y])
            async def touch(x, y):
                await dot(x, y); await asyncio.sleep(0.25)
                await cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x, "y": y}]})
                await asyncio.sleep(0.05)
                await cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
            async def box(sel):
                el = await pg.query_selector(sel)
                if not el: return None
                try: await el.scroll_into_view_if_needed(timeout=2000)
                except Exception: pass
                await asyncio.sleep(0.1)
                bb = await el.bounding_box()
                return bb if bb and bb["width"] >= 1 else None
            async def tap(sel, wait=0.8):
                bb = await box(sel)
                if not bb: print("missing/hidden", sel, flush=True); return False
                await touch(bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2)
                await asyncio.sleep(wait); return True
            async def point(sel, wait=0.3):   # show the tap dot on an element (the value itself is set by JS events)
                bb = await box(sel)
                if bb: await dot(bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2)
                await asyncio.sleep(wait)
            async def tapvis(sel, wait=0.8, text=None):
                n = await pg.evaluate("""([s,t])=>{const v=[...document.querySelectorAll(s)].filter(e=>{const r=e.getBoundingClientRect(); return r.width>2&&r.height>2&&(!t||e.textContent.trim()===t);});
                  document.querySelectorAll('[data-recv]').forEach(e=>e.removeAttribute('data-recv')); if(!v.length) return 0; v[0].setAttribute('data-recv','1'); v[0].scrollIntoView({block:'nearest',inline:'nearest'}); return v.length;}""", [sel, text])
                if not n: print("no visible", sel, text, flush=True); return False
                return await tap('[data-recv="1"]', wait)
            async def acc(label, wait=0.9):
                sel = '#panel-people button.x-acc'
                i = await pg.evaluate("([s,l])=>[...document.querySelectorAll(s)].findIndex(b=>b.textContent.trim()===l)", [sel, label])
                if i < 0: print("no acc", label, flush=True); return False
                if await pg.evaluate("([s,i])=>document.querySelectorAll(s)[i].getAttribute('aria-expanded')==='true'", [sel, i]): return True
                await pg.evaluate("([s,i])=>document.querySelectorAll(s)[i].setAttribute('data-rec',i)", [sel, i])
                return await tap('#panel-people button.x-acc[data-rec="%d"]' % i, wait)
            def chapter(k, title): state["chap"] = (k, title)
            async def voice_done():
                if state["last"]:
                    k, t0 = state["last"]
                    while vt(time.time()) - vt(t0) < DUR[k] + 0.35: await asyncio.sleep(0.05)
            async def cap(k):
                await voice_done()
                now = time.time(); state["last"] = (k, now)
                caps.append((now, state["chap"][0], state["chap"][1], T[k], k))
                print("cap", k, round(vt(now), 1), flush=True)
                if SHOTS:
                    os.makedirs(SHOTS, exist_ok=True); await asyncio.sleep(0.6); await pg.screenshot(path="%s/%s_%02d_%s.png" % (SHOTS, RUN, len(caps), k))
            async def shot(name):
                if SHOTS: await pg.screenshot(path="%s/%s_x_%s.png" % (SHOTS, RUN, name))
            async def hold(s): await asyncio.sleep(s)
            class Keep:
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
            async def waitjs(js, secs):
                t = time.time()
                while time.time() - t < secs:
                    if await pg.evaluate(js): return True
                    await asyncio.sleep(0.5)
                return False
            async def setsel(sel, v):
                await pg.evaluate("([s,v])=>{const e=document.querySelector(s); e.value=v; e.dispatchEvent(new Event('change',{bubbles:true}));}", [sel, v])
            async def settext(sel, txt, typed=False):
                await pg.evaluate("(s)=>{const t=document.querySelector(s); t.scrollIntoView({block:'center'}); t.value=''; t.focus();}", sel)
                lines = txt.split("\n") if typed else [txt]
                for i in range(1, len(lines) + 1):
                    await pg.evaluate("([s,v])=>{const t=document.querySelector(s); t.value=v; t.scrollTop=t.scrollHeight; t.dispatchEvent(new Event('input',{bubbles:true}));}", [sel, "\n".join(lines[:i])])
                    if typed: await asyncio.sleep(0.25)
            async def fseek(fr):
                await point("#mmf-seek", 0.2)
                await pg.evaluate("(f)=>{const s=document.getElementById('mmf-seek'); s.value=String(+s.max*f); s.dispatchEvent(new Event('input',{bubbles:true}));}", fr)

            # ---------------- start (left out): fresh project, no tips, Lite OFF
            state["cut"] = True
            await pg.goto("http://localhost:%s/index.html" % PORT); await asyncio.sleep(3)
            await pg.evaluate("async()=>{ try{localStorage.setItem('mm-v129-lite','off'); localStorage.removeItem('mm-v127-script'); localStorage.removeItem('mm-v130-film');}catch(e){} try{ MMGuide.resetTips(); await HSdrafts.fresh(); }catch(e){} }")
            await pg.reload(); await asyncio.sleep(5)
            await pg.evaluate("()=>{ window.__mmNoTips=1; try{MMScript.state().voice=false;}catch(e){} const t=window.MMGuide&&MMGuide.tip&&MMGuide.tip(); if(t) MMGuide.hideTip(); }")
            await cdp.send("Page.startScreencast", {"format": "jpeg", "quality": 82, "maxWidth": 1920, "maxHeight": 1000, "everyNthFrame": 1})
            await asyncio.sleep(1.0)
            T0 = time.time(); state["cut"] = False
            await pg.evaluate("document.body.style.outline='0px solid transparent'")

            if RUN == "tools":
                # ---------- 2 tools: the Make Film screen and its story syntax
                chapter("tools", "🧰 Tools used")
                await cap("t1"); await rail("story", 1.4); await tap("#mkfilm", 1.5)
                await waitjs("!!document.getElementById('mmf-src')&&document.getElementById('mmf-src').options.length>1", 30); await hold(1.0)
                await cap("t2"); await point("#mmf-src", 0.5); await setsel("#mmf-src", "own"); await hold(0.8)
                await settext("#mmf-own", DRIVER, True); await hold(0.5)
                await pg.evaluate("()=>{const t=document.getElementById('mmf-own'); t.scrollTop=0;}")
                await cap("t3"); await hold(1.0)
                await cap("t4"); await pg.evaluate("()=>{const t=document.getElementById('mmf-own'); t.scrollTop=t.scrollHeight*0.45;}")
                await cap("t5"); await pg.evaluate("document.getElementById('mmf-lang').scrollIntoView({block:'center'})")
                await point("#mmf-lang", 0.4); await setsel("#mmf-lang", "te"); await hold(1.2)
                await pg.evaluate("document.getElementById('mmf-castbox').scrollIntoView({block:'center'})"); await hold(0.6)
                await point('select[data-rig="రాము"]', 0.3); await setsel('select[data-rig="రాము"]', "man"); await hold(0.8)
                await point('select[data-rig="బిలియనీర్"]', 0.3); await setsel('select[data-rig="బిలియనీర్"]', "oldman"); await hold(0.8)
                await cap("t6"); await pg.evaluate("document.getElementById('mmf-music').scrollIntoView({block:'center'})"); await hold(1)
                # ---------- 3 timeline: build -> voice lengths drive the shots, preview + seek
                chapter("timeline", "⏱ Timeline")
                await cap("l1"); await tap("#mmf-make", 1.0); await hold(1.5)
                async with Cut():
                    await waitjs("MMFILM.state().ready||/⚠/.test(document.getElementById('mmf-st').textContent)", 900)
                print("status", await pg.evaluate("document.getElementById('mmf-st').textContent"), flush=True)
                await pg.evaluate("document.getElementById('mmf-st').scrollIntoView({block:'center'})")
                await cap("l2"); await hold(1)
                await pg.evaluate("document.getElementById('mmf-cv').scrollIntoView({block:'center'})")
                await cap("l3"); await fseek(0.095); await hold(0.8)   # the first dialogue line, so the lip sync shows
                async with Keep():
                    await tap("#mmf-play", 0.5); await hold(4)
                    await cap("l4"); await hold(3)
                    await voice_done(); await tap("#mmf-play", 0.5)
                await cap("l5"); await fseek(0.36); await hold(2.0); await fseek(0.72); await hold(2.0)
                await cap("l6"); await fseek(0.88); await hold(1)
                async with Keep():
                    await tap("#mmf-play", 0.5); await hold(5); await voice_done(); await tap("#mmf-play", 0.5)
                await voice_done(); await hold(0.6)

            elif RUN == "keys2d":
                # ---------- 4 keys by hand in the main editor
                chapter("keys", "◆ Keys")
                await cap("k3"); await rail("add", 1.2); await tap("#blank", 1.5); await tap("#addchar", 2.0); await tap("#padd", 2.0); await pops()
                await shot("afterchar")
                name = await pg.evaluate("()=>{try{return chars[chars.length-1].name}catch(e){return null}}")
                print("char", name, flush=True)
                await pg.evaluate("([n])=>{document.querySelectorAll('#tltrack .x-thn').forEach(e=>{if(e.textContent.trim()===n) e.setAttribute('data-rec','c1')})}", [name])
                if not await tap('#tltrack .x-thn[data-rec="c1"]', 1.0):
                    await pg.evaluate("()=>{try{HSlayers.select('char',chars[chars.length-1])}catch(e){}}")
                await pops(); await shot("selected")
                await cap("k4"); await rail("animate", 1.0)
                await pg.evaluate("()=>{const c=chars[chars.length-1]; HS.seek((+c.a||0)+1.0); try{HS.drawTimeline()}catch(e){}}"); await hold(0.6)
                await tap("#tlkey", 1.0)
                await pg.evaluate("()=>{const c=chars[chars.length-1]; HS.seek((+c.a||0)+2.5); try{HS.drawTimeline()}catch(e){}}"); await hold(0.5)
                await tap("#tlkey", 1.0); await pg.evaluate("()=>{try{MMKeys.refresh()}catch(e){}}"); await shot("keys")
                await cap("k5")
                await rail("edit", 1.0); await tap("#edopen", 1.2)
                await pg.evaluate("()=>{const d=document.getElementById('mm7pose'); if(d){d.open=true; d.scrollIntoView({block:'center'});}}"); await hold(0.8)
                await shot("pose")
                async def pose(ch, v, w):
                    await point('#mm7pose [data-p7="%s"]' % ch, 0.3)
                    await pg.evaluate("([c,v])=>{const s=document.querySelector('#mm7pose [data-p7=\"'+c+'\"]'); if(!s) return; s.value=v; s.dispatchEvent(new Event('input',{bubbles:true})); s.dispatchEvent(new Event('change',{bubbles:true}));}", [ch, v])
                    await hold(w)
                # a rest pose key at 1.0 s (arm down, head straight), then the raised arm + turned head at 2.5 s
                await pg.evaluate("()=>{const c=chars[chars.length-1]; HS.seek((+c.a||0)+1.0);}"); await hold(0.5)
                await pose("pAL", 0, 0.4); await pose("pHT", 0, 0.6)
                await pg.evaluate("()=>{const c=chars[chars.length-1]; HS.seek((+c.a||0)+2.5);}"); await hold(0.6)
                await pose("pAL", 120, 1.2); await pose("pHT", 30, 1.2)
                print("pose keys", await pg.evaluate("()=>{const c=chars[chars.length-1]; return JSON.stringify([c.kf.pAL,c.kf.pHT])}"), flush=True)
                await cap("k6")
                ok = await pg.evaluate("()=>{try{MMKeys.refresh(); const c=chars[chars.length-1]; const k=MMKeys.list().find(k=>k.ref===c&&Math.abs(k.t-2.5)<0.05)||MMKeys.list()[0]; if(!k) return false; k.el.setAttribute('data-rec','k1'); k.el.scrollIntoView({block:'nearest',inline:'center'}); return true;}catch(e){return String(e)}}")
                print("diamond", ok, flush=True)
                if ok is True: await tap('[data-rec="k1"]', 1.2)
                if not await pg.evaluate("!!document.getElementById('mmkpop')"):
                    await pg.evaluate("()=>{const c=chars[chars.length-1]; const k=MMKeys.list().find(k=>k.ref===c); if(k) MMKeys.open(MMKeys.of(c), k.t);}"); await hold(1)
                await shot("popup"); await hold(2.5)
                await pg.evaluate("()=>{try{MMKeys.close()}catch(e){}}"); await pops()
                await pg.evaluate("()=>{const c=chars[chars.length-1]; HS.seek((+c.a||0)+0.3);}"); await hold(0.4)
                async with Keep():   # play the keys: the arm goes up and the head turns between the two diamonds
                    await tap("#tlplay", 0.3); await hold(3.4)
                    if await playing(): await tap("#tlplay", 0.4)
                # ---------- 5 the 2D way: the same kind of scene from a story
                chapter("2d", "🖼 The 2D way")
                async with Cut():   # a fresh project for the 2D way
                    await pg.evaluate("async()=>{ try{ await HSdrafts.fresh(); }catch(e){} }"); await pg.wait_for_timeout(1000)
                    await pg.reload(); await pg.wait_for_timeout(5000)
                    await pg.evaluate("()=>{ window.__mmNoTips=1; try{MMScript.state().voice=false;}catch(e){} try{if(MMGuide.tip())MMGuide.hideTip()}catch(e){} }")
                    await pops(); print("2d fresh chars", await pg.evaluate("chars.length"), flush=True)
                await cap("d1"); await rail("story", 1.4)
                if await tap("#mm125story", 0.6):
                    await pg.fill("#mm125story", ""); await pg.type("#mm125story", STORY2D, delay=22)
                await cap("d2"); await tap("#mm125build", 0.4)
                async with Cut():
                    for i in range(120):
                        await asyncio.sleep(0.5)
                        if await pg.evaluate("()=>{const b=document.getElementById('mm125build'); return !b||!b.disabled;}"): break
                    await asyncio.sleep(1.5)
                    await pops()
                    if await playing(): await pg.evaluate("document.getElementById('play').click()")
                await shot("built")
                if await pg.evaluate("!!(HS.S&&HS.S.v3&&HS.S.v3.on)"):   # Story builds open in 3D: the 2D way shows the 2D stage
                    await rail("scene", 1.0); await tap("#v3_2d", 0.3)
                    async with Cut(): await pg.wait_for_timeout(2500)
                    print("2d on", not await pg.evaluate("!!(HS.S.v3&&HS.S.v3.on)"), flush=True)
                    await rail("story", 0.8)
                await pg.evaluate("HS.seek(0)"); await hold(0.4)
                await cap("d3")
                async with Keep():
                    await tap("#tlplay", 0.5); await hold(7)
                    if await playing(): await tap("#tlplay", 0.5)
                await cap("d4"); await rail("edit", 1.2)
                await tapvis('#tlbox [aria-label^="Clip 1"]', 1.2); await tap("#zin", 0.8); await tap("#zin", 0.8); await tap("#zout", 0.8)
                await voice_done(); await hold(0.6)

            elif RUN == "three":
                # ---------- 6 the 3D way (3D edit mode)
                chapter("3d", "🧊 The 3D way")
                await cap("e1"); await rail("add", 1.0); await tap("#blank", 1.2); await rail("scene", 1.2)
                async with Cut():
                    await tap("#v3_3d", 0.3); await pg.wait_for_timeout(9000)
                await hold(1)
                await cap("e2"); await rail("add", 1.0); await tap("#tab-people", 1.0)
                await pg.evaluate("()=>{const d=document.getElementById('pdur'); if(d) d.value=12;}")
                await acc("Ramayana & Mahabharata", 0.8)
                await tap('[data-epic="Krishna"]', 0.6)
                async with Cut(): await pg.wait_for_timeout(2500)
                await tap('[data-epic="Arjuna"]', 0.6)
                async with Cut():
                    await pg.evaluate("()=>{const k=chars.find(c=>c.name==='Krishna'), a=chars.find(c=>c.name==='Arjuna'); if(k) k.x=0.36; if(a) a.x=0.64; try{HS.drawNow()}catch(e){}}")
                    await pg.wait_for_timeout(2500)
                async def pick(name, show=True):
                    async def go():
                        await pg.evaluate("([n])=>{document.querySelectorAll('#tltrack .x-thn').forEach(e=>{if(e.textContent.trim()===n) e.setAttribute('data-rec',n)})}", [name])
                        await tap('#tltrack .x-thn[data-rec="%s"]' % name, 0.9)
                        await rail("edit", 0.8); await tap("#edopen", 1.0)
                        await tapvis('button', 1.4, "Change look/actions")
                    if show: await go()
                    else:
                        async with Cut(): await go(); await pg.wait_for_timeout(600)
                async def face(side):   # the Face row; once more after a short wait when the panel was still opening
                    for i in range(2):
                        await acc("Face", 0.8)
                        if await tap('#pact [data-pf="%s"]' % side, 1.2): return True
                        await pg.wait_for_timeout(1200)
                    return False
                await cap("e3"); await pick("Krishna"); await face("right")
                await pick("Arjuna", False); await face("left")
                print("faces", await pg.evaluate("chars.map(c=>c.name+':'+c.face)"), flush=True)
                await cap("e4"); await acc("Action", 0.8); await tap('#pact [data-pa="Hi"]', 1.5)
                await acc("Shot", 0.8); await tap('#pact [data-ps="mid"]', 1.5); await tap('#pact [data-ps="full"]', 1.2)
                await cap("e5"); await rail("scene", 1.0)
                for v in ["tql", "front"]:
                    await point("#v3ang", 0.3); await pg.select_option("#v3ang", v); await hold(1.6)
                await cap("e6"); await rail("add", 0.8); await tap("#tab-people", 0.8); await tap("#pedit", 1.0)
                async with Keep(): await tap("#tlplay", 0.5); await hold(6)
                if await playing(): await tap("#tlplay", 0.6)
                await cap("e7"); await rail("scene", 1.0)
                async with Cut():
                    await tap("#mm127open", 0.3); await pg.wait_for_timeout(9000)
                await tap("#mm127en", 0.8); await pg.evaluate("()=>{const t=document.getElementById('mm127txt'); if(t) t.scrollTop=0;}")
                async with Keep(): await tap("#mm127pp", 0.5); await hold(8)
                await voice_done(); await tap("#mm127x", 1.0); await hold(0.5)

            elif RUN == "artrig":
                # ---------- 7 the Art Rig way
                chapter("artrig", "🦴 The Art Rig way")
                await cap("a1"); await rail("add", 1.2); await pops()
                await tap("#artrig2", 0.3)
                async with Cut():
                    await pg.wait_for_url("**/art/rig2/**", timeout=20000); await pg.wait_for_timeout(2500)
                await pg.evaluate("()=>{try{if(window.MMGuide&&MMGuide.tip())MMGuide.hideTip()}catch(e){}}")
                await cap("a2"); await tap('#tabs button[data-grp="app"]', 0.8)
                if not await tap('#chars button[data-id="meera"]', 1.2):
                    await tapvis('#chars button', 1.2)
                for a in ("walk", "smile", "talk", "blink"):
                    await tap('#acts button[data-act="%s"]' % a, 1.7)
                await cap("a3"); await tap("#back", 0.3)
                async with Cut():
                    await pg.wait_for_url("**/index.html", timeout=20000); await pg.wait_for_timeout(3500)
                    await pg.evaluate("()=>{ window.__mmNoTips=1; try{MMScript.state().voice=false;}catch(e){} try{if(MMGuide.tip())MMGuide.hideTip()}catch(e){} }")
                await rail("story", 1.2); await tap("#mkfilm", 1.2)
                await waitjs("!!document.getElementById('mmf-src')&&document.getElementById('mmf-src').options.length>1", 30)
                await setsel("#mmf-src", "own"); await setsel("#mmf-lang", "en")
                await settext("#mmf-own", MEERA, True); await hold(1.0)
                await pg.evaluate("document.getElementById('mmf-castbox').scrollIntoView({block:'center'})"); await hold(0.6)
                await point('select[data-rig="Meera"]', 0.3); await setsel('select[data-rig="Meera"]', "meera"); await hold(0.5)
                await cap("a4"); await tap("#mmf-make", 1.0)
                async with Cut():
                    await waitjs("MMFILM.state().ready||/⚠/.test(document.getElementById('mmf-st').textContent)", 900)
                print("status", await pg.evaluate("document.getElementById('mmf-st').textContent"), flush=True)
                await pg.evaluate("document.getElementById('mmf-cv').scrollIntoView({block:'center'})")
                # jump to Meera's sad line, then her happy line (line times from the film timeline)
                ts = await pg.evaluate("()=>{const L=MMFILM.state().film?MMFILM.state().film.lines:null; return L?L.filter(l=>l.who==='Meera').map(l=>[l.t,l.d]):null}")
                print("meera lines", ts, flush=True)
                await cap("a5")
                if ts: await point("#mmf-seek", 0.2); await pg.evaluate("(t)=>MMFILM.seek(t)", ts[0][0] + 1.0)
                else: await fseek(0.52)
                await hold(2.5)
                if ts and len(ts) > 1: await point("#mmf-seek", 0.2); await pg.evaluate("(t)=>MMFILM.seek(t)", ts[1][0] + 0.6)
                else: await fseek(0.86)
                async with Keep(): await tap("#mmf-play", 0.5); await hold(3.5); await voice_done(); await tap("#mmf-play", 0.4)
                # ---------- 8 export
                chapter("export", "⬇ Export & tips")
                await cap("x1"); await tap("#mmf-exp", 1.0); await hold(1.5)
                async with Cut():
                    await waitjs("!!(window.MMFILM&&MMFILM.last)||/⚠/.test(document.getElementById('mmf-st').textContent)", 900)
                print("export", await pg.evaluate("document.getElementById('mmf-st').textContent"), flush=True)
                await pg.evaluate("document.getElementById('mmf-st').scrollIntoView({block:'center'})")
                await cap("x2"); await hold(1.5)
                await voice_done(); await hold(0.6)

            Tend = time.time()
            await cdp.send("Page.stopScreencast")
            print("page errors", errs[:8], flush=True)
            await b.close()
    finally:
        srv.terminate()
    fr = [{"t": round(vt(t), 3), "f": f} for t, f in frames]
    json.dump({"frames": fr, "end": round(vt(Tend), 3), "keep": [[round(vt(a), 3), round(vt(b), 3)] for a, b in keeps]}, open(OUT + "/frames.json", "w"))
    json.dump([{"t": round(vt(t), 3), "k": k, "title": ti, "en": en, "wav": voice_file(key), "dur": round(DUR[key], 3), "key": key}
               for t, k, ti, en, key in caps], open(OUT + "/captions.json", "w"), ensure_ascii=False, indent=1)
    print("frames", len(fr), "video length", round(vt(Tend), 1), "s", flush=True)

def tts():
    from howto_text import make_voices
    DUR.update(make_voices(VOICE))
tts()
asyncio.run(main())
