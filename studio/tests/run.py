import sys, subprocess, time, json
from playwright.sync_api import sync_playwright
# usage: st.py <url-path> <js-file|-> <shot.png|-> [w h] [timeout_ms]
srv = subprocess.Popen([sys.executable, __import__("os").path.join(__import__("os").path.dirname(__import__("os").path.abspath(__file__)),"srv.py"), "8766"], cwd=__import__("os").path.abspath(__import__("os").path.join(__import__("os").path.dirname(__file__),"..","..")), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
errs=[]; logs=[]
path=sys.argv[1]; js=sys.argv[2]; shot=sys.argv[3]
w=int(sys.argv[4]) if len(sys.argv)>4 else 412; h=int(sys.argv[5]) if len(sys.argv)>5 else 860
to=int(sys.argv[6]) if len(sys.argv)>6 else 600000
try:
  with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-webgl","--ignore-gpu-blocklist","--enable-unsafe-swiftshader","--autoplay-policy=no-user-gesture-required"])
    mob = __import__("os").environ.get("MM_MOBILE")=="1"  # v88: MM_MOBILE=1 = phone emulation (isMobile, DPR 2.625, meta viewport, overlay scrollbars)
    ua = {"user_agent":"Mozilla/5.0 (Linux; Android 14; RMX5116) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36"} if __import__("os").environ.get("MM_UA")=="android" else {}
    ctx = b.new_context(viewport={"width":w,"height":h}, has_touch=True, accept_downloads=True, **ua, **({"is_mobile":True,"device_scale_factor":2.625} if mob else {}))
    # v111: Free vs Pro. Every test starts as a TEST-MODE Pro user (pay.js test mode: UPI_ID empty), so the older tests reach
    # the Pro options without the pay sheet; MM_FREE=1 starts as a free user (t45_v111 and later paywall tests)
    if __import__("os").environ.get("MM_FREE")!="1":
      ctx.add_init_script("try{if(!localStorage.getItem('mm-v111-init')){localStorage.setItem('mm-v111-init','1');localStorage.setItem('mm-unlock2-test',JSON.stringify({pro:{test:1,exp:Date.now()+30*864e5},vids:{}}));}}catch(e){}")
    # v117: Side by side starts ON after Video → Animation and Render asks "Both together / Only animation" in a popup.
    # Tests written before v117 (t0 … t50) expect the old start (view off, no popup): they run with window.__v117Legacy = 1
    # (MM_LEGACY=0 / 1 forces it off / on for any test). t51+ test the new behaviour.
    import re as _re, os as _os
    _m = _re.match(r"t(\d+)", _os.path.basename(js)) if js != '-' else None
    _leg = _os.environ.get("MM_LEGACY")
    if (_leg == "1") or (_leg != "0" and _m and int(_m.group(1)) < 51):
      ctx.add_init_script("window.__v117Legacy=1;")
    # v127.3: first-open tips (guide.js) are off for tests written before them (t0 … t65), so a tip bubble never lands
    # under their taps; t66+ test the tips. MM_TIPS=1 / 0 forces them on / off for any test.
    _tp = _os.environ.get("MM_TIPS")
    if (_tp == "0") or (_tp != "1" and _m and int(_m.group(1)) < 66):
      ctx.add_init_script("window.__mmNoTips=1;")
    # v129: Lite mode (v129.js) turns on by itself on this 2-core box; tests written before it (t0 … t68) run with it OFF
    # (as before v129). MM_LITE=auto / on / off forces the mode for any test.
    _lt = _os.environ.get("MM_LITE") or ("off" if (_m and (int(_m.group(1)) < 69 or int(_m.group(1)) == 70)) else "")
    if _lt:
      ctx.add_init_script("try{localStorage.setItem('mm-v129-lite',%s)}catch(e){}" % json.dumps(_lt))
    # v129: MM_MP_LATEST = base URL of a local copy of @mediapipe/tasks-vision 1.5.0 (vision_bundle.mjs + wasm/), for boxes
    # whose headless Chromium has no internet (jsDelivr unreachable); t70 then checks the real 1.5.0 files. Unset = jsDelivr.
    if _os.environ.get("MM_MP_LATEST"):
      ctx.add_init_script("window.__mmMpLatest=%s;" % json.dumps(_os.environ["MM_MP_LATEST"]))
    # v130: MM_TTS_LOCAL=1 = the Piper voice engine reads local copies (studio/tests/_tts/{ort,piper,hf}, git-ignored) of
    # onnxruntime-web 1.18.0, piper-wasm 1.0.0 and the voices, for boxes whose headless Chromium has no internet
    if _os.environ.get("MM_TTS_LOCAL") == "1":
      _tb = "http://localhost:8766/studio/tests/_tts/"
      ctx.add_init_script("window.__mmTtsBase=%s;" % json.dumps({"ort": _tb + "ort/", "ph": _tb + "piper/", "hf": _tb + "hf/"}))
    pg = ctx.new_page(); pg.set_default_timeout(to)
    pg.on("console", lambda m: (errs.append("console."+m.type+": "+m.text) if m.type in ("error","warning") else logs.append(m.text)))
    pg.on("pageerror", lambda e: errs.append("pageerror: "+str(e)))
    pg.on("dialog", lambda d: d.accept())
    # v80: real (trusted) touch input for tests: await window.__touch(type, [{x,y}]) with type touchStart / touchMove / touchEnd
    cdp = ctx.new_cdp_session(pg)
    pg.expose_function("__touch", lambda typ, pts: (cdp.send("Input.dispatchTouchEvent", {"type": typ, "touchPoints": pts}), True)[1])
    # v88: await window.__vh(h) changes the viewport height the way a phone's address bar showing / hiding does (resize event, same width)
    pg.expose_function("__vh", lambda hh: (cdp.send("Emulation.setDeviceMetricsOverride", {"width": w, "height": int(hh), "deviceScaleFactor": 2.625 if mob else 1, "mobile": bool(mob)}), True)[1])
    # v93: await window.__vp(w, h) turns the phone (new width AND height, like a real rotation)
    pg.expose_function("__vp", lambda ww, hh: (cdp.send("Emulation.setDeviceMetricsOverride", {"width": int(ww), "height": int(hh), "deviceScaleFactor": 2.625 if mob else 1, "mobile": bool(mob), "screenOrientation": {"type": "landscapePrimary" if int(ww) > int(hh) else "portraitPrimary", "angle": 90 if int(ww) > int(hh) else 0}}), True)[1])
    # v97: await window.__offline(true|false) cuts / restores the network (service-worker cache test)
    pg.expose_function("__offline", lambda on: (ctx.set_offline(bool(on)), True)[1])
    # v118: await window.__cpu(rate) slows the CPU like a phone (CDP Emulation.setCPUThrottlingRate, 1 = off)
    pg.expose_function("__cpu", lambda r: (cdp.send("Emulation.setCPUThrottlingRate", {"rate": float(r)}), True)[1])
    pg.goto("http://localhost:8766/"+path); pg.wait_for_timeout(1500)
    if "studio" in path: pg.wait_for_function("window.ST && ST.ready", timeout=60000)
    if js!='-':
      out = pg.evaluate(open(js).read())
      print("RESULT:", json.dumps(out, indent=1)[:8000])
      # v106: frames the test kept in window.__shots = { name: dataURL } are saved next to the screenshot (shot_name.png)
      # v113: a test can leave a big text result in window.__dump; MM_DUMP=<path> saves it whole (RESULT is cut at 8000 chars)
      dp = __import__("os").environ.get("MM_DUMP")
      if dp:
        dd = pg.evaluate("typeof window.__dump==='string' ? window.__dump : (window.__dump ? JSON.stringify(window.__dump) : '')")
        if dd: open(dp, "w").write(dd)
      sh = pg.evaluate("window.__shots ? Object.keys(window.__shots) : []")
      for k in sh:
        d = pg.evaluate("window.__shots[%s]" % json.dumps(k))
        if shot!='-' and isinstance(d,str) and d.startswith("data:image"):
          import base64; open(shot.rsplit(".",1)[0]+"_"+k+".png","wb").write(base64.b64decode(d.split(",",1)[1]))
    pg.wait_for_timeout(500)
    if shot!='-': pg.screenshot(path=shot)
    b.close()
finally:
  srv.terminate()
print("LOGS:", logs[:15])
# v106: Chromium's own GL driver performance notes ("GPU stall due to ReadPixels"), printed when MediaPipe's WebGL image
# pipeline reads its results back on the SwiftShader software GPU, are not app errors: listed apart, not counted
gperf=[e for e in errs if "GL Driver Message (OpenGL, Performance" in e]; errs=[e for e in errs if e not in gperf]
if gperf: print("GL PERF NOTES (not counted):", len(gperf))
print("ERRORS/WARN:", len(errs)); [print(" ",e[:300]) for e in errs[:30]]
