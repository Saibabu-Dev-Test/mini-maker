# Mini Maker · t71_artrig2: Art Rig 2 (art/rig2/index.html, art/rig2/artrig2.js, art/rig2/cast.js) at phone size.
#   MM_MOBILE=1 MM_UA=android python3 studio/tests/t71_artrig2.py 915 412      (and 412 915)    MM_PORT=8766 default
# Checks: "+ Art Rig 2" button right after "+ Art Rig" and it opens the screen; 3 tabs (Mahabharatam 14 / Ramayana 11 /
# Everyday 8 incl. Meera) = 33 characters with Telugu names in MM Te font; every character loads and draws; all 9 actions
# (Idle Walk Run Blink Smile Jump Dance Talk Slap) run (pose changes over time, blink/smile/talk move the face); for every
# character x action x 6 times: no NaN, every bone's distance to its parent joint constant (±1 px at screen scale), and the
# picture is solid (no gap) at every visible joint (shoulder / elbow / wrist / knee / ankle); no console errors / bad requests.
import sys, os, json, subprocess, time
from playwright.sync_api import sync_playwright
W = int(sys.argv[1]) if len(sys.argv) > 1 else 915; H = int(sys.argv[2]) if len(sys.argv) > 2 else 412
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")); PORT = os.environ.get("MM_PORT", "8766")
srv = subprocess.Popen([sys.executable, os.path.join(ROOT, "studio/tests/srv.py"), PORT], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
errs, bad, o, fails = [], [], {}, []
def ok(k, v):
    o[k] = v
    if v is not True: fails.append(k)
CHECK = r"""async()=>{ const M=MMRIG2, out={n:M.CAST.length, bad:[], nan:[], len:[], gap:[], still:[], face:[], maxDev:0};
  const load=id=>new Promise(r=>M.load(id,r)); const cv=document.createElement('canvas'); cv.width=360; cv.height=520; const g=cv.getContext('2d',{willReadFrequently:true});
  const HGT=430, X=180, YF=500, K=HGT/1265;
  const JOINTS=['armUL','armUR','armLL','armLR','handL','handR','shinL','shinR','footL','footR'];
  for (const c of M.CAST) { const R=await load(c.id); if(!R.ok){out.bad.push(c.id); continue;}
    const rest=M.joints(R,{}), d0={}; for(const b in R.bones){const p=R.bones[b].parent; if(p) d0[b]=Math.hypot(rest[b][0]-rest[p][0],rest[b][1]-rest[p][1]);}
    for (const a of M.ACTIONS.map(x=>x[0])) { const C=M.clips(R)[a]; const sig=new Set();
      for (let i=0;i<6;i++){ const t=C.len*(i+0.5)/6, P=M.pose(R,a,t), J=M.joints(R,P);
        sig.add(JSON.stringify(P).slice(0,4000));
        for(const b in J){ if(!isFinite(J[b][0])||!isFinite(J[b][1])) out.nan.push(c.id+':'+a+':'+b); }
        for(const b in d0){ const p=R.bones[b].parent, d=Math.hypot(J[b][0]-J[p][0],J[b][1]-J[p][1]), dev=Math.abs(d-d0[b])*K; out.maxDev=Math.max(out.maxDev,dev); if(dev>1) out.len.push(c.id+':'+a+':'+b+':'+dev.toFixed(2)); }
        if(i===1||i===4){ g.clearRect(0,0,360,520); M.draw(g,R,X,YF,HGT,P,{adult:true});
          for(const b of JOINTS){ if(!R.bones[b]) continue; const q=M.pivot(R,X,YF,HGT,P,b,{adult:true}); const xx=Math.round(q.x), yy=Math.round(q.y);
            if(xx<1||yy<1||xx>358||yy>518) continue; const d=g.getImageData(xx-1,yy-1,3,3).data; let mn=255; for(let k=3;k<d.length;k+=4) mn=Math.min(mn,d[k]);
            if(mn<200) out.gap.push(c.id+':'+a+':'+b+':'+mn); } } }
      const faceOnly=(a==='blink'||a==='smile'||a==='talk'); if(sig.size<2 && !faceOnly) out.still.push(c.id+':'+a);
      if(faceOnly){ const f=[0,1,2,3,4,5].map(i=>M.pose(R,a,C.len*(i+0.5)/6).face||{}); const key=a==='blink'?'blink':a==='smile'?'smile':'talk';
        if(!f.some(z=>(z[key]||0)>0.3)) out.face.push(c.id+':'+a); } } }
  out.maxDev=+out.maxDev.toFixed(3); return out; }"""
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
        cdp = ctx.new_cdp_session(pg)
        def touch(x, y):
            cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x, "y": y}]}); pg.wait_for_timeout(40)
            cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []}); pg.wait_for_timeout(400)
        def tapsel(sel):
            r = pg.evaluate("s=>{const e=document.querySelector(s); if(!e) return null; e.scrollIntoView({block:'center'}); const r=e.getBoundingClientRect(); return [r.left+r.width/2, r.top+r.height/2]}", sel)
            if r: touch(r[0], r[1])
            return r
        # --- the app button
        pg.goto("http://localhost:%s/index.html" % PORT); pg.wait_for_timeout(3500)
        pg.evaluate("()=>{ try{MMScript.state().voice=false;}catch(e){} try{MMGuide.resetTips();}catch(e){} }")
        ok("buttonAfterArtRig", pg.evaluate("()=>{const a=document.getElementById('artrig'),b=document.getElementById('artrig2'); return !!a&&!!b&&a.nextElementSibling===b}"))
        tapsel('#mmrail [data-rail="add"]'); pg.wait_for_timeout(400)
        pg.evaluate("()=>{ try{ if(MMGuide.tip()) MMGuide.hideTip(); }catch(e){} }")
        ok("buttonVisible", pg.evaluate("""()=>{const e=document.getElementById('artrig2'); e.scrollIntoView({block:'center'}); const q=e.getBoundingClientRect(); if(!(q.width>8&&q.height>8)) return 'hidden';
            const h=document.elementFromPoint(q.left+q.width/2,q.top+q.height/2); return (!!h&&(h===e||e.contains(h)))||'covered'}"""))
        for i in range(2):   # a first-time tip may take the first tap
            tapsel("#artrig2"); pg.wait_for_timeout(1200)
            if "/art/rig2/" in pg.url: break
            pg.evaluate("()=>{ try{ if(MMGuide.tip()) MMGuide.hideTip(); }catch(e){} }")
        pg.wait_for_timeout(1500)
        ok("opens", pg.url.endswith("/art/rig2/index.html"))
        # --- the screen
        pg.evaluate("()=>localStorage.removeItem('mm-rig2-pick')"); pg.reload(); pg.wait_for_timeout(2000)
        tabs = pg.evaluate("[...document.querySelectorAll('#tabs button')].map(b=>[b.dataset.grp,b.textContent])")
        o["tabs"] = tabs; ok("tabs3", [t[0] for t in tabs] == ["mb", "rm", "app"])
        per = {}
        for g in ("mb", "rm", "app"):
            tapsel('#tabs button[data-grp="%s"]' % g); pg.wait_for_timeout(250)
            per[g] = pg.evaluate("[...document.querySelectorAll('#chars button')].map(b=>({id:b.dataset.id,t:b.textContent}))")
        o["counts"] = {k: len(v) for k, v in per.items()}
        ok("counts", o["counts"] == {"mb": 14, "rm": 11, "app": 8})
        allc = sum(per.values(), [])
        ok("teluguNames", all(any("\u0c00" <= ch <= "\u0c7f" for ch in c["t"]) for c in allc))
        ok("teluguFont", pg.evaluate("document.fonts.check(\"12px 'MM Te'\", 'కృష్ణుడు')"))
        ok("actions9", pg.evaluate("[...document.querySelectorAll('#acts button')].map(b=>b.dataset.act).join()") == "idle,walk,run,blink,smile,jump,dance,talk,slap")
        # tap through: a Mahabharatam hero, every action button, Meera, a Ramayana one
        drawn = {}
        for g, cid in (("mb", "bhima"), ("app", "meera"), ("rm", "hanuman")):
            tapsel('#tabs button[data-grp="%s"]' % g); pg.wait_for_timeout(200); tapsel('#chars button[data-id="%s"]' % cid); pg.wait_for_timeout(900)
            st = pg.evaluate("TEST2.state()")
            fr = []
            for a in ("walk", "dance", "jump"):
                tapsel('#acts button[data-act="%s"]' % a); pg.wait_for_timeout(450); fr.append(pg.evaluate("()=>document.getElementById('c').toDataURL('image/jpeg',.5).length"))
            drawn[cid] = [st["id"] == cid and st["ok"], len(set(fr)) == 3]
        o["drawn"] = drawn; ok("pickAndActionsByTap", all(v[0] and v[1] for v in drawn.values()))
        r = pg.evaluate("()=>{const c=document.getElementById('c'),r=c.getBoundingClientRect(),x=c.getContext('2d'),d=x.getImageData(0,0,c.width,c.height).data; let n=0; for(let i=0;i<d.length;i+=4*101){const R=d[i],G=d[i+1],B=d[i+2]; if(Math.abs(R-G)>70||B>R+25||(R<90&&G<90)) n++;} return {w:r.width,h:r.height,fig:n}}")
        o["canvas"] = r; ok("canvasFigure", r["w"] > 150 and r["h"] > 150 and r["fig"] > 40)
        ok("controlsOnScreen", pg.evaluate("""()=>['#back','#play','#acts button[data-act=slap]','#tabs button[data-grp=app]'].every(s=>{const e=document.querySelector(s),q=e.getBoundingClientRect(); return q.width>20&&q.height>20&&q.left>=0&&q.top>=0&&q.right<=innerWidth+1&&q.bottom<=innerHeight+1})"""))
        tapsel("#play"); pg.wait_for_timeout(200); ok("pause", pg.evaluate("document.getElementById('play').textContent==='▶'"))
        f1 = pg.evaluate("()=>document.getElementById('c').toDataURL('image/jpeg',.5)"); pg.wait_for_timeout(400); f2 = pg.evaluate("()=>document.getElementById('c').toDataURL('image/jpeg',.5)")
        ok("pauseFreezes", f1 == f2); tapsel("#play")
        res = pg.evaluate(CHECK); o["rig"] = {k: (v[:12] if isinstance(v, list) else v) for k, v in res.items()}
        ok("all33", res["n"] == 33 and not res["bad"]); ok("noNaN", not res["nan"]); ok("boneLengths", not res["len"])
        ok("noJointGaps", not res["gap"]); ok("actionsMove", not res["still"]); ok("faceActions", not res["face"])
        tapsel("#back"); pg.wait_for_url("**/index.html", timeout=15000); pg.wait_for_timeout(2500)
        ok("backToEditor", pg.evaluate("()=>{const s=document.getElementById('stage'); return !!s&&s.getBoundingClientRect().width>80}"))
        b.close()
finally:
    srv.terminate()
errs = [e for e in errs if "GL Driver Message (OpenGL, Performance" not in e]
ok("noConsoleErrors", len(errs) == 0); ok("noFailedRequests", len(bad) == 0)
o["errors"] = errs[:20]; o["badRequests"] = bad[:20]; o["fails"] = fails; o["pass"] = not fails
print("RESULT:", json.dumps(o, indent=1, ensure_ascii=False))
