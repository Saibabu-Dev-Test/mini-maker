/* Mini Maker v83 · copy moves from a video onto a 3D character
   MMPose.detect(file, { fps, maxSec, onProgress, detector })  -> Promise<mocap>
     on the phone: MediaPipe Pose Landmarker (Apache-2.0, lib/mediapipe/, model pose_landmarker_lite) reads one body per frame
     (3D "world" landmarks in metres, hips at 0). `detector(video, ms)` can replace the model (tests).
   MMPose.fromFrames(frames, fps)  -> mocap     frames = [ [33 × {x,y,z}] | null, … ]
   MMPose.apply(char, mocap, atTime)            the character plays the moves from atTime (timeline seconds); 3d/mm3d.js mocapLayer()
                                                aims the arms, legs, spine, head and hips at the recorded directions as a pure
                                                function of time, so preview = export.
   mocap = { v:1, fps, n, d:[n × 17 × 3 numbers], a: start offset inside the character (s), w: strength 0..1, name } */
(function () {
  "use strict";
  // MediaPipe landmark numbers kept (nose, ears, shoulders, elbows, wrists, hips, knees, ankles, toes)
  var KEYS = [0, 7, 8, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28, 31, 32];
  function base() { var s = document.querySelector('script[src*="pose.js"]'); return s ? s.src.replace(/pose\.js.*$/, "") : "./"; }
  var lmP = null, quiet = false;
  // the MediaPipe runtime prints its own info / warning lines ("W1211 13:17:57.41 … gl_context.cc:1072] …") on the console:
  // keep those out of the app's console (real errors still show)
  function hush() {
    if (quiet) return; quiet = true;
    var re = /^[IW]\d{4} \d\d:\d\d:\d\d\.\d+ +\d+ [\w.\-]+:\d+\]/;
    ["warn", "info", "log"].forEach(function (k) { var f = console[k]; console[k] = function (m) { if (typeof m === "string" && re.test(m)) return; return f.apply(console, arguments); }; });
  }
  function landmarker() {
    if (lmP) return lmP;
    hush();
    var B = base() + "lib/mediapipe/";
    // v112: one shared loader (mpload.js)
    lmP = window.MMMP.vision().then(function (X) {
      var V = X.V, fs = X.fs;
      return X.model("pose_landmarker_lite.task").then(function (MU) {
        var mk = function (dg) { return V.PoseLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: MU, delegate: dg }, runningMode: "VIDEO", numPoses: 1, minPoseDetectionConfidence: 0.4, minPosePresenceConfidence: 0.4, minTrackingConfidence: 0.4 }); };
        return mk("GPU").catch(function () { return mk("CPU"); });
      });
    });
    lmP.catch(function () { lmP = null; });
    return lmP;
  }
  // v105: the GPU pose reader holds its own WebGL context + buffers; kept forever it took GPU memory the 3D preview
  // needs (Android then takes a context away). It is closed 15 s after the last video was read and made again when needed.
  var lmBusy = 0, lmRelT = 0;
  function lmUse() { lmBusy++; clearTimeout(lmRelT); }
  function lmDone() { lmBusy = Math.max(0, lmBusy - 1); clearTimeout(lmRelT); if (!lmBusy) lmRelT = setTimeout(function () { if (!lmBusy) release(); }, window.__mmLmIdle != null ? +window.__mmLmIdle : 15000); }
  function release() { var p = lmP; lmP = null; if (p) p.then(function (L) { try { L.close(); } catch (e) {} }, function () {}); return !!p; }
  function wait(el, ev, ms) { return new Promise(function (ok, no) { var t = setTimeout(function () { cl(); no(new Error("The video did not answer (" + ev + ")")); }, ms || 15000); function h() { cl(); ok(); } function e2() { cl(); no(new Error("This video can't be opened here · try an MP4")); } function cl() { clearTimeout(t); el.removeEventListener(ev, h); el.removeEventListener("error", e2); } el.addEventListener(ev, h); el.addEventListener("error", e2); }); }
  function r3(v) { return Math.round(v * 1000) / 1000; }

  function fromFrames(frames, fps) {
    fps = fps || 15;
    var n = frames.length, got = frames.map(function (f) { return !!(f && f.length >= 33); });
    if (!got.some(Boolean)) throw new Error("No person found in the video · film the whole body, one person, good light");
    // a frame with no body takes the nearest frame that has one
    var pick = function (i) { if (got[i]) return frames[i]; for (var d = 1; d < n; d++) { if (i - d >= 0 && got[i - d]) return frames[i - d]; if (i + d < n && got[i + d]) return frames[i + d]; } return null; };
    var raw = []; for (var i = 0; i < n; i++) { var f = pick(i); raw.push(KEYS.map(function (k) { var p = f[k]; return [+p.x || 0, +p.y || 0, +p.z || 0]; })); }
    // light smoothing (1-2-1) against jitter
    var d = [];
    for (var j = 0; j < n; j++) {
      var a = raw[Math.max(0, j - 1)], b = raw[j], c = raw[Math.min(n - 1, j + 1)];
      for (var k = 0; k < KEYS.length; k++) for (var q = 0; q < 3; q++) d.push(r3((a[k][q] + 2 * b[k][q] + c[k][q]) / 4));
    }
    return { v: 1, fps: fps, n: n, d: d, w: 1, found: got.filter(Boolean).length };
  }

  function detect(file, opt) {
    opt = opt || {};
    var fps = opt.fps || 15, maxSec = opt.maxSec || 30, onp = opt.onProgress || function () {};
    var v = document.createElement("video"); v.muted = true; v.playsInline = true; v.preload = "auto"; v.crossOrigin = "anonymous";
    var url = typeof file === "string" ? file : URL.createObjectURL(file); v.src = url;
    var own = !opt.detector; if (own) lmUse();
    var det = opt.detector ? Promise.resolve({ fn: opt.detector }) : landmarker().then(function (L) { return { fn: function (el, ms) { var r = L.detectForVideo(el, ms); return r && r.worldLandmarks && r.worldLandmarks[0] ? r.worldLandmarks[0] : null; }, L: L }; }, function (e) { throw new Error("Couldn't load the pose reader: " + ((e && e.message) || e)); });
    return Promise.all([det, wait(v, "loadedmetadata")]).then(function (x) {
      var D = x[0], dur = Math.min(maxSec, isFinite(v.duration) && v.duration > 0 ? v.duration : maxSec), n = Math.max(1, Math.floor(dur * fps)), frames = [], i = 0, last = -1;
      onp(0, n);
      function next() {
        if (i >= n) return Promise.resolve();
        var t = Math.min(dur - 0.001, i / fps);
        v.currentTime = t;
        return wait(v, "seeked").then(function () {
          var ms = Math.max(last + 1, Math.round(t * 1000)); last = ms; // VIDEO mode needs rising timestamps
          var lm = null; try { lm = D.fn(v, ms); } catch (e) { lm = null; }
          frames.push(lm); i++; onp(i, n);
          return next();
        });
      }
      return next().then(function () { var m = fromFrames(frames, fps); m.dur = +(n / fps).toFixed(2); m.name = (file && file.name) || "video"; return m; });
    }).finally(function () { if (own) lmDone(); if (typeof file !== "string") URL.revokeObjectURL(url); v.removeAttribute("src"); try { v.load(); } catch (e) {} });
  }

  function apply(c, m, at) {
    if (!c || !m) return null;
    var a = Math.max(0, (at == null ? +c.a : at) - (+c.a || 0)), D = m.n / m.fps;
    c.mocap = { v: 1, fps: m.fps, n: m.n, d: m.d.slice(), a: +a.toFixed(2), w: m.w == null ? 1 : m.w, name: m.name || "video" };
    if ((+c.b || 0) < (+c.a || 0) + a + D) c.b = +((+c.a || 0) + a + D).toFixed(2);
    try { if (window.HS) { window.HS.durSync && window.HS.durSync(); window.HS.drawNow && window.HS.drawNow(); } if (window.HS3D) window.HS3D.sync(); } catch (e) {}
    return c.mocap;
  }

  /* ---------- the character box: 🎞 Copy moves from a video ---------- */
  function cur() { var L = window.HSlayers && window.HSlayers.sel(); return L && L.kind === "char" ? L.ref : null; }
  function say(t) { try { window.HS.toast(t); } catch (e) {} }
  function mount() {
    var box = document.getElementById("cebox"); if (!box || document.getElementById("mcapbox")) return;
    var d = document.createElement("div"); d.id = "mcapbox";
    d.innerHTML = '<p class="x-pill">Moves from a video</p><div class="x-chips"><label class="x-btn x-btn--small x-file">🎞 Copy moves from a video<input type="file" accept="video/*" id="mcapfile" hidden /></label>' +
      '<button class="x-btn x-btn--small" type="button" id="mcapoff">Remove video moves</button></div>' +
      '<label class="x-slider"><span>Video moves strength</span><input type="range" id="mcapw" min="0" max="1" step="0.05" value="1" /><output></output></label>' +
      '<p class="x-note" id="mcapst">3D: film one person, whole body. The moves start at the playhead and play on this character (on the phone, nothing is uploaded).</p>';
    box.appendChild(d);
    var st = d.querySelector("#mcapst"), w = d.querySelector("#mcapw");
    function upd() { var c = cur(), m = c && c.mocap; d.querySelector("#mcapoff").disabled = !m; w.disabled = !m; if (m) { w.value = m.w; w.nextElementSibling.textContent = Math.round(m.w * 100) + "%"; } }
    setInterval(function () { if (!box.hidden) upd(); }, 500);
    d.querySelector("#mcapfile").addEventListener("change", function (e) {
      var f = e.target.files && e.target.files[0], c = cur(); e.target.value = ""; if (!f || !c) return;
      var h = window.HS, at = h ? Math.max(+c.a || 0, Math.min(h.S.time, +c.b || 0)) : +c.a;
      st.textContent = "🎞 Reading the moves…";
      detect(f, { onProgress: function (i, n) { st.textContent = "🎞 Reading the moves… frame " + i + " of " + n; } }).then(function (m) {
        try { h.editStart(); } catch (er) {}
        apply(c, m, at); upd();
        st.textContent = "🎞 " + m.found + " of " + m.n + " frames read · " + m.dur + " s of moves from " + (at - (+c.a || 0)).toFixed(1) + " s on this character";
        say("Moves copied onto " + (c.name || "the character")); try { window.HSundo && window.HSundo.later && window.HSundo.later(); } catch (er) {}
        if (h && h.S.v3 && !h.S.v3.on) say("Turn on 3D to see the copied moves");
      }, function (er) { st.textContent = (er && er.message) || "Couldn't read the moves"; say(st.textContent); });
    });
    d.querySelector("#mcapoff").addEventListener("click", function () { var c = cur(); if (!c || !c.mocap) return; delete c.mocap; upd(); try { window.HS3D && window.HS3D.sync(); window.HS.drawNow(); } catch (er) {} st.textContent = "Video moves removed"; });
    w.addEventListener("input", function () { var c = cur(); if (!c || !c.mocap) return; c.mocap.w = +w.value; w.nextElementSibling.textContent = Math.round(c.mocap.w * 100) + "%"; try { window.HS3D && window.HS3D.sync(); window.HS.drawNow(); } catch (er) {} });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();

  window.MMPose = { detect: detect, fromFrames: fromFrames, apply: apply, KEYS: KEYS, landmarker: landmarker, release: release, hush: hush };
})();
