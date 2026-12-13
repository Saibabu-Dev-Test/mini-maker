import sys, subprocess, time, json, os
from playwright.sync_api import sync_playwright
# v104: multi-step run with a real page reload between steps (drafts survive a reload)
# usage: run2.py <url-path> <shot-prefix|-> <w> <h> step1.js step2.js ...   (each step's JS returns a JSON value)
root=os.path.abspath(os.path.join(os.path.dirname(__file__),"..",".."))
srv = subprocess.Popen([sys.executable, "-m", "http.server", "8767"], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
errs=[]; logs=[]
path=sys.argv[1]; shot=sys.argv[2]; w=int(sys.argv[3]); h=int(sys.argv[4]); steps=sys.argv[5:]
try:
  with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-webgl","--ignore-gpu-blocklist","--enable-unsafe-swiftshader","--autoplay-policy=no-user-gesture-required"])
    mob = os.environ.get("MM_MOBILE")=="1"
    ua = {"user_agent":"Mozilla/5.0 (Linux; Android 14; RMX5116) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36"} if os.environ.get("MM_UA")=="android" else {}
    ctx = b.new_context(viewport={"width":w,"height":h}, has_touch=True, accept_downloads=True, **ua, **({"is_mobile":True,"device_scale_factor":2.625} if mob else {}))
    # v111: Free vs Pro. Every test starts as a TEST-MODE Pro user (pay.js test mode: UPI_ID empty), so the older tests reach
    # the Pro options without the pay sheet; MM_FREE=1 starts as a free user (t45_v111 and later paywall tests)
    if __import__("os").environ.get("MM_FREE")!="1":
      ctx.add_init_script("try{if(!localStorage.getItem('mm-v111-init')){localStorage.setItem('mm-v111-init','1');localStorage.setItem('mm-unlock2-test',JSON.stringify({pro:{test:1,exp:Date.now()+30*864e5},vids:{}}));}}catch(e){}")
    pg = ctx.new_page(); pg.set_default_timeout(600000)
    pg.on("console", lambda m: (errs.append("console."+m.type+": "+m.text) if m.type in ("error","warning") else logs.append(m.text)))
    pg.on("pageerror", lambda e: errs.append("pageerror: "+str(e)))
    pg.on("dialog", lambda d: d.accept())
    cdp = ctx.new_cdp_session(pg)
    pg.expose_function("__touch", lambda typ, pts: (cdp.send("Input.dispatchTouchEvent", {"type": typ, "touchPoints": pts}), True)[1])
    pg.goto("http://localhost:8767/"+path); pg.wait_for_timeout(1500)
    for i,js in enumerate(steps):
      if i>0:
        pg.reload(); pg.wait_for_timeout(2500)
      out = pg.evaluate(open(js).read())
      print("STEP",i+1,js,"RESULT:", json.dumps(out, indent=1)[:6000])
      if shot!='-': pg.screenshot(path=shot+"_%d.png"%(i+1))
      # v106: frames kept in window.__shots = { name: dataURL } → shot_<step>_<name>.png
      for k in pg.evaluate("window.__shots ? Object.keys(window.__shots) : []"):
        d = pg.evaluate("window.__shots[%s]" % json.dumps(k))
        if shot!='-' and isinstance(d,str) and d.startswith("data:image"):
          import base64; open(shot+"_%d_%s.png"%(i+1,k),"wb").write(base64.b64decode(d.split(",",1)[1]))
    b.close()
finally:
  srv.terminate()
print("LOGS:", logs[:10])
# v106: Chromium's own GL driver performance notes ("GPU stall due to ReadPixels"), printed when MediaPipe's WebGL image
# pipeline reads its results back on the SwiftShader software GPU, are not app errors: listed apart, not counted
gperf=[e for e in errs if "GL Driver Message (OpenGL, Performance" in e]; errs=[e for e in errs if e not in gperf]
if gperf: print("GL PERF NOTES (not counted):", len(gperf))
print("ERRORS/WARN:", len(errs)); [print(" ",e[:300]) for e in errs[:30]]
