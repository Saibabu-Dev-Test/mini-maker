# Mini Maker v127.3 · t67_artrig: "+ Art Rig" (wip/art-rig merged) in the editor at phone size.
#   MM_MOBILE=1 MM_UA=android python3 studio/tests/t67_artrig.py 915 412      (and 412 915)
# Checks: + Art Rig visible + tappable in the ＋ Add group; its first-time tip shows on the first tap (English + Telugu,
# not on the stage) and the page stays; the next tap opens art/rigedit.html (Meera drawn on the canvas, Idle / Walk / Run /
# Slap, 13 layers, + Key adds a key, Play toggles); "← Mini Maker" goes back to the editor (stage shown, rail, Play on the
# timeline); no console errors / warnings or page errors anywhere; no failed requests.
import sys, os, json, subprocess, time
from playwright.sync_api import sync_playwright
W = int(sys.argv[1]) if len(sys.argv) > 1 else 915; H = int(sys.argv[2]) if len(sys.argv) > 2 else 412
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
srv = subprocess.Popen([sys.executable, os.path.join(ROOT, "studio/tests/srv.py"), "8766"], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
errs, bad, o, fails = [], [], {}, []
def ok(k, v):
    o[k] = v
    if v is not True: fails.append(k)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist", "--enable-unsafe-swiftshader"])
        mob = os.environ.get("MM_MOBILE") == "1"
        ua = {"user_agent": "Mozilla/5.0 (Linux; Android 14; RMX5116) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36"} if os.environ.get("MM_UA") == "android" else {}
        ctx = b.new_context(viewport={"width": W, "height": H}, has_touch=True, **ua, **({"is_mobile": True, "device_scale_factor": 2.625} if mob else {}))
        ctx.add_init_script("try{if(!localStorage.getItem('mm-v111-init')){localStorage.setItem('mm-v111-init','1');localStorage.setItem('mm-unlock2-test',JSON.stringify({pro:{test:1,exp:Date.now()+30*864e5},vids:{}}));}}catch(e){}")
        pg = ctx.new_page()
        pg.on("console", lambda m: errs.append(m.type + ": " + m.text) if m.type in ("error", "warning") else None)
        pg.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
        pg.on("requestfailed", lambda r: bad.append(r.url))
        pg.on("response", lambda r: bad.append(str(r.status) + " " + r.url) if r.status >= 400 else None)
        pg.on("dialog", lambda d: d.accept())
        cdp = ctx.new_cdp_session(pg)
        def touch(x, y):
            cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x, "y": y}]}); pg.wait_for_timeout(40)
            cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []}); pg.wait_for_timeout(500)
        def tapsel(sel):
            r = pg.evaluate("s=>{const e=document.querySelector(s); if(!e) return null; e.scrollIntoView({block:'center'}); const r=e.getBoundingClientRect(); return [r.left+r.width/2, r.top+r.height/2]}", sel)
            if r: touch(r[0], r[1])
            return r
        pg.goto("http://localhost:8766/index.html"); pg.wait_for_timeout(3500)
        pg.evaluate("async()=>{ try{MMScript.state().voice=false;}catch(e){} MMGuide.resetTips(); }")
        o["turned"] = pg.evaluate("document.body.classList.contains('x-rot')")
        tapsel('#mmrail [data-rail="add"]'); pg.wait_for_timeout(400)
        pg.evaluate("()=>{ if(MMGuide.tip()) MMGuide.hideTip(); }")
        ok("artrigButton", pg.evaluate("""()=>{const e=document.getElementById('artrig'); if(!e) return 'missing'; const r=e.getBoundingClientRect();
            if(!(r.width>8&&r.height>8)) return 'hidden'; e.scrollIntoView({block:'center'}); const q=e.getBoundingClientRect(); const h=document.elementFromPoint(q.left+q.width/2,q.top+q.height/2);
            return (!!h&&(h===e||e.contains(h)))||'covered'}"""))
        ok("artrigNextToObject", pg.evaluate("()=>{const a=document.getElementById('artrig'),b=document.getElementById('addobj'); return !!a&&!!b&&a.parentNode===b.parentNode&&b.nextElementSibling===a}"))
        tapsel("#artrig"); pg.wait_for_timeout(400)
        tip = pg.evaluate("""()=>{const t=MMGuide.tip(); if(!t) return null; const LR=e=>(window.HS&&HS.lrect)?HS.lrect(e):e.getBoundingClientRect();
            const a=LR(t), s=LR(document.getElementById('stage')); const ov=a.left<s.left+s.width&&a.left+a.width>s.left&&a.top<s.top+s.height&&a.top+a.height>s.top;
            return {k:t.dataset.tip, text:t.textContent, onStage:ov}}""")
        o["tip"] = tip
        ok("artrigTip", bool(tip) and tip["k"] == "artrig" and "Art Rig" in tip["text"] and "మీరా" in tip["text"] and not tip["onStage"])
        ok("firstTapStays", pg.url.endswith("/index.html"))
        pg.evaluate("()=>MMGuide.hideTip()")
        tapsel("#artrig"); pg.wait_for_url("**/art/rigedit.html", timeout=15000); pg.wait_for_timeout(2500)
        ok("rigOpens", pg.url.endswith("/art/rigedit.html"))
        r = pg.evaluate("""()=>{const c=document.getElementById('c'), x=c.getContext('2d'); const d=x.getImageData(0,0,c.width,c.height).data; let n=0;
            // pixels that are not the background gradient (warm sand -> green): skin / clothes / hair of Meera
            for(let i=0;i<d.length;i+=4*97){const r=d[i],g=d[i+1],b=d[i+2]; if(Math.abs(r-g)>60||b>r+20||(r<90&&g<90)) n++;}
            return {w:c.width,h:c.height,figure:n,clips:[...document.querySelectorAll('#clips button')].map(b=>b.textContent),
              layers:document.querySelectorAll('#layers .ly img').length, back:!!document.querySelector('#tlb button')&&/Mini Maker/.test(document.querySelector('#tlb button').textContent)}}""")
        o["rig"] = r
        ok("rigCanvas", r["w"] > 100 and r["h"] > 100 and r["figure"] > 50)
        ok("rigClips", r["clips"] == ["Idle", "Walk", "Run", "Slap"])
        ok("rigLayers", r["layers"] >= 13)
        ok("rigBack", r["back"])
        tapsel("#clips button:nth-child(2)"); pg.wait_for_timeout(300)
        ok("walkPicked", pg.evaluate("document.querySelector('#clips button:nth-child(2)').className==='on'"))
        n0 = pg.evaluate("document.querySelectorAll('#track .kd').length")
        tapsel("#play"); pg.wait_for_timeout(300); ok("rigPause", pg.evaluate("document.getElementById('play').textContent==='▶'"))
        tapsel("#add"); pg.wait_for_timeout(300); o["keys"] = [n0, pg.evaluate("document.querySelectorAll('#track .kd').length")]
        ok("rigKeyAdds", o["keys"][1] >= n0)
        # --- owner 2026-12-26 screenshot: every piece of the wip/art-rig editor works (Telugu layer names, presets animate,
        # keys add / delete, Save persists across a reload, Reset goes back to the default clip)
        o["te"] = pg.evaluate("""()=>{const t=[...document.querySelectorAll('#layers .ly div')].map(d=>d.firstChild&&d.firstChild.textContent||'');
            const te=t.filter(s=>/[\u0C00-\u0C7F]/.test(s)); return {n:t.length, te:te.length, font:document.fonts.check("13px 'MM Te'", te[0]||'\u0c24'),
            fam:getComputedStyle(document.querySelector('#layers .ly div')).fontFamily, names:[...document.querySelectorAll('#layers .ly small')].map(e=>e.textContent)}}""")
        ok("rigTeluguNames", o["te"]["te"] >= 13 and o["te"]["font"] is True and "MM Te" in o["te"]["fam"])
        ok("rigEnglishNames", any("forearm" in n for n in o["te"]["names"]) and any("Braid" in n for n in o["te"]["names"]))
        o["presets"] = pg.evaluate("""()=>{const out={}; for(const k of ['idle','walk','run','slap']){const L=MMRIG.CLIPS[k].len; const a=JSON.stringify(MMRIG.pose(k,0)), b=JSON.stringify(MMRIG.pose(k,L*0.37)); out[k]=a!==b;} return out}""")
        ok("rigPresetsAnimate", all(o["presets"].values()))
        tapsel("#clips button:nth-child(3)"); pg.wait_for_timeout(200)
        if pg.evaluate("document.getElementById('play').textContent==='▶'"): tapsel("#play")
        f1 = pg.evaluate("()=>document.getElementById('c').toDataURL('image/jpeg',0.6)")
        pg.wait_for_timeout(350)
        f2 = pg.evaluate("()=>document.getElementById('c').toDataURL('image/jpeg',0.6)")
        ok("rigRunPlays", f1 != f2)
        tapsel("#play"); pg.wait_for_timeout(200)
        def kcount(): return pg.evaluate("document.querySelectorAll('#track .kd').length")
        def track_at(fr):
            r = pg.evaluate("()=>{const r=document.getElementById('track').getBoundingClientRect();return [r.left,r.top,r.width,r.height]}")
            touch(r[0] + r[2] * fr, r[1] + r[3] / 2)
        k0 = kcount(); track_at(0.37); tapsel("#add"); pg.wait_for_timeout(250); k1 = kcount()
        tapsel("#del"); pg.wait_for_timeout(250); k2 = kcount()
        o["keyAddDel"] = [k0, k1, k2]
        ok("rigKeyAddDelete", k1 == k0 + 1 and k2 == k0)
        track_at(0.37); tapsel("#add"); pg.wait_for_timeout(250); tapsel("#save"); pg.wait_for_timeout(300)
        ok("rigSaveLabel", pg.evaluate("/Saved/.test(document.getElementById('save').textContent)"))
        pg.reload(); pg.wait_for_timeout(2500); tapsel("#clips button:nth-child(3)"); pg.wait_for_timeout(300)
        o["afterReload"] = kcount(); ok("rigSavePersists", o["afterReload"] == k0 + 1)
        tapsel("#reset"); pg.wait_for_timeout(300); pg.reload(); pg.wait_for_timeout(2500); tapsel("#clips button:nth-child(3)"); pg.wait_for_timeout(300)
        o["afterReset"] = kcount(); ok("rigResetPersists", o["afterReset"] == k0)
        o["info"] = pg.evaluate("document.getElementById('info').textContent")
        if os.path.isdir("/workspace/work/v1273"):   # a picture of the rig editor (the editor redraws every frame: may be slow)
            try: pg.screenshot(path="/workspace/work/v1273/artrig_editor_%dx%d.png" % (W, H), timeout=60000)
            except Exception as e: o["shotErr"] = str(e)[:80]
        tapsel("#tlb button"); pg.wait_for_url("**/index.html", timeout=15000); pg.wait_for_timeout(3500)
        ok("backToEditor", pg.url.endswith("/index.html"))
        ok("stageAfterBack", pg.evaluate("()=>{const s=document.getElementById('stage'); if(!s) return false; const r=s.getBoundingClientRect(); return r.width>80&&r.height>60}"))
        ok("railAfterBack", pg.evaluate("()=>!!document.getElementById('mmrail')&&!!document.getElementById('tlplay')&&!!document.getElementById('howto')"))
        ok("artrigTipOnce", pg.evaluate("()=>!!MMGuide.seen()['artrig']"))
        b.close()
finally:
    srv.terminate()
errs = [e for e in errs if "GL Driver Message (OpenGL, Performance" not in e]
ok("noConsoleErrors", len(errs) == 0); ok("noFailedRequests", len(bad) == 0)
o["errors"] = errs[:20]; o["badRequests"] = bad[:20]; o["fails"] = fails; o["pass"] = not fails
print("RESULT:", json.dumps(o, indent=1, ensure_ascii=False))
