/* Mini Maker v104 · 🎞 Video → Animation
   Owner: "When a normal video is uploaded, the animation characters must do exactly what happens in that video. Even actions
   and all, and then add anything more through VFX."
   MMV2A.detect(file, { fps, maxSec, onProgress, detector, signal }) -> Promise<frames>
       on the phone: MediaPipe Pose Landmarker (Apache-2.0, vendored lib/mediapipe/, lazy) with numPoses 4, VIDEO mode, the
       video is seeked frame by frame (fps up to 30) on a hidden <video>; nothing is uploaded. `detector(video, ms)` can
       replace the model (tests) and returns [{ img:[33 {x,y}], world:[33 {x,y,z}] }, …] for the people in that frame.
   MMV2A.fromFrames(frames, fps, { aspect }) -> analysis { fps, n, dur, tracks:[{ t0, t1, mocap, root, acts2, x0, y0 }] }
       tracking (greedy nearest hip centre, new track > 0.25 frame width away, ends after 0.5 s missing, < 1 s dropped),
       One Euro smoothing (keeps fast punch / kick peaks), root motion (x / z / jump height in metres from the image),
       action moments (punch, kick, jump landing, spin, run, fall).
   MMV2A.apply(an, at) -> the new characters (one undo step): a 3D person per track, c.mocap (3d/mm3d.js mocapLayer),
       c.root (applied in mm3d.js pose(), pure function of time), c.acts2 = [{t, kind, bone}] shown as ✦ on its bar.
   MMV2A.addVfx(list) -> Hero FX layers at each action moment (one undo step), anchored to the hitting hand / foot.
   Everything is data on the characters, so preview = export, and drafts / undo / .hsp.json carry it. */
(function () {
  "use strict";
  var KEYS = [0, 7, 8, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28, 31, 32]; // same 17 points as pose.js (v83)
  var MAXP = 4, PERSON_H = 1.7;
  function $(id) { return document.getElementById(id); }
  function H() { return window.HS; }
  function say(t) { try { H().toast(t); } catch (e) {} }
  function r3(v) { return Math.round(v * 1000) / 1000; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function base() { var s = document.querySelector('script[src*="vid2anim.js"]'); return s ? s.src.replace(/vid2anim\.js.*$/, "") : "./"; }

  /* ---------- the model (4 people) ---------- */
  var lmP = null;
  var lmDg = "GPU", lmModel = "lite";
  // v113: model = "lite" (default) or "full" (a full-body person read for fine moves when the phone's GPU is fast); the
  // reader is made again when the model changes
  function landmarker(cpu, model) {
    if (window.__v2aCpu) cpu = true; // test hook: CPU reader
    // v116: a software GPU (or a GPU this phone already found slow) = the CPU reader at once (no slow GPU reader made, timed and thrown away)
    if (!cpu && !lmP && window.MM116 && window.MM116.cpuFirst()) cpu = true;
    if (model && model !== lmModel) { release(); lmModel = model; }
    if (cpu && lmP && lmDg !== "CPU") { release(); }
    if (lmP) return lmP;
    var B = base() + "lib/mediapipe/";
    try { if (window.MMPose && window.MMPose.hush) window.MMPose.hush(); } catch (e) {} // quiets the runtime log lines (v105: without loading a 2nd GPU pose reader)
    // v112: one shared loader (mpload.js: checked bundle, fresh network copy, jsDelivr / Google fallbacks)
    lmP = window.MMMP.vision().then(function (X) {
      var V = X.V, fs = X.fs;
      return X.model(lmModel === "full" ? "pose_landmarker_full.task" : "pose_landmarker_lite.task").then(function (MU) {
        var mk = function (dg) { return V.PoseLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: MU, delegate: dg }, runningMode: "VIDEO", numPoses: MAXP, minPoseDetectionConfidence: 0.4, minPosePresenceConfidence: 0.4, minTrackingConfidence: 0.4 }); };
        // v106: some Android GPUs open the GPU reader but then find nobody; detect() then reads again on the CPU
        if (cpu) { lmDg = "CPU"; return mk("CPU"); }
        return mk("GPU").then(function (L) { lmDg = "GPU"; return L; }, function () { lmDg = "CPU"; return mk("CPU"); });
      });
    });
    lmP.catch(function () { lmP = null; });
    return lmP;
  }
  // v105: the GPU pose reader holds its own WebGL context + buffers; kept forever it took GPU memory the 3D preview
  // needs (Android then takes a context away). It is closed 15 s after the last video was read and made again when needed.
  var lmBusy = 0, lmRelT = 0;
  function lmUse() { lmBusy++; clearTimeout(lmRelT); }
  function lmDone() { lmBusy = Math.max(0, lmBusy - 1); clearTimeout(lmRelT); if (!lmBusy) lmRelT = setTimeout(function () { if (!lmBusy) release(); }, window.MM116 ? window.MM116.keepMs(lmDg) : window.__mmLmIdle != null ? +window.__mmLmIdle : 15000); } // v116: a CPU reader is kept 90 s (reused by the next video), a GPU one 15 s
  function release() { var p = lmP; lmP = null; if (p) p.then(function (L) { try { L.close(); } catch (e) {} }, function () {}); return !!p; }
  function wait(el, ev, ms) { return new Promise(function (ok, no) { var t = setTimeout(function () { cl(); no(new Error("The video did not answer (" + ev + ")")); }, ms || 15000); function h() { cl(); ok(); } function e2() { cl(); no(new Error("This video can't be opened here · try an MP4")); } function cl() { clearTimeout(t); el.removeEventListener(ev, h); el.removeEventListener("error", e2); } el.addEventListener(ev, h); el.addEventListener("error", e2); }); }

  // v106: + face expressions per person (MMFACE.videoFaces: each person's head cut out and read, blendshapes, CPU), every
  // frame (every 2nd at 30 fps); a test face reader may instead return faces with a nose point (matched to the nearest person). Nobody found with the GPU reader → the whole video is read again on the CPU.
  function detect(file, opt) {
    opt = opt || {};
    return detect1(file, opt, false).then(function (fr) {
      var any = fr.some(function (ps) { return ps && ps.length; });
      if (any || opt.detector || lmDg === "CPU" || (opt.signal && opt.signal.cancel)) return fr;
      if (opt.onRetry) opt.onRetry();
      return detect1(file, opt, true);
    });
  }
  function nearFace(p, fs) {
    var n = p.img && p.img[0], best = null, bd = 0.12; if (!n || !fs) return null;
    fs.forEach(function (f) { var d = Math.hypot(f.nose.x - n.x, f.nose.y - n.y); if (d < bd) { bd = d; best = f; } });
    return best ? best.bs : null;
  }
  // v107: FAST reading. The old way seeked the video to every frame (30 fps) and gave the full-size frame to the pose reader:
  // on a phone a seek costs a decode from the last key frame, so a 30 s clip took minutes. Now (default): the video PLAYS muted
  // (sequential decode, no seeks), requestVideoFrameCallback hands over frames, each analysed frame is drawn into a small canvas
  // (long side ANA_PX = 384 px; the pose model itself works at 256 px), analysis at ANA_FPS = 15 fps (the result is made smooth
  // at 30 fps afterwards: MM107.up), faces on every 2nd analysed frame (head crops cut from the full-size video). The playback
  // speed follows the reader (up to 4× when it keeps up, slower when it does not) so no frame is missed; samples are put on an even
  // time grid. No requestVideoFrameCallback / the video does not play → the seek way (also at 15 fps, small canvas).
  // opt.legacy = the v106 way (seek every frame at opt.fps, full-size frame), kept for the speed test.
  var ANA_FPS = 15, ANA_PX = 384;
  function small(v, cv, rot) {
    if (rot && window.MM109) { var rc = window.MM109.drawRot(v, rot, cv, ANA_PX); if (window.MM110 && rc) window.MM110.lowLight(rc, { src: v }); return rc; } // v109: a sideways video is read turned upright
    var w = v.videoWidth || 384, h = v.videoHeight || 384, k = Math.min(1, ANA_PX / Math.max(w, h));
    var W = Math.max(2, Math.round(w * k)), Hh = Math.max(2, Math.round(h * k));
    if (cv.width !== W || cv.height !== Hh) { cv.width = W; cv.height = Hh; }
    cv.getContext("2d").drawImage(v, 0, 0, W, Hh); if (window.MM110) window.MM110.lowLight(cv, { src: v }); return cv; // v110: low light → brighter for the pose reader
  }
  function detect1(file, opt, cpu) {
    if (!opt.legacy && !opt.detector && opt.mode !== "seek" && window.HTMLVideoElement && "requestVideoFrameCallback" in HTMLVideoElement.prototype)
      return detectPlay(file, opt, cpu).catch(function (e) { if (/cancelled/.test(e && e.message) || !/stalled/.test(e && e.message)) throw e; return detectSeek(file, opt, cpu); });
    return detectSeek(file, opt, cpu);
  }
  function readers(opt, cpu) {
    var wantF = opt.faces !== false && (opt.faceDetector || (!opt.detector && window.MMFACE));
    var fdet = !wantF ? Promise.resolve(null) : opt.faceDetector ? Promise.resolve({ detect: opt.faceDetector, done: function () {} }) : window.MMFACE.videoFaces().catch(function () { return null; });
    var det = opt.detector ? Promise.resolve({ fn: opt.detector }) : landmarker(cpu).then(mkFn, function (e) { throw new Error("Couldn't load the pose reader: " + ((e && e.message) || e)); });
    // v109: hands (open / closed fingers) — MM109.handReader (lib/mediapipe/hand_landmarker.task), or a test reader
    var wantH = window.MM109 && !window.__v109NoHands && (opt.handDetector || (!opt.detector && window.MMFACE));
    var hdet = !wantH ? Promise.resolve(null) : opt.handDetector ? Promise.resolve({ detect: opt.handDetector, done: function () {} }) : window.MM109.handReader().catch(function () { return null; });
    return Promise.all([det, fdet, hdet]);
  }
  // v108: VIDEO mode needs rising timestamps for the WHOLE life of a reader: a 2nd video read within 15 s (same reader)
  // started again at 0 ms → "Packet timestamp mismatch", nobody found. Each read now continues after the last stamp.
  function stamp(L) { var base = L.__last != null ? L.__last + 1000 : 0; return function (ms) { var t = Math.max((L.__last != null ? L.__last : -1) + 1, Math.round(base + ms)); L.__last = t; return t; }; }
  function mkFn(L) { var ts = stamp(L); return { fn: function (el, ms) { var r = L.detectForVideo(el, ts(ms)), out = []; if (r && r.landmarks) for (var i = 0; i < r.landmarks.length; i++) if (r.worldLandmarks && r.worldLandmarks[i]) out.push({ img: r.landmarks[i], world: r.worldLandmarks[i] }); return out; } }; }
  // v109: which way up the video stands (0 / 90 / 270): a few frames read each way before the real reading (MM109.probe).
  // opt.rot given (the sheet's ↻ Rotate video) = that way, no probe. The real reader gets a fresh timestamp base after it.
  // v113: MM113.probe = the 0° reading first: a confident upright person there = never turned (also a ↻ Rotate tap on an
  // upright video is refused); it also says whether one whole-body person is there (fine-move read: 30 fps) and how fast the
  // reader is (slow GPU → the CPU reader at once, full model only on a fast GPU). x.P = the probe's answer.
  function probeRot(v, x, opt, cpu, maxSec) {
    var M13 = window.MM113, M9 = window.MM109;
    if (opt.rot != null && !(M13 && +opt.rot && !opt.detector)) return Promise.resolve(+opt.rot || 0);
    if (!M9 || !M9.ST.probe || (opt.detector && !opt.probe) || window.__v109NoProbe) return Promise.resolve(opt.rot != null ? +opt.rot || 0 : 0);
    var D = x[0][0], dur = Math.min(maxSec, isFinite(v.duration) && v.duration > 0 ? v.duration : maxSec), pc = document.createElement("canvas");
    var seek = function (t) { if (Math.abs(v.currentTime - t) < 0.01 && v.readyState >= 2) return Promise.resolve(); var p = wait(v, "seeked", 8000); v.currentTime = t; return p; };
    var pr = M13 ? M13.probe(v, D.fn, seek, dur, pc, { rot: opt.rot, dg: opt.detector ? "test" : lmDg }) : M9.probe(v, D.fn, seek, dur, pc);
    return pr.then(function (r) {
      x.P = r;
      return seek(0).catch(function () {}).then(function () {
        if (opt.detector) return r.rot;
        var want = M13 ? M13.plan(r, lmDg, cpu, opt) : { cpu: cpu, model: lmModel };
        x.plan = want; if (want.cpu && !cpu && lmDg === "GPU" && window.MM116) window.MM116.rememberSlow(r.msRead); // v116: next video goes straight to the CPU reader
        return landmarker(want.cpu, want.model).then(function (L) { x.D2 = mkFn(L); return r.rot; }, function () { return r.rot; });
      });
    }, function () { return opt.rot != null ? +opt.rot || 0 : 0; });
  }
  function eta(t0, done, all) { var el = (performance.now() - t0) / 1000; return done > 0.02 ? Math.max(0, el / done * (all - done)) : null; }
  // v115: two read frames' poses blended at u (0..1), people paired by their hip centre; face / hands from the nearer frame
  function blendPs(A, B, u) {
    if (!A || !B || !A.length || A.length !== B.length) return null; u = Math.max(0, Math.min(1, u));
    var used = {}, out = [];
    for (var i = 0; i < A.length; i++) {
      var a = A[i], best = -1, bd = 1e9; if (!a || !a.img || !a.world) return null;
      for (var k = 0; k < B.length; k++) { if (used[k] || !B[k] || !B[k].img) continue; var d = Math.hypot(a.img[23].x + a.img[24].x - B[k].img[23].x - B[k].img[24].x, a.img[23].y + a.img[24].y - B[k].img[23].y - B[k].img[24].y); if (d < bd) { bd = d; best = k; } }
      if (best < 0 || bd > 0.3) return null; used[best] = 1; var b = B[best], n = u < 0.5 ? a : b;
      var ha = [a.world[23].x - a.world[24].x, a.world[23].z - a.world[24].z], hb = [b.world[23].x - b.world[24].x, b.world[23].z - b.world[24].z]; // a left / right flip between the two reads: no blend
      if (ha[0] * hb[0] + ha[1] * hb[1] < 0.3 * Math.hypot(ha[0], ha[1]) * Math.hypot(hb[0], hb[1])) return null;
      var L = function (P, Q) { return P.map(function (p, j) { var q = Q[j] || p; return { x: p.x + (q.x - p.x) * u, y: p.y + (q.y - p.y) * u, z: (p.z || 0) + ((q.z || 0) - (p.z || 0)) * u, visibility: Math.min(p.visibility == null ? 1 : p.visibility, q.visibility == null ? 1 : q.visibility) }; }); };
      var o = { img: L(a.img, b.img), world: L(a.world, b.world) }; for (var kk in n) if (kk !== "img" && kk !== "world") o[kk] = n[kk];
      if (!o._ls && (a._ls || b._ls)) o._ls = a._ls || b._ls; // the look / face crops taken with either read frame stay with the person
      out.push(o);
    }
    return out;
  }
  function detectPlay(file, opt, cpu) {
    var fps = Math.min(30, opt.fps || ANA_FPS), maxSec = opt.maxSec || 30, onp = opt.onProgress || function () {}, sig = opt.signal || {};
    var v = document.createElement("video"); v.muted = true; v.playsInline = true; v.preload = "auto"; v.crossOrigin = "anonymous"; v.defaultMuted = true;
    var url = typeof file === "string" ? file : URL.createObjectURL(file); v.src = url;
    lmUse(); var FD = null, HD = null, cv = document.createElement("canvas"), T0 = performance.now();
    var PXG = !opt.detector && window.MM118 && window.MM118.grabber ? window.MM118.grabber(file) : null; // v118: a light copy of every frame for the side-by-side preview
    var st = window.__v2aStat = { mode: "play", fps: fps, px: ANA_PX, rate: [], det: 0, n: 0 };
    var rot = opt.rot != null ? +opt.rot || 0 : 0, rcv = null, bcv = document.createElement("canvas");
    var q13 = null, fEvery = 2, hEvery = window.MM109 ? window.MM109.HAND_EVERY : 3, ons = opt.onStage || function () {};
    ons("load");
    return Promise.all([readers(opt, cpu), wait(v, "loadedmetadata")]).then(function (x) { if (sig.cancel) throw new Error("cancelled"); ons("probe"); return probeRot(v, x, opt, cpu, maxSec).then(function (r) { rot = r; st.rot = rot; return x; }); }).then(function (x) {
      if (sig.cancel) throw new Error("cancelled"); // v116: Cancel during the load / probe stops here (no read started)
      var D = x[0][0]; FD = x[0][1]; HD = x[0][2]; st.dg = lmDg; if (window.MM116) { st.v116 = window.MM116.stat().why || ""; }
      if (x.D2) D = x.D2;
      // v113: one whole-body person (dance / sport) = fine moves: read at 30 fps (faces every 4th, hands every 6th read frame)
      if (x.P) { st.probe = x.P; if (x.P.refused != null) st.refused = x.P.refused; }
      if (x.plan) { st.plan = x.plan; st.model = lmModel; if (x.plan.cpu && lmDg === "CPU") st.switch = st.switch || "probe: GPU " + Math.round(x.P && x.P.msRead || 0) + " ms/read → CPU"; }
      // v114: EVERY video gets the fine-move read (not only one whole-body upright dancer): any person the probe found, turned
      // or not, several people, waist-up; no probe (test reader) = fine too. The full pose model still needs one whole body.
      if ((x.P ? (x.P.q || x.P.q14) : !!window.MM114) && !opt.fps && window.MM113 && window.MM113.ST.fine) { q13 = { fps: window.__v113Fps || window.MM113.ST.fps }; fps = q13.fps; fEvery = 6; hEvery = 10; st.fps = fps; st.q = 1;
        // the probe already timed this same reader (CPU): a slow one starts at the lower rate (no 10 frames at 30 fps first)
        if (!window.__v113Fps && x.P.dg === lmDg && x.P.msRead > 0) { var pf0 = x.P.msRead * 1.7; if (pf0 > 90) fps = 15; else if (pf0 > 55) fps = 20; if (fps !== q13.fps) { st.fps = fps; st.fpsDown = "probe " + x.P.msRead + " ms/read → " + fps + " fps"; q13.early = 1; } }
        if (fps < 30) { fEvery = 8; hEvery = 15; } }
      var big = function () { return rot ? window.MM109.drawRot(v, rot, bcv, 960) : v; }; // v109: look / face crops from the turned frame
      var dur = Math.min(maxSec, isFinite(v.duration) && v.duration > 0 ? v.duration : maxSec), n = Math.max(1, Math.floor(dur * fps));
      var aspect = v.videoWidth > 0 && v.videoHeight > 0 ? v.videoWidth / v.videoHeight : 16 / 9; if (rot === 90 || rot === 270) aspect = 1 / aspect;
      var lastMT = null, srcDt = 1, smp = [], last = -1, lastF = -1, nextT = 0, k = 0, avg = 0, pAvg = 0, switched = false, rate = 2; try { v.playbackRate = rate; } catch (e) {}
      onp(0, n, null);
      return new Promise(function (ok, no) {
        var done = false, stall = 0, seen = 0;
        function fin(e) { if (done) return; done = true; clearInterval(iv); try { v.pause(); } catch (er) {} if (e) no(e); else ok(); }
        var iv = setInterval(function () { if (sig.cancel) return fin(new Error("cancelled")); if (v.ended || v.currentTime >= dur - 0.02) return fin(); if (++stall > 30) fin(new Error(seen ? "stalled" : "stalled (no frames)")); }, 100);
        function cb(now, meta) {
          if (done) return; stall = 0; seen++;
          var t = meta && meta.mediaTime != null ? meta.mediaTime : v.currentTime;
          if (t >= dur) return fin();
          // v113: the frame step of the video itself (60 fps phone video: 1/60 s): a frame is taken when it is the nearest one to the
          // next grid time (the old 0.5 / fps room took ~22 frames a second from a 60 fps video at 15 fps: slower, uneven)
          if (lastMT != null && t > lastMT) srcDt = Math.min(srcDt, t - lastMT); lastMT = t;
          if (t + Math.min(0.5 / fps, srcDt * 0.55) >= nextT) {
            // the video waits while this frame is read (pause = no frame is skipped; play again = the next frames decode in order, no seek)
            try { v.pause(); } catch (e) {}
            if (PXG) { try { PXG(v, t); } catch (e) {} } // v118: the read frame (the video waits here anyway: no frame is lost)
            var ms = Math.max(last + 1, Math.round(t * 1000)), a0 = performance.now(); last = ms;
            var ps = []; try { ps = D.fn(small(v, cv, rot), ms) || []; } catch (e) { ps = []; }
            ps = ps.slice(0, MAXP);
            var dp = performance.now() - a0; st.pdet = (st.pdet || 0) + dp; pAvg = k ? pAvg * 0.7 + dp * 0.3 : dp;
            var a1 = performance.now();
            if (FD && ps.length && k % fEvery === 0) { var fs = null; try { var fm = Math.max(lastF + 1, ms); lastF = fm; fs = FD.detect(rot ? big() : v, fm, ps); } catch (e) { fs = null; } if (fs) ps.forEach(function (p, j) { var b = fs[j]; if (b && b.nose) b = nearFace(p, fs); if (b) p.face = b; }); }
            var a2 = performance.now(); st.fdet = (st.fdet || 0) + a2 - a1;
            if (HD && ps.length && k % hEvery === 1) { var hs = null; try { hs = HD.detect(rot ? big() : v, ps); } catch (e) { hs = null; } if (hs) ps.forEach(function (p, j) { if (hs[j]) p.hands = hs[j]; }); st.hands = (st.hands || 0) + 1; } // v109: fingers every 3rd frame
            var a3 = performance.now(); st.hdet = (st.hdet || 0) + a3 - a2;
            if (window.MM108 && ps.length && (!st.look || (st.look.n < 8 && t - st.look.last >= 0.7))) { try { window.MM108.grab(st, rot ? big() : v, t, ps); } catch (e) {} } // v108: a few person / face crops for the look
            var dt = performance.now() - a0; avg = k ? avg * 0.8 + dt * 0.2 : dt; st.det += dt; st.n++;
            smp.push({ t: t, ps: ps }); k++; nextT = t + 1 / fps; if (window.__v113Dbg) (st.tl = st.tl || []).push([+t.toFixed(3), fps, +nextT.toFixed(3)]);
            // speed: one analysed frame per 1/fps of video, with 20 % room; 0.25× … 4×
            // between two read frames the video only has to move 1/fps s: fast (up to 4×) unless the frames come too far apart
            // v113: a fine-move read (30 fps) plays at most 2× and drops to 1× after a missed frame (no holes in fast moves)
            var want = smp.length > 1 && t - smp[smp.length - 2].t > 1.6 / fps ? (q13 ? 1 : Math.max(1, rate * 0.7)) : Math.min(q13 ? (fps >= 30 ? 1.25 : 2) : 4, rate * 1.25);
            // v113: speed first: after 10 read frames a fine-move read keeps 30 fps only on a fast reader (phone GPU); a slow one
            // (CPU / software GL) reads at 20 or 15 fps so the whole conversion takes no longer than before (v112 read at 15 fps)
            if (q13 && k === 10 && !window.__v113Fps && !q13.early) { var pf = st.det / Math.max(1, st.n), f2 = pf <= 55 ? fps : pf <= 90 ? Math.min(fps, 20) : Math.min(fps, 15); st.perFrame = Math.round(pf); if (f2 !== fps) { fps = f2; n = Math.max(1, Math.floor(dur * fps)); st.fps = fps; st.fpsDown = Math.round(pf) + " ms/frame → " + fps + " fps"; fEvery = 8; hEvery = 15; } }
            if (Math.abs(want - rate) > 0.1) { rate = want; try { v.playbackRate = rate; } catch (e) {} st.rate.push(+rate.toFixed(2)); }
            onp(Math.min(n, Math.round(t * fps)), n, eta(T0, t / dur, 1));
            v.requestVideoFrameCallback(cb);
            // GPU first; a GPU reader slower than SLOW_GPU ms a frame after 3 frames (software GL, weak phone GPU) → the CPU reader
            if (k === 3 && !switched && lmDg === "GPU" && !opt.detector && pAvg > (window.__v2aSlowGpu || 120)) {
              switched = true; stall = -80; st.switch = "GPU " + Math.round(pAvg) + " ms/frame → CPU"; last = -1; if (window.MM116) window.MM116.rememberSlow(pAvg);
              // v108: the frames the GPU reader read are dropped and the CPU reader starts again from 0 s, so the two readers'
              // slightly different poses never meet in one take (v107 jumped there)
              smp.length = 0; k = 0; nextT = 0; lastF = -1; st.look = null; st.restart = 1;
              landmarker(true, lmModel).then(function (L) { D = mkFn(L); st.dg = lmDg; }, function () {}).then(function () { if (done) return; try { v.currentTime = 0; } catch (e) {} var p3 = v.play(); if (p3 && p3.catch) p3.catch(function () {}); });
              return;
            }
            var pl2 = v.play(); if (pl2 && pl2.catch) pl2.catch(function () {});
            return;
          }
          v.requestVideoFrameCallback(cb);
        }
        v.requestVideoFrameCallback(cb);
        var pl = v.play(); if (pl && pl.catch) pl.catch(function () { fin(new Error("stalled (no play)")); });
      }).then(function () {
        if (!smp.length) throw new Error("stalled (no frames)");
        // samples → an even time grid (nearest sample within 1.5 grid steps, else nobody seen there)
        var frames = [], j = 0;
        for (var i = 0; i < n; i++) {
          var tt = i / fps; while (j < smp.length - 1 && Math.abs(smp[j + 1].t - tt) <= Math.abs(smp[j].t - tt)) j++;
          // v115: between two read frames the pose is blended at the grid time (the nearest frame held twice = a step in the moves)
          var near = Math.abs(smp[j].t - tt) <= 1.5 / fps ? smp[j].ps : [], lo = smp[j].t <= tt ? j : j - 1, hi = lo + 1;
          if (window.MM115 && lo >= 0 && hi < smp.length && smp[hi].t - smp[lo].t > 1e-4 && smp[hi].t - smp[lo].t <= 2.6 / fps) { var bl = blendPs(smp[lo].ps, smp[hi].ps, (tt - smp[lo].t) / (smp[hi].t - smp[lo].t)); if (bl) near = bl; }
          frames.push(near);
        }
        onp(n, n, 0);
        frames.fps = fps; frames.aspect = aspect; frames.dur = +(n / fps).toFixed(2); frames.name = (file && file.name) || "video"; frames.mode = "play"; frames.rot = rot; frames.rotSet = opt.rot != null && st.refused == null;
        if (st.refused != null) frames.rotRefused = st.refused; if (q13) frames.q113 = 1; if (st.probe && st.probe.up) frames.up113 = 1; frames.model = lmModel;
        st.secs = +((performance.now() - T0) / 1000).toFixed(2); st.samples = smp.length;
        return frames;
      });
    }).finally(function () { if (PXG) PXG.done(); lmDone(); if (FD) FD.done(); if (HD) HD.done(); if (typeof file !== "string") URL.revokeObjectURL(url); v.removeAttribute("src"); try { v.load(); } catch (e) {} });
  }
  function detectSeek(file, opt, cpu) {
    var fps = Math.min(30, opt.fps || (opt.legacy ? 30 : ANA_FPS)), maxSec = opt.maxSec || 30, onp = opt.onProgress || function () {}, sig = opt.signal || {};
    var v = document.createElement("video"); v.muted = true; v.playsInline = true; v.preload = "auto"; v.crossOrigin = "anonymous";
    var url = typeof file === "string" ? file : URL.createObjectURL(file); v.src = url;
    var own = !opt.detector; if (own) lmUse(); var scv = document.createElement("canvas"), T0 = performance.now();
    var PXG = !opt.detector && window.MM118 && window.MM118.grabber ? window.MM118.grabber(file) : null; // v118: the light copy (read frames only here)
    var wantF = opt.faces !== false && (opt.faceDetector || (!opt.detector && window.MMFACE)), FD = null;
    var fdet = !wantF ? Promise.resolve(null) : opt.faceDetector ? Promise.resolve({ detect: opt.faceDetector, done: function () {} }) : window.MMFACE.videoFaces().catch(function () { return null; }); // no face reader → moves only
    var det = opt.detector ? Promise.resolve({ fn: opt.detector }) : landmarker(cpu).then(function (L) {
      var ts = stamp(L); return { fn: function (el, ms) { var r = L.detectForVideo(el, ts(ms)), out = []; if (r && r.landmarks) for (var i = 0; i < r.landmarks.length; i++) if (r.worldLandmarks && r.worldLandmarks[i]) out.push({ img: r.landmarks[i], world: r.worldLandmarks[i] }); return out; } };
    }, function (e) { throw new Error("Couldn't load the pose reader: " + ((e && e.message) || e)); });
    var rot = opt.rot != null ? +opt.rot || 0 : 0, bcv = document.createElement("canvas");
    // v114: the fallback seek reader reads fingers too (it had no hand reader) and gets the same fine-move read as the play way
    var wantH = window.MM109 && !window.__v109NoHands && !opt.legacy && (opt.handDetector || (!opt.detector && window.MMFACE)), HD = null;
    var hdet = !wantH ? Promise.resolve(null) : opt.handDetector ? Promise.resolve({ detect: opt.handDetector, done: function () {} }) : window.MM109.handReader().catch(function () { return null; });
    var P14 = null, q14 = false, ons = opt.onStage || function () {}; ons("load");
    return Promise.all([det, wait(v, "loadedmetadata"), fdet, hdet]).then(function (x) { if (sig.cancel) throw new Error("cancelled"); ons("probe"); var px = [[x[0]]]; return probeRot(v, px, opt, cpu, maxSec).then(function (r) { rot = r; if (px.D2) x[0] = px.D2; P14 = px.P || null; return x; }); }).then(function (x) {
      if (sig.cancel) throw new Error("cancelled");
      FD = x[2]; HD = x[3]; var big = function () { return rot ? window.MM109.drawRot(v, rot, bcv, 960) : v; };
      q14 = !!(window.MM114 && window.MM113 && window.MM113.ST.fine && !opt.legacy && !opt.fps && (!opt.detector || opt.probe || opt.fine14) && (P14 ? (P14.q || P14.q14) : true));
      if (q14) fps = window.MM114.seekFps(P14);
      var fstep = fps > 15 ? 2 : 1, hstep = fps > 20 ? 4 : 3, lastF = -1, lk = {};
      var D = x[0], dur = Math.min(maxSec, isFinite(v.duration) && v.duration > 0 ? v.duration : maxSec), n = Math.max(1, Math.floor(dur * fps)), frames = [], i = 0, last = -1, hN = 0;
      var aspect = v.videoWidth > 0 && v.videoHeight > 0 ? v.videoWidth / v.videoHeight : 16 / 9; if (rot === 90 || rot === 270) aspect = 1 / aspect;
      onp(0, n);
      function next() {
        if (sig.cancel) return Promise.reject(new Error("cancelled"));
        if (i >= n) return Promise.resolve();
        var t = Math.min(dur - 0.001, i / fps);
        v.currentTime = t;
        return wait(v, "seeked").then(function () {
          if (PXG) { try { PXG(v, t); } catch (e) {} }
          var ms = Math.max(last + 1, Math.round(t * 1000)); last = ms; // VIDEO mode needs rising timestamps
          var ps = []; try { ps = D.fn(rot ? small(v, scv, rot) : opt.legacy || opt.detector ? v : small(v, scv), ms) || []; } catch (e) { ps = []; }
          ps = ps.slice(0, MAXP);
          if (window.MM108 && ps.length) { try { window.MM108.grab(lk, rot ? big() : v, t, ps); } catch (e) {} } // v108: look samples
          if (FD && ps.length && i % fstep === 0) { var fs = null; try { var fm = Math.max(lastF + 1, ms); lastF = fm; fs = FD.detect(rot ? big() : v, fm, ps); } catch (e) { fs = null; } if (fs) ps.forEach(function (p, j) { var b = fs[j]; if (b && b.nose) b = nearFace(p, fs); if (b) p.face = b; }); }
          if (HD && ps.length && i % hstep === 1) { var hs = null; try { hs = HD.detect(rot ? big() : v, ps); } catch (e) { hs = null; } if (hs) ps.forEach(function (p, j) { if (hs[j]) p.hands = hs[j]; }); hN++; } // v114: fingers in the seek way too
          frames.push(ps); i++; onp(i, n, eta(T0, i / n, 1));
          return next();
        });
      }
      return next().then(function () { frames.fps = fps; frames.aspect = aspect; frames.dur = +(n / fps).toFixed(2); frames.name = (file && file.name) || "video"; frames.mode = opt.legacy ? "legacy" : "seek"; frames.rot = rot; frames.rotSet = opt.rot != null && !(P14 && P14.refused != null); window.__v2aStat = { mode: frames.mode, fps: fps, secs: +((performance.now() - T0) / 1000).toFixed(2), dg: lmDg, q: q14 ? 1 : 0, hands: hN, probe: P14 };
        if (q14) { frames.q113 = 1; frames.model = lmModel; if (P14 && P14.up) frames.up113 = 1; if (P14 && P14.refused != null) frames.rotRefused = P14.refused; } // v114: the same smooth path as the play way
        return frames; });
    }).finally(function () { if (PXG) PXG.done(); if (own) lmDone(); if (FD) FD.done(); if (HD) HD.done(); if (typeof file !== "string") URL.revokeObjectURL(url); v.removeAttribute("src"); try { v.load(); } catch (e) {} });
  }

  /* ---------- One Euro filter (Casiez et al. 2012): little lag on fast moves, little jitter when still ---------- */
  function oneEuro(arr, fps, minCut, beta, dCut) {
    var out = new Array(arr.length), te = 1 / fps, xp = null, dxp = 0;
    function alpha(c) { var r = 2 * Math.PI * c * te; return r / (r + 1); }
    for (var i = 0; i < arr.length; i++) {
      var x = arr[i]; if (x == null || !isFinite(x)) { out[i] = xp; continue; }
      if (xp == null) { xp = x; out[i] = x; continue; }
      var dx = (x - xp) / te, ad = alpha(dCut); dxp = ad * dx + (1 - ad) * dxp;
      var c = minCut + beta * Math.abs(dxp), a = alpha(c); xp = a * x + (1 - a) * xp; out[i] = xp;
    }
    return out;
  }

  /* ---------- tracking: which detection is which person ---------- */
  function hipC(p) { var a = p.img[23], b = p.img[24]; return [(a.x + b.x) / 2, (a.y + b.y) / 2]; }
  // v108: the cost also uses where the person is going (hip speed) and how big the person is, so two people crossing or
  // standing close do not swap (v107: nearest hip centre only)
  function sizeOf(p) { var I = p.img, ft = Math.max(I[27].y, I[28].y), sh = Math.hypot(I[11].x - I[12].x, I[11].y - I[12].y); return Math.max(0.02, ft - I[0].y) + sh * 0.5; }
  // v110: a waist-up person (hips / feet out of the picture): the reader's guessed hips and feet jump around, so tracking uses
  // the shoulders (+ 1.3 shoulder widths down) and the head → shoulders size instead; otherwise the same as before
  function seen(q) { return (q.visibility == null || q.visibility > 0.5) && q.y < 1.02 && q.y > -0.02; }
  function trC(p) { var I = p.img; if (seen(I[23]) && seen(I[24])) return hipC(p); var sw = Math.hypot(I[11].x - I[12].x, I[11].y - I[12].y); return [(I[11].x + I[12].x) / 2, (I[11].y + I[12].y) / 2 + sw * 1.3]; }
  function trSz(p) { var I = p.img; if (seen(I[27]) || seen(I[28])) return sizeOf(p); var sh = Math.hypot(I[11].x - I[12].x, I[11].y - I[12].y); return Math.max(0.02, ((I[11].y + I[12].y) / 2 - I[0].y) * 4.2) + sh * 0.5; }
  function track(frames, fps) {
    var T = [], miss = Math.round(0.5 * fps);
    frames.forEach(function (ps0, f) {
      // v108: the reader sometimes returns one person twice (two poses on one body): the 2nd copy is dropped
      var ps = []; (ps0 || []).forEach(function (p) { if (!p || !p.img || p.img.length < 33) return; var c = trC(p), z = trSz(p); if (ps.some(function (q) { var d = trC(q); return Math.hypot(c[0] - d[0], c[1] - d[1]) < 0.06 && Math.abs(trSz(q) - z) / Math.max(z, trSz(q)) < 0.3; })) return; ps.push(p); });
      var open = T.filter(function (tr) { return f - tr.last <= miss; }), used = {}, pairs = [];
      (ps || []).forEach(function (p, j) { if (!p || !p.img || !p.world || p.img.length < 33) return; var c = trC(p), sz = trSz(p);
        open.forEach(function (tr, k) { var g = f - tr.last, px = tr.c[0] + tr.v[0] * g, py = tr.c[1] + tr.v[1] * g, ds = Math.abs(sz - tr.sz) / Math.max(tr.sz, sz);
          pairs.push([Math.hypot(c[0] - px, (c[1] - py) * 0.6) + 0.15 * ds, j, k, Math.hypot(c[0] - tr.c[0], (c[1] - tr.c[1]) * 0.6)]); }); });
      pairs.sort(function (a, b) { return a[0] - b[0]; });
      var taken = {};
      pairs.forEach(function (q) { if (q[3] > 0.25 + 0.02 * (f - open[q[2]].last) || used[q[1]] || taken[q[2]]) return; used[q[1]] = 1; taken[q[2]] = 1; var tr = open[q[2]], p = ps[q[1]], c = trC(p), g = Math.max(1, f - tr.last);
        tr.v = [tr.v[0] * 0.6 + (c[0] - tr.c[0]) / g * 0.4, tr.v[1] * 0.6 + (c[1] - tr.c[1]) / g * 0.4]; tr.f[f] = p; tr.c = c; tr.sz = tr.sz * 0.8 + trSz(p) * 0.2; tr.last = f; });
      (ps || []).forEach(function (p, j) { if (used[j] || !p || !p.img || !p.world || p.img.length < 33) return; if (T.length >= 8) return; var tr = { f: {}, c: trC(p), v: [0, 0], sz: trSz(p), first: f, last: f }; tr.f[f] = p; T.push(tr); });
    });
    // v108: pieces of one person (lost for up to 1 s, found again near where it was going) are joined into one track
    T.sort(function (a, b) { return a.first - b.first; });
    for (var a = 0; a < T.length; a++) for (var b = a + 1; b < T.length; b++) {
      var A = T[a], B = T[b]; if (!A || !B || B.first <= A.last || B.first - A.last > fps) continue;
      var bc = trC(B.f[B.first]), g = B.first - A.last, px = A.c[0] + A.v[0] * g, py = A.c[1] + A.v[1] * g;
      if (Math.hypot(bc[0] - px, (bc[1] - py) * 0.6) > 0.3 || T.some(function (C, ci) { return ci !== a && ci !== b && C && C.first <= B.first && C.last >= A.last && Math.hypot(trC(C.f[C.last])[0] - bc[0], 0) < 0.1; })) continue;
      for (var kf in B.f) A.f[kf] = B.f[kf]; A.last = B.last; A.c = B.c; A.v = B.v; T[b] = null;
    }
    T = T.filter(Boolean);
    return T.filter(function (tr) { return (tr.last - tr.first + 1) / fps >= 1; })
      .sort(function (a, b) { return b.last - b.first - (a.last - a.first); }).slice(0, MAXP)
      .sort(function (a, b) { return a.c[0] - b.c[0]; }); // left to right on screen = Person 1, 2, …
  }

  /* ---------- analysis of one person ---------- */
  function analyse(tr, fps, aspect, opt2) {
    opt2 = opt2 || {};
    var f0 = tr.first, f1 = tr.last, n = f1 - f0 + 1, i, k;
    // fill frames where the person was missed with the nearest seen frame
    var P = [];
    for (i = 0; i < n; i++) { var p = tr.f[f0 + i]; if (!p) { for (var d = 1; d < n; d++) { if (tr.f[f0 + i - d]) { p = tr.f[f0 + i - d]; break; } if (tr.f[f0 + i + d]) { p = tr.f[f0 + i + d]; break; } } } P.push(p); }
    // world landmarks (metres, hips at 0, y down), One Euro per coordinate
    // v108 (default): MM108.clean = flips fixed, unsure joints filled, spikes removed, zero-lag One Euro per joint, bone lengths kept
    var CL = null, Pm = null;
    if (window.MM108 && !opt2.v107) { Pm = []; for (i = 0; i < n; i++) Pm.push(tr.f[f0 + i] || null); CL = window.MM108.clean(Pm, fps, { strong: opt2.strong !== false }); }
    var W = CL ? CL.W : KEYS.map(function (key) { return [0, 1, 2].map(function (q) { var nm = "xyz"[q]; return oneEuro(P.map(function (p) { return +p.world[key][nm] || 0; }), fps, 1.5, 4, 1.0); }); });
    var dd = [];
    for (i = 0; i < n; i++) for (k = 0; k < KEYS.length; k++) for (var q = 0; q < 3; q++) dd.push(r3(W[k][q][i]));
    var wp = function (kk, j) { var ix = KEYS.indexOf(kk); return [W[ix][0][j], W[ix][1][j], W[ix][2][j]]; };
    // image: hip centre x, lowest foot y, body height (nose → ankles) in frame heights
    var hx = [], fy = [], bh = [];
    if (CL) { var IX = function (kk, q, j) { return CL.I[KEYS.indexOf(kk)][q][j]; };
      for (i = 0; i < n; i++) { hx.push((IX(23, 0, i) + IX(24, 0, i)) / 2); var ft2 = Math.max(IX(27, 1, i), IX(28, 1, i), IX(31, 1, i), IX(32, 1, i)); fy.push(ft2); bh.push(Math.max(0.05, (ft2 - IX(0, 1, i)) / 0.9)); } }
    else P.forEach(function (p) { var I = p.img, c = hipC(p); hx.push(c[0]); var ft = Math.max(I[27].y, I[28].y, I[31].y, I[32].y); fy.push(ft); bh.push(Math.max(0.05, (ft - I[0].y) / 0.9)); });
    hx = oneEuro(hx, fps, 1.2, 20, 1); fy = oneEuro(fy, fps, 1.2, 20, 1); bh = oneEuro(bh, fps, 0.4, 0.05, 1);
    var bh0 = bh.slice().sort(function (a, b) { return a - b; })[Math.floor(n / 2)];
    // metres per frame height at the person: PERSON_H / body height; camera distance from a ~50° tall lens
    var mpf = function (j) { return PERSON_H / bh[j]; }, tanH = Math.tan(25 * Math.PI / 180), D0 = (PERSON_H / bh[0]) / (2 * tanH);
    // the floor under the feet: the lowest foot over a 1.5 s window (a jump lifts the feet above it)
    var win = Math.round((CL ? 0.45 : 0.75) * fps), ground = []; // v108: shorter floor window (a panning / tilting camera moved the floor line → walks read as jumps)
    for (i = 0; i < n; i++) { var g = 0; for (var j = Math.max(0, i - win); j <= Math.min(n - 1, i + win); j++) g = Math.max(g, fy[j]); ground.push(g); }
    var rx = [], rz = [], ry = [], hy = [], hg = [];
    // v108: a jump lifts the hips too: the lift is the smaller of the feet's and the hips' rise over their own floor line
    if (CL) { for (i = 0; i < n; i++) hy.push((CL.I[KEYS.indexOf(23)][1][i] + CL.I[KEYS.indexOf(24)][1][i]) / 2); for (i = 0; i < n; i++) { var g2 = 0; for (j = Math.max(0, i - win); j <= Math.min(n - 1, i + win); j++) g2 = Math.max(g2, hy[j]); hg.push(g2); } }
    for (i = 0; i < n; i++) {
      rx.push(r3(clamp((hx[i] - hx[0]) * aspect * mpf(i), -8, 8)));
      rz.push(r3(clamp((D0 - D0 * bh[0] / bh[i]) * 0.6, -4, 4)));
      var lift = (ground[i] - fy[i]) * mpf(i); if (CL) lift = Math.min(lift, (hg[i] - hy[i]) * mpf(i) + 0.02, 0.9);
      ry.push(r3(lift > (CL ? 0.06 : 0.04) ? Math.min(3, lift - (CL ? 0.03 : 0)) : 0));
    }
    var root = { fps: fps, n: n, x: rx, z: rz, y: ry };
    // yaw (hip line), for spins
    var yaw = [], prev = null, off = 0;
    for (i = 0; i < n; i++) { var L = wp(23, i), R = wp(24, i), a = Math.atan2(-(L[2] - R[2]), L[0] - R[0]); if (prev != null) { var dA = a - prev; if (dA > Math.PI) off -= 2 * Math.PI; else if (dA < -Math.PI) off += 2 * Math.PI; } prev = a; yaw.push(a + off); }
    var acts = moments(wp, root, yaw, n, fps);
    // v106: face keys (0..100) — jaw, blinks, smile, brows up / down, pucker — lightly smoothed (blinks stay)
    var fcap = null, nf = 0; for (i = 0; i < n; i++) { var pf = tr.f[f0 + i]; if (pf && pf.face) nf++; }
    if (nf >= Math.max(2, n * 0.1)) {
      fcap = { v: 1, fps: fps, n: n, a: 0 };
      [["lx", "lx"], ["ly", "ly"], ["hy", "hy"], ["hp", "hp"], ["hr", "hr"], ["jaw", "jaw"], ["bl", "blL"], ["br", "blR"], ["sm", "sm"], ["bu", "bu"], ["bd", "bd"], ["pk", "pk"]].forEach(function (q) {
        var raw = []; for (var j2 = 0; j2 < n; j2++) { var pf2 = tr.f[f0 + j2]; raw.push(pf2 && pf2.face && pf2.face[q[1]] != null ? +pf2.face[q[1]] : null); }
        var first = null; for (j2 = 0; j2 < n; j2++) if (raw[j2] != null) { first = raw[j2]; break; }
        if (first == null && /^(lx|ly|hy|hp|hr)$/.test(q[0])) return; // v109 keys only when the face reader gave them
        if (raw[0] == null) raw[0] = first;
        var sm = oneEuro(raw, fps, q[0] === "bl" || q[0] === "br" ? 6 : 3, 1.5, 1);
        if (q[0] === "hp") { var mh = sm.slice().sort(function (x, y) { return x - y; })[Math.floor(sm.length / 2)]; sm = sm.map(function (v) { return 0.5 + ((v || 0) - mh) * 2.5; }); } // v109: nod = nose height vs the clip's own resting height
        fcap[q[0]] = sm.map(function (v) { return Math.round(clamp(v || 0, 0, 1) * 100); });
      });
    }
    // v108: the look samples (person / face crops) of this person
    var ls = []; for (i = 0; i < n; i++) { var pq = tr.f[f0 + i]; if (pq && pq._ls && ls.indexOf(pq._ls) < 0) ls.push(pq._ls); }
    var hcap = window.MM109 && !opt2.v107 ? window.MM109.hcapOf(tr, f0, n, fps) : null; // v109: hands open / closed
    return { t0: f0 / fps, t1: (f1 + 1) / fps, n: n, mocap: { v: 1, fps: fps, n: n, d: dd, a: 0, w: 1, name: "video" }, root: root, acts2: acts, fcap: fcap, hcap: hcap, x0: r3(clamp(hx[0], 0.05, 0.95)), y0: r3(clamp(fy[0], 0.55, 0.98)), h0: bh0, yaw: yaw, lookSamples: ls, clean: CL ? CL.stat : null };
  }
  function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }
  function ang(a, b, c) { var u = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], v = [c[0] - b[0], c[1] - b[1], c[2] - b[2]]; var d = (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (Math.hypot(u[0], u[1], u[2]) * Math.hypot(v[0], v[1], v[2]) || 1); return Math.acos(clamp(d, -1, 1)) * 180 / Math.PI; }
  function moments(wp, root, yaw, n, fps) {
    var out = [], dt = 1 / fps, i;
    function spd(kk, j) { if (j < 1) return 0; var a = wp(kk, j), b = wp(kk, j - 1); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / dt; }
    // every local speed peak above thr (the gap between moments is applied after a peak qualifies as a hit, see push2)
    function peaks(fn, thr) { var r = []; for (var j = 2; j < n - 1; j++) { var v = fn(j); if (v > thr && v >= fn(j - 1) && v >= fn(j + 1)) r.push(j); } return r; }
    function push2(m) { if (out.some(function (x) { return x.kind === m.kind && x.bone === m.bone && Math.abs(x.t - m.t) < 0.3; })) return; out.push(m); }
    var gap = Math.round(0.3 * fps);
    // punch hit: a wrist speed peak > 4 m/s with the arm nearly straight (at the peak or just after)
    [["l", 11, 13, 15], ["r", 12, 14, 16]].forEach(function (s) {
      peaks(function (j) { return spd(s[3], j); }, 4).forEach(function (j) {
        var best = 0, hit = j; for (var q = j; q <= Math.min(n - 1, j + 3); q++) { var aa = ang(wp(s[1], q), wp(s[2], q), wp(s[3], q)); if (aa > best) { best = aa; hit = q; } }
        // the fist goes away from the shoulder (a reach), not back to the body or a straight arm swinging down
        var reach = dist(wp(s[1], hit), wp(s[3], hit)) - dist(wp(s[1], Math.max(0, j - 3)), wp(s[3], Math.max(0, j - 3)));
        if (best > 150 && reach > 0.15) push2({ t: r3(hit * dt), kind: "punch", bone: "hand_" + s[0] });
      });
    });
    // kick hit: an ankle speed peak > 4.5 m/s, knee nearly straight, foot off the floor (above the other ankle)
    [["l", 23, 25, 27, 28], ["r", 24, 26, 28, 27]].forEach(function (s) {
      peaks(function (j) { return spd(s[3], j); }, 4.5).forEach(function (j) {
        var best = 0, up = 0, hit = j; for (var q = j; q <= Math.min(n - 1, j + 3); q++) { var aa = ang(wp(s[1], q), wp(s[2], q), wp(s[3], q)); if (aa > best) { best = aa; hit = q; } up = Math.max(up, wp(s[4], q)[1] - wp(s[3], q)[1]); }
        if (best > 150 && up > 0.15) push2({ t: r3(hit * dt), kind: "kick", bone: "foot_" + s[0] });
      });
    });
    // jump: lift > 0.15 m, mark the landing
    var inAir = false, top = 0;
    for (i = 0; i < n; i++) {
      var y = root.y[i];
      if (!inAir && y > 0.08) { inAir = true; top = y; }
      else if (inAir) { top = Math.max(top, y); if (y <= Math.max(0.03, top * 0.2)) { if (top > 0.15) out.push({ t: r3(i * dt), kind: "jump", bone: "feet" }); inAir = false; } }
    }
    // spin: hip line turning faster than 360°/s for 0.2 s
    var run = 0, need = Math.max(2, Math.round(0.2 * fps));
    for (i = 1; i < n; i++) { var w = Math.abs(yaw[i] - yaw[i - 1]) / dt; if (w > 2 * Math.PI) { run++; if (run === need) out.push({ t: r3((i - need + 1) * dt), kind: "spin", bone: "body" }); } else run = 0; }
    // run: hips moving > 2.5 m/s for 0.5 s
    var rr = 0, needR = Math.round(0.5 * fps), vx = function (j) { return j < 1 ? 0 : Math.hypot(root.x[j] - root.x[j - 1], root.z[j] - root.z[j - 1]) / dt; };
    var vs = []; for (i = 0; i < n; i++) vs.push(vx(i)); vs = oneEuro(vs, fps, 1, 0, 1);
    for (i = 1; i < n; i++) { if (vs[i] > 2.5) { rr++; if (rr === needR) out.push({ t: r3((i - needR + 1) * dt), kind: "run", bone: "body" }); } else rr = 0; }
    // fall: shoulders come down to < 40 % of the standing shoulders-to-ankles height
    var ht = []; for (i = 0; i < n; i++) { var sh = (wp(11, i)[1] + wp(12, i)[1]) / 2, an = Math.max(wp(27, i)[1], wp(28, i)[1]); ht.push(an - sh); }
    var st = ht.slice().sort(function (a, b) { return a - b; })[Math.floor(n * 0.75)], down = false;
    for (i = 0; i < n; i++) { if (!down && ht[i] < 0.4 * st) { down = true; out.push({ t: r3(i * dt), kind: "fall", bone: "body" }); } else if (down && ht[i] > 0.7 * st) down = false; }
    out.sort(function (a, b) { return a.t - b.t; });
    return out;
  }
  function fromFrames(frames, fps, opt) {
    opt = opt || {}; fps = fps || frames.fps || 30;
    if (frames.q113 && window.MM113 && !opt.v107 && !opt.v108) opt = Object.assign({}, opt, { strong: false, q113: true }); // v113: fine moves: light zero-lag smoothing
    var M9 = window.MM109 && !opt.v107 && !opt.v108 ? window.MM109 : null;
    if (M9) M9.prep(frames, fps, { aspect: opt.aspect || frames.aspect }); // v109: a sideways person turned upright (every pose + look crop)
    var aspect = frames.v109rot ? frames.aspect : opt.aspect || frames.aspect || 16 / 9;
    var T = track(frames, fps);
    if (!T.length) throw new Error("No person found in the video · film the whole body, good light, up to 4 people");
    if (M9) T = M9.pick(T, fps, aspect); // v109: people cut by the picture's edge are dropped when a clearer person is there
    var tracks = T.map(function (tr) { var a = analyse(tr, fps, aspect, opt); if (M9) { a.legsVis = M9.legsVis(tr, tr.first, a.n); a.v109 = tr.v109; } try { Object.defineProperty(a, "_raw", { value: { f: tr.f, first: tr.first, last: tr.last, fps: fps }, enumerable: false, configurable: true }); } catch (e) {} return a; }); // v115: the person's own read frames (airborne height from the picture)
    var an = { v: 1, fps: fps, n: frames.length, dur: +(frames.length / fps).toFixed(2), aspect: aspect, tracks: tracks, name: frames.name || opt.name || "video" };
    if (M9) { an.rot = frames.rot || 0; an.rotAll = ((frames.rot || 0) + (frames.v109rot || 0)) % 360; an.autoRot = frames.v109rot || 0; an.dropped = T.dropped || 0; an.main = Math.max(0, T.indexOf(T.mainTrack)); an.rotSet = !!frames.rotSet; if (frames.rotRefused != null) an.rotRefused = frames.rotRefused; }
    if (opt.q113) { an.q113 = 1; an.model = frames.model; }
    // v107: smooth 30 fps poses + Savitzky-Golay; v108 (unless opt.v107): Strong smoothing, foot lock, actions per part
    return window.MM107 && opt.raw !== true ? window.MM107.onAnalysis(an, opt) : an;
  }

  /* ---------- characters from the analysis ---------- */
  var LOOKS = [
    { type: "man", topCol: "#1e88e5", botCol: "#263238", hair: "short", hairCol: "#1b1b1b", skin: "#e8b98f" },
    { type: "woman", topCol: "#e53935", botCol: "#37474f", hair: "long", hairCol: "#2b1a12", skin: "#d9a477" },
    { type: "man", topCol: "#43a047", botCol: "#3e2723", hair: "short", hairCol: "#3e2723", skin: "#c68642" },
    { type: "woman", topCol: "#8e24aa", botCol: "#212121", hair: "bun", hairCol: "#111", skin: "#f1c27d" }
  ];
  function uid() { return "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function apply(an, at, looks) {
    var h = H(), S = h.S; if (!an || !an.tracks || !an.tracks.length) return [];
    at = Math.max(0, at == null ? +S.time || 0 : at);
    try { h.editStart(); } catch (e) {}
    // a scene under the people: a blank park scene of the video's length (or longer clip already there)
    var cl = h.clips();
    if (!cl.length) {
      var c0 = { id: S.seq++, name: "Video → Animation", kind: "blank", url: "", el: null, bg: "sky", a: 0, b: Math.min(600, Math.max(3, Math.ceil(at + an.dur))), dur: 600, w: 1920, h: 1080, thumb: null };
      for (var tk in h.TDEF) c0[tk] = h.TDEF[tk]; c0.env = "park";
      try { h.makeThumb(c0); } catch (e) {} cl.push(c0);
    } else {
      var lastC = cl[cl.length - 1], end = 0; try { end = h.contentEnd ? h.contentEnd() : S.duration; } catch (e) { end = S.duration; }
      if (lastC.kind === "blank" && at + an.dur > (+S.duration || 0)) lastC.b = +(lastC.b + (at + an.dur - S.duration) + 0.1).toFixed(2);
    }
    if (!S.v3) S.v3 = { on: true, env: "park", cam: { angle: "front", zoom: 1, height: 0 } };
    S.v3.on = true;
    var made = [], same = {};
    (window.chars || []).forEach(function (c) { var m = /^Person (\d+)$/.exec(c.name || ""); if (m) same[+m[1]] = 1; });
    var num = 1;
    an.tracks.forEach(function (tr, i) {
      while (same[num]) num++; same[num] = 1;
      var lk = LOOKS[i % LOOKS.length], o = { type: lk.type, skin: lk.skin, hair: lk.hair, hairCol: lk.hairCol, top: "tshirt", bottom: "pants", shoes: "sneakers", topCol: lk.topCol, botCol: lk.botCol, shapePreset: "normal", shape: {}, outfit: "", beard: false, mustache: false, glasses: false, bindi: false, cap: false, watch: false, bag: false };
      var a = +(at + tr.t0).toFixed(2), b = +(at + tr.t1).toFixed(2);
      var c = { type: "person", name: "Person " + num, uid: uid(), o: o, act: "Idle", dir: "lr", shot: "wide", face: "front", facePk: false, head: { turn: 0, tilt: 0 }, acts: [{ act: "Idle", dir: "lr", from: 0, to: +(b - a).toFixed(2) }], a: a, b: b, x: tr.x0, y: tr.y0, sz: 100, op: 1, flip: false, v2a: 1 };
      c.mocap = JSON.parse(JSON.stringify(tr.mocap)); c.root = JSON.parse(JSON.stringify(tr.root)); c.acts2 = JSON.parse(JSON.stringify(tr.acts2));
      if (tr.fcap) { c.fcap = JSON.parse(JSON.stringify(tr.fcap)); if (window.MMFACE) { var em = window.MMFACE.emosOf(c.fcap); if (em.length) c.emos = em; } } // v106: face expressions
      if (looks && looks[i] && looks[i].o) { c.o = JSON.parse(JSON.stringify(looks[i].o)); if (looks[i].name) c.name = looks[i].name; }
      else if (looks && looks[i] && looks[i].type && window.MM108) { c.o = window.MM108.toO(looks[i], o); c.v2look = looks[i]; if (looks[i].age === "teen") c.sz = 92; } // v108: detected look
      window.chars.push(c); made.push(c);
    });
    try { h.recompute(); h.durSync && h.durSync(); h.drawTimeline(); } catch (e) {}
    try { if (window.HSpeople) { window.HSpeople.list(); window.HSpeople.refresh(); } } catch (e) {}
    try { if (window.HSlayers) window.HSlayers.draw(); } catch (e) {}
    try { if (window.HS3D) window.HS3D.sync(); } catch (e) {}
    try { h.drawNow(); } catch (e) {}
    try { document.dispatchEvent(new Event("change")); } catch (e) {}
    try { window.HSundo && window.HSundo.later && window.HSundo.later(); } catch (e) {}
    if (window.MM108) window.MM108.onMade(made, an, looks); // v108: library action per part + legs blend
    if (window.MM107) window.MM107.onMade(made, an); // v107: moves in editable parts
    marks();
    return made;
  }

  /* ---------- ✨ VFX at the action moments ---------- */
  var FXOF = { punch: [["impact", "POW!"]], kick: [["impact", "BAM!"]], jump: [["shock"], ["smoke"]], run: [["trail"]], spin: [["trail"]], fall: [["smoke"], ["dizzy"]] };
  function addVfx(list) {
    var P = window.MMHERO, h = H(); if (!P || !h) return 0;
    list = (list || (window.chars || []).filter(function (c) { return c.acts2 && c.acts2.length; }));
    var n = 0, started = false;
    list.forEach(function (c) {
      if (!c.uid) c.uid = uid();
      (c.acts2 || []).forEach(function (m) {
        (FXOF[m.kind] || []).forEach(function (fx) {
          var pre = P.PRE.filter(function (x) { return x[0] === fx[0]; })[0]; if (!pre) return;
          // the same effect at the same moment is not added twice
          var t = +(+c.a + m.t - (m.kind === "punch" || m.kind === "kick" ? 0.05 : 0)).toFixed(2);
          if ((window.objs || []).some(function (o) { return o.v2a === c.uid && o.type === "pro_hx_" + fx[0] && Math.abs(o.a - t) < 0.05; })) return;
          if (!started) { try { h.editStart(); } catch (e) {} started = true; }
          var ob = { type: "pro_hx_" + fx[0], a: t, b: +(t + Math.min(pre[4], m.kind === "run" || m.kind === "spin" ? 1.2 : pre[4])).toFixed(2), x: Math.round((+c.x || 0.5) * 100), y: Math.round((c.y != null ? +c.y : 0.95) * 100), s: 100, layer: pre[5], v2a: c.uid,
            pa: { col: pre[2], size: m.kind === "punch" || m.kind === "kick" ? 0.8 : 1, spd: 1, int: 1, amt: 50, dir: "auto", fol: c.uid } };
          if (fx[1]) ob.pa.txt = fx[1];
          if (m.bone && /^(hand|foot)_[lr]$/.test(m.bone)) ob.pa.bone = m.bone; // hero.js puts it on that hand / foot
          if (window.HSobjects && window.HSobjects.insert) window.HSobjects.insert(ob, window.objs.length); else window.objs.push(ob);
          n++;
        });
      });
    });
    if (n) {
      try { if (window.HSlayers) window.HSlayers.draw(); } catch (e) {}
      try { if (window.HS3D && window.HS3D.mod && window.HS3D.mod()) window.HS3D.mod().invalidate(); } catch (e) {}
      try { h.drawNow(); } catch (e) {}
      try { document.dispatchEvent(new Event("change")); } catch (e) {}
      try { window.HSundo && window.HSundo.later && window.HSundo.later(); } catch (e) {}
    }
    return n;
  }

  /* ---------- ✦ action markers on the character bars (tap = playhead there) ---------- */
  var KN = { eat: "Eating", punch: "Punch", kick: "Kick", jump: "Jump landing", spin: "Spin", run: "Run", fall: "Fall" };
  function css() {
    if ($("mm-v104s")) return;
    var s = document.createElement("style"); s.id = "mm-v104s";
    s.textContent = ".mmact{position:absolute;bottom:-1px;width:14px;height:14px;margin-left:-7px;padding:0;border:0;background:none;color:#ffd60a;font-size:12px;line-height:14px;z-index:2;text-shadow:0 0 2px #000,0 0 2px #000;cursor:pointer;touch-action:manipulation}.mmact::after{content:'';position:absolute;inset:-6px}" +
      ".x-v2a{position:fixed;inset:0;z-index:4700;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center}.x-v2a__box{background:#1c1d26;color:#fff;border-radius:16px;padding:14px;width:min(420px,92vw);max-height:min(90vh,90vmin);overflow:auto;-webkit-overflow-scrolling:touch;box-sizing:border-box;display:flex;flex-direction:column;gap:8px;font-size:13px}" +
      ".x-v2a__bar{height:8px;border-radius:4px;background:#3a3a3c;overflow:hidden}.x-v2a__bar i{display:block;height:100%;width:0;background:#0a84ff}.x-v2a__box h3{margin:0;font-size:16px}.x-v2a__box ul{margin:0;padding-left:18px}.x-v2a__row{display:flex;flex-wrap:wrap;gap:6px}";
    document.head.appendChild(s);
  }
  var mSig = "";
  function marks(force) {
    var box = $("tllayers"); if (!box) return;
    var sg = []; (window.chars || []).forEach(function (c) { if (c.acts2 && c.acts2.length) sg.push(c.uid + ":" + c.a + ":" + c.b + ":" + c.acts2.length); });
    sg.push(box.querySelectorAll(".x-lbar").length, box.querySelectorAll(".mmact").length);
    var k = sg.join("|"); if (!force && k === mSig) return;
    css();
    Array.prototype.forEach.call(box.querySelectorAll(".mmact"), function (x) { x.remove(); });
    Array.prototype.forEach.call(box.querySelectorAll(".x-lbar"), function (b) {
      var ref = b._it && b._it.ref; if (!ref || !ref.acts2 || !ref.acts2.length) return;
      var span = Math.max(0.1, (+ref.b || 0) - (+ref.a || 0));
      ref.acts2.forEach(function (m) {
        if (m.t < 0 || m.t > span) return;
        var d = document.createElement("button"); d.type = "button"; d.className = "mmact"; d.textContent = "✦"; d.tabIndex = -1;
        d.style.left = (m.t / span * 100).toFixed(2) + "%"; d.title = (KN[m.kind] || m.kind) + " at " + (+ref.a + m.t).toFixed(2) + " s";
        d.setAttribute("aria-label", (ref.name || "Person") + " · " + (KN[m.kind] || m.kind) + " at " + (+ref.a + m.t).toFixed(2) + " s");
        d.dataset.t = (+ref.a + m.t).toFixed(3); d.dataset.kind = m.kind;
        d.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
        d.addEventListener("click", function (e) { e.stopPropagation(); try { H().editStart(); H().seek(+this.dataset.t); H().drawNow(); } catch (er) {} say("✦ " + (KN[m.kind] || m.kind) + " · " + (+this.dataset.t).toFixed(2) + " s"); });
        b.appendChild(d);
      });
    });
    var all = box.querySelectorAll(".x-lbar .mmact").length; mSig = sg.slice(0, -1).concat(all).join("|");
  }
  setInterval(function () { try { marks(); } catch (e) {} }, 400);

  /* ---------- the sheet: pick a video → progress → result → ✨ Add VFX ---------- */
  var sheet = null, job = null;
  // v116: every job ends its busy mode once (done, error, Rotate, Cancel); Cancel (sig.hard) also closes the readers at once
  function close() { var j = job; if (j) { j.cancel = true; if (j.end) j.end(); } job = null; if (sheet) { sheet.remove(); sheet = null; } }
  function hardStop(sig) {
    sig.hard = 1; close();
    // the read loop sees sig.cancel within 0.1 s: the video is paused + emptied and the readers handed back; then they are closed
    var tries = 0, iv = setInterval(function () {
      if (lmBusy && ++tries < 50) return; clearInterval(iv);
      if (!lmBusy) release(); try { if (window.MMFACE && window.MMFACE.vfRelease) window.MMFACE.vfRelease(); } catch (e) {} try { if (window.MM109 && window.MM109.handRelease) window.MM109.handRelease(); } catch (e) {}
      window.__v116Stop = { at: Date.now(), lmBusy: lmBusy, reader: !!lmP };
    }, 100);
    say("Cancelled · video reading stopped / aapesam");
  }
  // v109: ↻ Rotate video — the same video read again turned 90° more (Auto → 90° → 180° → 270° → 0°); the people it
  // made before are taken away first (one edit step)
  function unmake(made) {
    if (!made || !made.length) return; var h = H(); try { h.editStart(); } catch (e) {}
    var ids = {}; made.forEach(function (c) { ids[c.uid] = 1; var k = (window.chars || []).indexOf(c); if (k >= 0) window.chars.splice(k, 1); });
    if (window.objs) for (var i = window.objs.length - 1; i >= 0; i--) if (window.objs[i] && ids[window.objs[i].v2a]) window.objs.splice(i, 1);
    if (window.MM114) window.MM114.dropSound(ids); // v114: the video's own sound track goes with the people it came with
    try { h.recompute(); h.drawTimeline(); } catch (e) {} try { if (window.HSpeople) { window.HSpeople.list(); window.HSpeople.refresh(); } } catch (e) {}
    try { if (window.HSlayers) window.HSlayers.draw(); } catch (e) {} try { if (window.HS3D) window.HS3D.sync(); } catch (e) {} try { h.drawNow(); } catch (e) {}
    try { window.HSundo && window.HSundo.later && window.HSundo.later(); } catch (e) {}
  }
  function rotLabel(r, auto) { return "↻ Rotate video" + (r == null ? " · Auto" : " · " + r + "°" + (auto ? " (auto)" : "")); }
  function open(file, o2) {
    o2 = o2 || {};
    close(); css();
    var app = document.body; // .x-scsheet is turned by itself while the app is drawn turned (body.x-rot)
    sheet = document.createElement("div"); sheet.className = "x-v2a x-scsheet"; sheet.id = "mmv2a"; sheet.setAttribute("role", "dialog"); sheet.setAttribute("aria-label", "Video to Animation");
    sheet.innerHTML = '<div class="x-v2a__box x-scsheet__box"><h3>🎞 Video → Animation</h3><p id="v2ast">Reading the video on your phone · nothing is uploaded · 0 %</p><div class="x-v2a__bar"><i id="v2abar"></i></div>' +
      '<div id="v2ares"></div><div class="x-v2a__row"><button class="x-btn x-btn--small" type="button" id="v2ax">Cancel</button>' +
      (window.MM109 ? '<button class="x-btn x-btn--small" type="button" id="v2arot" title="Read the video turned 90° more (for a video filmed sideways)">' + rotLabel(o2.rot) + "</button>" : "") +
      (window.MM114 ? window.MM114.soundBox() : "") + "</div></div>";
    app.appendChild(sheet);
    var sig = { cancel: false }; job = sig;
    // v116: Cancel while reading = stop now (readers closed); after Done / an error the same button just closes the sheet
    sheet.querySelector("#v2ax").addEventListener("click", function () { if (job === sig && !sig.cancel) hardStop(sig); else close(); });
    var PG = window.MM116 ? window.MM116.prog(sheet) : null, bz = false;
    if (window.MM116) { window.MM116.busy(true); bz = true; }
    sig.end = function () { if (bz) { bz = false; window.MM116.busy(false); } };
    window.__v116Job = { sig: sig, pg: PG, t0: performance.now() };
    var h = H(), at = h ? Math.max(0, Math.min(+h.S.time || 0, +h.S.duration || 0)) : 0;
    if (h && h.clips().length && at >= (+h.S.duration || 0) - 0.05) at = 0;
    if (o2.at != null) at = o2.at;
    var mine = null, effRot = o2.rot != null ? o2.rot : null, rb = $("v2arot");
    if (rb) rb.addEventListener("click", function () {
      var cur = effRot != null ? effRot : (window.__v2aStat && window.__v2aStat.rot) || 0, next = (cur + 90) % 360;
      sig.cancel = true; if (sig.end) sig.end(); unmake(mine); mine = null;
      open(file, { rot: next, at: at });
    });
    var pass = "";
    // v114: the video's own sound (music, dialogue, voice) is read while the moves are read; it goes on the timeline with the people
    var snd = window.MM114 ? window.MM114.decode(file) : Promise.resolve(null);
    if (window.MM114) window.MM114.wireBox(sheet, function () { return mine; }, snd);
    return detect(file, { rot: o2.rot, fps: window.__v2aFps || 0, maxSec: window.__v2aMax || 30, signal: sig, detector: window.__v2aDet, faceDetector: window.__v2aFaceDet, onRetry: function () { pass = " · 2nd try (CPU)"; }, onStage: function (k) { if (PG && !sig.cancel) PG.stage(k); }, onProgress: function (i, n, et) { if (!sheet || sig.cancel) return; if (PG) PG.frame(i, n); var pc = Math.round(i / n * 100); $("v2ast").textContent = "Reading the video on your phone · nothing is uploaded · frame " + i + " / " + n + " · " + pc + " %" + (et != null && pc < 100 ? " · ~" + Math.ceil(et) + " s left" : "") + pass; if (!PG) $("v2abar").style.width = pc + "%"; } })
      .then(function (fr) { if (sig.cancel) throw new Error("cancelled"); if (window.__v113Keep) window.__v113Raw = fr; if (PG) PG.stage("smooth"); return fromFrames(fr, fr.fps, { aspect: fr.aspect, name: fr.name }); })
      .then(function (an) { // v108: who / age / dress per person (free on-device models, offline → colours only)
        if (sig.cancel || !sheet || !window.MM108 || window.__v108NoLook) return [an, null];
        if (PG) PG.stage("look");
        return window.MM108.looks(an, function (t) { if (sheet && $("v2ast")) $("v2ast").textContent = t; }).then(function (L) { return [an, L]; }, function () { return [an, null]; });
      })
      .then(function (x) { return snd.then(function (b) { if (x) x.snd = b; return x; }, function () { return x; }); })
      .then(function (x) { var an = x && x[0]; if (!an || sig.cancel || !sheet) return null; if (PG) PG.stage("place"); job = null; var made = apply(an, at, x[1]); mine = made;
        if (window.MM114) window.MM114.putSound(x.snd, an, at, made, file);
        if (window.MM115) window.MM115.putSource(file, an, at, made); // v115: the original video beside the animation (Side by side)
        if (an.rotAll != null) { effRot = an.rotAll; var b2 = $("v2arot"); if (b2) b2.textContent = an.rotRefused != null ? "↻ Rotate video · 0° (video is upright)" : rotLabel(an.rotAll, !an.rotSet); }
        if (sig.end) sig.end(); if (PG) PG.done(); if (window.__v116Job && window.__v116Job.sig === sig) window.__v116Job.secs = +((performance.now() - window.__v116Job.t0) / 1000).toFixed(2);
        result(made, an); return made; })
      .catch(function (er) { if (sig.end && (job === sig || !job || sig.cancel)) sig.end(); if (!sheet || /cancelled/.test(er && er.message)) return null; if (PG) PG.fail(); var m = (er && er.message) || "Couldn't read the video"; $("v2ast").textContent = "⚠ " + m + (/No person/.test(m) ? " / video lo person kanipinchaledu · full body, manchi light tho film cheyyandi" : " / video chadavaledu"); $("v2ast").className = "x-mmf__err"; $("v2abar").style.width = "0"; $("v2ax").textContent = "Close"; job = null;
        // v112: the readers did not load (no internet / a bad download) → Retry (the loader tries again: fresh network copy, then jsDelivr)
        if (/pose reader|reader files/.test(m) && !$("v2aretry")) { var row = $("v2ax").parentNode, rt = document.createElement("button"); rt.type = "button"; rt.className = "x-btn x-btn--small x-btn--go"; rt.id = "v2aretry"; rt.textContent = "↻ Retry / malli try"; rt.addEventListener("click", function () { if (window.MMMP) window.MMMP.reset(); release(); sig.cancel = true; unmake(mine); mine = null; open(file, { rot: o2.rot, at: at }); }); row.insertBefore(rt, row.firstChild); }
        return null; });
  }
  function result(made, an) {
    var acts = []; made.forEach(function (c) { (c.acts2 || []).forEach(function (m) { acts.push(c.name + " · " + (KN[m.kind] || m.kind) + " " + (+c.a + m.t).toFixed(1) + " s"); }); });
    $("v2ast").textContent = "Done · " + made.length + " " + (made.length === 1 ? "person" : "people") + " · " + an.dur + " s of moves (3D)" + (an.rotAll ? " · video turned " + an.rotAll + "°" : "") + (an.dropped ? " · " + an.dropped + " partly seen " + (an.dropped === 1 ? "person" : "people") + " left out" : "");
    if (window.MM108) window.MM108.css();
    $("v2abar").style.width = "100%";
    $("v2ares").innerHTML = (window.MM108 ? window.MM108.card(made) : "") + (acts.length ? "<p>✦ Actions found (marked on the timeline):</p><ul>" + acts.slice(0, 12).map(function (x) { return "<li>" + x.replace(/[<>&]/g, "") + "</li>"; }).join("") + (acts.length > 12 ? "<li>… " + (acts.length - 12) + " more</li>" : "") + "</ul>" : "<p>No fast actions (punch, kick, jump, spin, run, fall) found · you can still add effects in Pro.</p>") +
      '<p class="x-pill" style="margin-top:4px">' + "Character for each person / prathi person ki character" + '</p>' + made.map(function (c, i) {
        return '<label class="x-lab" style="display:flex;gap:6px;align-items:center">' + esc(c.name) + (c.fcap ? " 🙂" : "") + ' <select data-v2ach="' + i + '" aria-label="Character for ' + esc(c.name) + '">' + charOpts() + "</select></label>";
      }).join("") +
      '<p class="x-note">' + (made.some(function (c) { return c.fcap; }) ? "🙂 = face expressions copied (mouth, blinks, smile, brows). " : "No face seen clearly · moves only. ") + "The moves + expressions play on an animated character (2D / 3D). The real video is not changed (no real face swap). Fingers are not copied yet. Undo removes the whole import.</p>" +
      '<div class="x-v2a__row">' + (acts.length ? '<button class="x-btn x-btn--small x-btn--go" type="button" id="v2afx">✨ Add VFX at actions</button>' : "") + "</div>";
    $("v2ax").textContent = "Done";
    Array.prototype.forEach.call(document.querySelectorAll("#mmv2a [data-v2ach]"), function (sl) {
      sl.addEventListener("change", function () { var c = made[+sl.dataset.v2ach]; if (c) pickChar(c, sl.value, sl); });
    });
    if (window.MM108) window.MM108.wireCard(made, $("v2ares"));
    var b = $("v2afx"); if (b) b.addEventListener("click", function () { var n = addVfx(made); this.disabled = true; this.textContent = "✨ " + n + " effect" + (n === 1 ? "" : "s") + " added"; say("✨ " + n + " effects added at the actions · change them in Pro"); });
  }

  /* ---------- v106: which character plays each person: auto look, a Cast character, or a new one from a photo ---------- */
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (ch) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]; }); }
  function charOpts() {
    var L = window.MMFACE ? window.MMFACE.castList() : [];
    return '<option value="auto">Auto (made from the video)</option>' + L.map(function (c, i) { return '<option value="cast:' + i + '">' + (c.look && c.look.face ? "📷 " : c.hero ? "🦸 " : "") + esc(c.name) + "</option>"; }).join("") + '<option value="photo">📷 From photo…</option>';
  }
  function setLook(c, o, name) {
    var h = H(); try { h.editStart(); } catch (e) {}
    if (!c.v2aLook) c.v2aLook = JSON.parse(JSON.stringify(c.o)); c.o = JSON.parse(JSON.stringify(o)); if (name) c.name = name;
    try { var m = window.HS3D && window.HS3D.mod && window.HS3D.mod(); if (m && m.invalidate) m.invalidate(); } catch (e) {}
    if (window.MMFACE) window.MMFACE.refresh(); else { try { h.drawNow(); } catch (e) {} }
  }
  function pickChar(c, v, sl) {
    if (v === "auto") { if (c.v2aLook) setLook(c, c.v2aLook); return; }
    if (/^cast:/.test(v)) { var e = window.MMFACE.castList()[+v.slice(5)]; if (e) { setLook(c, window.MMFACE.lookOf(e), e.name); say("✓ " + e.name + " plays these moves"); } return; }
    if (v === "photo") {
      var fi = document.createElement("input"); fi.type = "file"; fi.accept = "image/*"; fi.style.display = "none"; document.body.appendChild(fi);
      fi.addEventListener("change", function () {
        var f = fi.files && fi.files[0]; fi.remove(); if (!f) return;
        // the photo sheet opens over the result; the new look goes on this person, then the result comes back
        window.MMFACE.photoSheet(f, { onLook: function (o, name) { setLook(c, o, name); say("✓ " + name + " plays these moves"); if (sheet) sheet.style.display = ""; if (sl) sl.innerHTML = charOpts(); var L = window.MMFACE.castList(); for (var k = 0; k < L.length; k++) if (L[k].name === name) { sl.value = "cast:" + k; break; } } });
        if (sheet) sheet.style.display = "none";
        var iv = setInterval(function () { if (!window.MMFACE.isOpen()) { clearInterval(iv); if (sheet) sheet.style.display = ""; } }, 300);
      });
      fi.click(); if (sl) sl.value = "auto";
    }
  }
  // moves + face expressions of a video onto ONE existing character (📷 Animate this photo → Copy moves from a video)
  function movesOnto(c, file, onp) {
    return detect(file, { fps: window.__v2aFps || 0, maxSec: window.__v2aMax || 30, onProgress: onp || function () {} }).then(function (fr) {
      var an = fromFrames(fr, fr.fps, { aspect: fr.aspect, name: fr.name }), tr = an.tracks.slice().sort(function (a, b) { return (b.t1 - b.t0) - (a.t1 - a.t0); })[0];
      var h = H(); try { h.editStart(); } catch (e) {}
      c.mocap = JSON.parse(JSON.stringify(tr.mocap)); c.mocap.a = 0; c.root = JSON.parse(JSON.stringify(tr.root)); c.acts2 = JSON.parse(JSON.stringify(tr.acts2));
      if (tr.fcap) { c.fcap = JSON.parse(JSON.stringify(tr.fcap)); var em = window.MMFACE ? window.MMFACE.emosOf(c.fcap) : []; if (em.length) c.emos = em; }
      c.b = +((+c.a || 0) + (tr.t1 - tr.t0)).toFixed(2); c.acts = [];
      if (!h.S.v3) h.S.v3 = { on: true, env: "park", cam: { angle: "front", zoom: 1, height: 0 } }; h.S.v3.on = true;
      var an1 = { tracks: [tr] }; if (window.MM108) window.MM108.onMade([c], an1, null); // v108: library action per part (the look stays the user's)
      if (window.MM107) window.MM107.onMade([c], an1);
      if (window.MMFACE) window.MMFACE.refresh(); marks(true);
      return c;
    });
  }

  /* ---------- v106: the video moves on the 2D figure (2D mode, or while the phone has no 3D surface) ----------
     The 3D body aims its bones at the recorded points (mm3d mocapLayer); the 2D figure takes the same points as angles:
     upper arm / forearm / thigh / shin directions on the screen (front view), body lean, root motion (sideways + jumps). */
  function mcAt(m, f, k) { var i = Math.floor(f), u = f - i, j = Math.min(m.n - 1, i + 1), a = (i * 17 + k) * 3, b = (j * 17 + k) * 3; return [m.d[a] + (m.d[b] - m.d[a]) * u, m.d[a + 1] + (m.d[b + 1] - m.d[a + 1]) * u, m.d[a + 2] + (m.d[b + 2] - m.d[a + 2]) * u]; }
  function pose2d(c, t, cs) {
    var m = c.mocap; if (!m || !m.n || !m.d || !cs || !cs.pp) return null;
    var f = (t - (+c.a || 0) - (+m.a || 0)) * m.fps; if (f < 0 || f > m.n - 1 + 0.5) return null; f = Math.min(m.n - 1, f);
    var w = m.w == null ? 1 : +m.w, P = function (k) { return mcAt(m, f, k); };
    var dirA = function (a, b) { return Math.atan2(-(b[0] - a[0]), (b[1] - a[1])); }; // 0 = straight down, + = toward screen left
    var pp = Object.assign({}, cs.pp), pz = Object.assign({}, cs.pz);
    var sL = P(3), sR = P(4), scrL = sL[0] < sR[0]; // which shoulder is on the screen's left
    var arm = function (s, e, wr) { var a = dirA(s, e), b = dirA(e, wr), d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return [a, d]; };
    var A1 = scrL ? arm(P(3), P(5), P(7)) : arm(P(4), P(6), P(8)), A2 = scrL ? arm(P(4), P(6), P(8)) : arm(P(3), P(5), P(7));
    var leg = function (h, k, an) { var a = dirA(h, k), b = dirA(k, an); return [a, Math.abs(b - a)]; };
    var hL = P(9), hR = P(10), lsL = hL[0] < hR[0];
    var G1 = lsL ? leg(P(9), P(11), P(13)) : leg(P(10), P(12), P(14)), G2 = lsL ? leg(P(10), P(12), P(14)) : leg(P(9), P(11), P(13));
    var mix = function (k, v, w2) { var ww = w2 == null ? w : w2; pp[k] = (pp[k] || 0) * (1 - ww) + v * ww; };
    var wl = w * (window.MM108 ? window.MM108.legsAt(m, f / m.fps) : 1); // v108: walk / run / jump legs partly the clean library cycle
    mix("aL", A1[0]); mix("eL", A1[1]); mix("aR", A2[0]); mix("eR", -A2[1]); // the right arm's elbow is mirrored in drawPerson
    mix("lL", G1[0], wl); mix("kL", G1[1], wl); mix("lR", G2[0], wl); mix("kR", G2[1], wl);
    var sm = [(sL[0] + sR[0]) / 2, (sL[1] + sR[1]) / 2], hm = [(hL[0] + hR[0]) / 2, (hL[1] + hR[1]) / 2];
    mix("lean", Math.max(-0.8, Math.min(0.8, Math.atan2(sm[0] - hm[0], hm[1] - sm[1]) * 0.6)));
    pp.gait = false; pp.sag = false; pp.travel = false; if (pp.face === "left" || pp.face === "right") pp.face = "front";
    var R = c.root; if (R && R.n) { var i = Math.max(0, Math.min(R.n - 1, Math.round(f))); pz.cx += (+R.x[i] || 0) * pz.U / PERSON_H * w;
      if (c.acts && c.acts.some(function (s) { return s.v2a === "jump"; })) pp.by = (pp.by || 0) * (1 - w); // v108: the video's own jump height only (no library jump on top)
      if (+R.y[i] > 0) pp.by = (pp.by || 0) - (+R.y[i] / PERSON_H) * w; }
    return Object.assign({}, cs, { pz: pz, pp: pp });
  }

  /* ---------- buttons: + Add, 🤖 Director, the character box ---------- */
  function picker(label, id, cls) { return '<label class="x-btn ' + (cls || "x-btn--small") + ' x-file" id="' + id + '">' + label + '<input type="file" accept="video/*" hidden /></label>'; }
  // v112: a new version is waiting ("New version · Reload") → save + reload into it before a video is read (no old + new mix)
  function wire(el) { if (!el || el._v2a) return; el._v2a = 1; var inp = el.querySelector("input");
    el.addEventListener("click", function (e) { if (e.target === inp) return; if (window.MMMP && window.MMMP.updateWaiting()) { e.preventDefault(); e.stopPropagation(); window.MMMP.updateNow(); } }); inp.addEventListener("change", function (e) { var f = e.target.files && e.target.files[0]; e.target.value = ""; if (f) open(f); }); }
  function mount() {
    var B = "🎞 Video → Animation";
    var add = $("blank"); if (add && !$("v2aadd")) { add.insertAdjacentHTML("afterend", picker(B, "v2aadd", add.className.indexOf("x-btn--small") >= 0 ? "x-btn--small" : "")); wire($("v2aadd")); }
    var dt = $("dirtakes"); if (dt && !$("v2adir")) { dt.insertAdjacentHTML("afterend", picker(B, "v2adir", "")); wire($("v2adir")); }
    var mc = $("mcapbox"); if (mc && !$("v2ace")) { var ch = mc.querySelector(".x-chips"); if (ch) { ch.insertAdjacentHTML("beforeend", picker(B + " (all people)", "v2ace", "x-btn--small")); wire($("v2ace")); } }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();
  setInterval(mount, 1000);

  window.MMV2A = { css: css, movesOnto: movesOnto, pickChar: pickChar, pose2d: pose2d, detect: detect, fromFrames: fromFrames, apply: apply, addVfx: addVfx, open: open, close: close, marks: marks, landmarker: landmarker, release: release, oneEuro: oneEuro, KEYS: KEYS, isOpen: function () { return !!sheet; } };
})();
