# Mini Maker · "How this film was made" guide, step 0: makes the REAL Driver & Billionaire film in the app (Make Film,
# own story stories/film/own/driver_billionaire_te.txt, Telugu, Ramu = Man, Billionaire = Grandpa) and saves the exported
# MP4 (the app's own ⬇ Export MP4 = WebCodecs H.264 + Opus here) for the intro / export chapters of the guide.
#   python3 guide/tools/howto_prep_film.py OUT.mp4        (run from the repo root; MM_PORT default 8791)
import asyncio, json, os, sys, time, base64, subprocess
from playwright.async_api import async_playwright
OUT = sys.argv[1]
PORT = os.environ.get("MM_PORT", "8791")
W, H = 915, 412
UA = "Mozilla/5.0 (Linux; Android 14; RMX5116) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36"

async def main():
    root = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
    srv = subprocess.Popen([sys.executable, os.path.join(root, "studio/tests/srv.py"), PORT], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    await asyncio.sleep(1)
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required"])
            ctx = await b.new_context(viewport={"width": W, "height": H}, has_touch=True, is_mobile=True, device_scale_factor=2, user_agent=UA)
            tb = "http://localhost:%s/studio/tests/_tts/" % PORT
            await ctx.add_init_script("window.__mmTtsBase=%s;" % json.dumps({"ort": tb + "ort/", "ph": tb + "piper/", "hf": tb + "hf/"}))
            pg = await ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
            await pg.goto("http://localhost:%s/index.html" % PORT); await asyncio.sleep(4)
            await pg.evaluate("()=>{window.__mmNoTips=1; try{MMScript.state().voice=false;}catch(e){} try{MMGuide.hideTip()}catch(e){} }")
            STORY = open(os.path.join(root, "stories/film/own/driver_billionaire_te.txt"), encoding="utf-8").read()
            async def waitjs(js, secs):
                t = time.time()
                while time.time() - t < secs:
                    if await pg.evaluate(js): return True
                    await asyncio.sleep(0.5)
                return False
            async def setsel(sel, v):
                await pg.evaluate("([s,v])=>{const e=document.querySelector(s); e.value=v; e.dispatchEvent(new Event('change',{bubbles:true}));}", [sel, v])
            await pg.evaluate("MMFILM.open()")
            await waitjs("!!document.getElementById('mmf-src')&&document.getElementById('mmf-src').options.length>1", 60)
            await setsel("#mmf-src", "own")
            await pg.evaluate("(s)=>{const t=document.getElementById('mmf-own'); t.value=s; t.dispatchEvent(new Event('input',{bubbles:true}));}", STORY)
            await setsel("#mmf-lang", "te"); await asyncio.sleep(1.5)
            await setsel('select[data-rig="రాము"]', "man"); await setsel('select[data-rig="బిలియనీర్"]', "oldman"); await asyncio.sleep(0.5)
            t0 = time.time(); await pg.evaluate("document.getElementById('mmf-make').click()")
            ok = await waitjs("MMFILM.state().ready||/⚠/.test(document.getElementById('mmf-st').textContent)", 1500)
            print("build", ok, round(time.time() - t0), "s", await pg.evaluate("document.getElementById('mmf-st').textContent"), flush=True)
            t0 = time.time(); await pg.evaluate("MMFILM.exportMp4({noDownload:true}).catch(e=>window.__xe=String(e))")
            await waitjs("!!(window.MMFILM&&MMFILM.last)||!!window.__xe", 2400)
            print("export", round(time.time() - t0), "s", await pg.evaluate("window.__xe||JSON.stringify({d:MMFILM.last.dur,v:MMFILM.last.video,a:MMFILM.last.audio})"), flush=True)
            b64 = await pg.evaluate("""async()=>{const b=MMFILM.last.blob; const u=new Uint8Array(await b.arrayBuffer()); let s=''; for(let i=0;i<u.length;i+=32768) s+=String.fromCharCode.apply(null,u.subarray(i,i+32768)); return btoa(s);}""")
            open(OUT, "wb").write(base64.b64decode(b64))
            print("saved", OUT, os.path.getsize(OUT), "errors", errs[:5], flush=True)
            await b.close()
    finally:
        srv.terminate()
asyncio.run(main())
