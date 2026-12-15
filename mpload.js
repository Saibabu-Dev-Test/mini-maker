/* v112: ONE loader for the on-phone MediaPipe readers (pose.js, face.js, vid2anim.js, v108.js, v109.js hands).
   Owner's phone 2026-12-15: Video → Animation said "Couldn't load the pose reader: Cannot read properties of undefined
   (reading 'forVisionTasks')". Cause: GitHub Pages served some files of the v111 deploy as EMPTY 200 responses
   (right content type, Content-Length 0; lib/mediapipe/vision_bundle.mjs, the SIMD .wasm, face_landmarker.task, …) and
   the service worker kept that empty copy. An empty .mjs is a valid module with NO exports, so `V.FilesetResolver` was
   undefined. Now:
   1. the bundle is imported and checked (V.FilesetResolver || V.default.FilesetResolver);
   2. missing → that file is deleted from every cache and imported again straight from the network (?v=112&mmfresh=1;
      sw.js never answers an mmfresh request from its cache);
   3. still missing → the same pinned version from jsDelivr (@mediapipe/tasks-vision@0.10.21, same file);
   4. the wasm files and the .task models are checked (a good cached copy, or a HEAD with a real size); an empty one →
      the jsDelivr wasm folder / Google's model URL (same model files);
   5. all fail → a clear error (the Video → Animation sheet shows Retry). A failed load is not kept: Retry tries again.
   Also: a new version waiting ("New version · Reload" chip) → Video → Animation first saves the project and reloads into
   the new version, so old and new files never run together.
   window.MMMP for the readers + tests; test hooks: __mmMpCdn (bundle + wasm fallback base), __mmMpModels (model base). */
(function () {
  "use strict";
  var VER = "0.10.21", APPV = "113";
  var CDN = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@" + VER + "/";
  var GM = {
    "pose_landmarker_lite.task": "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
    "pose_landmarker_full.task": "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task", // v113: full-body moves (dance) are read with the full model
    "face_landmarker.task": "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
    "hand_landmarker.task": "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task"
  };
  var WASM = [["vision_wasm_internal.js", 20000], ["vision_wasm_internal.wasm", 1000000], ["vision_wasm_nosimd_internal.js", 20000], ["vision_wasm_nosimd_internal.wasm", 1000000]];
  var stat = { bundle: "", wasm: "", models: {}, tries: [] };

  function root() { var s = document.querySelector('script[src*="mpload.js"]'); return s ? s.src.replace(/mpload\.js.*$/, "") : new URL("./", location.href).href; }
  function local() { return root() + "lib/mediapipe/"; }
  function cdn() { return window.__mmMpCdn || CDN; }
  function note(t) { stat.tries.push(t); }

  // the bundle's exports, whichever way the module hands them over; null = not the MediaPipe bundle (empty / odd file)
  function norm(V) {
    var ok = function (x) { return x && x.FilesetResolver && typeof x.FilesetResolver.forVisionTasks === "function" ? x : null; };
    return V ? ok(V) || ok(V.default) : null;
  }
  function imp(url) { return import(url).then(function (V) { var N = norm(V); note((N ? "ok " : "no exports ") + url); return N; }, function (e) { note("failed " + url + " · " + ((e && e.message) || e)); return null; }); }

  // delete every cached copy of a lib/mediapipe file (all caches: old mm-vNN shells and the mm-mp cache)
  function purge(name) {
    if (!window.caches) return Promise.resolve(0);
    var n = 0;
    return caches.keys().then(function (ks) {
      return Promise.all(ks.map(function (k) { return caches.open(k).then(function (c) { return c.keys().then(function (rs) {
        return Promise.all(rs.filter(function (r) { return r.url.indexOf("lib/mediapipe/" + name) >= 0; }).map(function (r) { n++; return c.delete(r); }));
      }); }); }));
    }).then(function () { return n; }, function () { return n; });
  }
  function size(blobP) { return blobP.then(function (b) { return b.size; }, function () { return 0; }); }
  // is the file at url real? a good cached copy, else the server's size (HEAD, not cached). Offline / no size given = assume yes.
  function good(url, min) {
    var fromCache = window.caches ? caches.match(url).then(function (h) { return h ? size(h.blob()) : -1; }, function () { return -1; }) : Promise.resolve(-1);
    return fromCache.then(function (cs) {
      if (cs >= min) return true;
      if (cs >= 0) { purge(url.replace(/^.*lib\/mediapipe\//, "")); } // an empty / cut cached copy: gone
      return fetch(url, { method: "HEAD", cache: "no-store" }).then(function (r) {
        if (!r.ok) return false;
        var l = r.headers.get("content-length"); if (l == null || l === "") return true; // compressed / no size: trust it
        return +l >= min;
      }, function () { return cs < 0; }); // offline: fine unless the cached copy was the bad one
    });
  }

  function bundle() {
    var L = local();
    return imp(L + "vision_bundle.mjs").then(function (N) {
      if (N) { stat.bundle = "local"; return N; }
      return purge("vision_bundle.mjs").then(function () { return imp(L + "vision_bundle.mjs?v=" + APPV + "&mmfresh=1"); }).then(function (N2) {
        if (N2) { stat.bundle = "network"; return N2; }
        return imp(cdn() + "vision_bundle.mjs").then(function (N3) {
          if (N3) { stat.bundle = "cdn"; return N3; }
          throw new Error("the reader files did not download (vision_bundle) · check the internet and tap Retry");
        });
      });
    });
  }
  function wasmBase() {
    var L = local() + "wasm/";
    return Promise.all(WASM.map(function (w) { return good(L + w[0], w[1]); })).then(function (a) {
      if (a.every(Boolean)) { stat.wasm = "local"; return L.replace(/\/$/, ""); }
      note("wasm local bad: " + WASM.filter(function (w, i) { return !a[i]; }).map(function (w) { return w[0]; }).join(","));
      stat.wasm = "cdn"; return cdn() + "wasm";
    });
  }
  var mm = {};
  function model(name) {
    if (mm[name]) return mm[name];
    var L = local() + name;
    var p = good(L, 100000).then(function (ok) {
      if (ok) { stat.models[name] = "local"; return L; }
      stat.models[name] = "cdn"; note("model local bad: " + name);
      return (window.__mmMpModels ? window.__mmMpModels + name : GM[name]) || L;
    });
    mm[name] = p; p.then(null, function () { delete mm[name]; });
    return p;
  }

  var vp = null;
  // → { V: the MediaPipe exports, fs: the wasm fileset, B: local lib/mediapipe/ base, model(name) → Promise(url) }
  function vision() {
    if (vp) return vp;
    stat.tries = [];
    vp = Promise.all([bundle(), wasmBase()]).then(function (x) {
      var V = x[0];
      return V.FilesetResolver.forVisionTasks(x[1]).then(function (fs) { return { V: V, fs: fs, B: local(), model: model, wasm: x[1] }; });
    });
    vp.then(null, function () { vp = null; mm = {}; });
    return vp;
  }

  /* ---- a new version is waiting: never start the readers on a mix of old + new files ---- */
  function updateWaiting() { return !!(window.MMupd && window.MMupd.changed > 0) || !!document.getElementById("mmupd"); }
  var going = false;
  function updateNow(msg) {
    if (going) return true; going = true;
    try { window.HS && window.HS.toast(msg || "Updating Mini Maker first (your project is saved) · then pick the video again / kotha version load avutondi, malli video select cheyyandi"); } catch (e) {}
    var save = Promise.resolve().then(function () { return window.MMsaveNow ? window.MMsaveNow() : null; }).catch(function () {});
    var cap = new Promise(function (ok) { setTimeout(ok, 4000); });
    Promise.race([save, cap]).then(function () { setTimeout(function () { if (window.__mmNoReload) { window.__mmReloaded = (window.__mmReloaded || 0) + 1; going = false; return; } location.reload(); }, 600); });
    return true;
  }

  window.MMMP = { vision: vision, model: model, norm: norm, purge: purge, good: good, stat: stat, VER: VER, CDN: CDN, GM: GM,
    reset: function () { vp = null; mm = {}; }, updateWaiting: updateWaiting, updateNow: updateNow };
})();
