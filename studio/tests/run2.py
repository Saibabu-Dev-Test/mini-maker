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
    ctx = b.new_context(viewport={"width":w,"height":h}, has_touch=True, accept_downloads=True, **({"is_mobile":True,"device_scale_factor":2.625} if mob else {}))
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
    b.close()
finally:
  srv.terminate()
print("LOGS:", logs[:10])
print("ERRORS/WARN:", len(errs)); [print(" ",e[:300]) for e in errs[:30]]
