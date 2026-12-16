/* Mini Maker v106 · faces: 📷 Photo → Character, face expressions from a video, the photo face in 2D / 3D / export
   Owner (Telugu, 2026-12-13): "photo upload cheste person di, aa person full body face ni scan chesi automatically animation lo
   cheyyali, face expressions, activity all actions etc undali" + "face tho vachina animated characters ni video lo use cheyyali".
   Honest limits: this makes an ANIMATED CHARACTER that wears the person's face (a cut-out of the photo on the cartoon / 3D head,
   with the mouth, eyes and brows moved by expressions). It does not edit the real video footage (no photoreal face swap).
   Everything runs on the phone (MediaPipe Tasks Vision, Apache-2.0, vendored in lib/mediapipe/; face model
   face_landmarker.task float16 v1). The face readers use the CPU delegate and are closed after use (photo) or 15 s after the last video (like pose.js), so they hold no GPU reader next to the 3D preview.

   MMFACE.fromPhoto(file|blob|url, { detector }) -> Promise<{ look, face, info }>
       look = a character look (c.o) with the photo face (look.face), skin / hair / shirt / pants colours and body shape from the photo
   MMFACE.face = { v:1, id, img: dataURL (192×240, transparent outside the face oval), skin }  (fixed layout, see L below)
   MMFACE.paint(face, st, canvas) -> canvas  st = { jaw, blL, blR, sm, bu }  0..1  (jaw drops the chin, lids close, …)
   MMFACE.state(o, pp, t, seed) -> st for a character at time t (face capture keys, lip-sync, expression, blink)
   MMFACE.draw2d(ctx, o, pp, ex, hy, R, es, mode) -> true when the photo face was drawn (2D figure; index.html drawPerson)
   MMFACE.fcapAt(c, t) -> { jaw, bl, br, sm, bu, pk } from c.fcap (expressions read from a video), or null
   MMFACE.videoFaces() -> a face reader for vid2anim.js: detect(video, ms, people) → blendshapes per person (head cut out + read)
   MMFACE.ask(file, addClip) -> the "what should I do with this file?" popup of + Add Video (video → clip / animation,
       photo → clip / character)
   MMFACE.photoSheet(file) -> 📷 Photo → Character sheet (name, type, Save to Cast + add to the scene, preset actions,
       copy the moves of a video). */
(function () {
  "use strict";
  var L = { W: 192, H: 240, ex: [0.33, 0.67], ey: 0.42, my: 0.73 }; // crop layout: eyes and mouth always land here
  var OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
  function $(id) { return document.getElementById(id); }
  function H() { return window.HS; }
  function say(t) { try { H().toast(t); } catch (e) {} }
  function tr(en, te) { return en + (te ? " / " + te : ""); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function base() { var s = document.querySelector('script[src*="face.js"]'); return s ? s.src.replace(/face\.js.*$/, "") : "./"; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* ---------- MediaPipe (lazy, CPU) ---------- */
  var visP = null, quiet = false;
  // the TensorFlow Lite runtime prints "INFO: Created TensorFlow Lite XNNPACK delegate for CPU." as a console error: keep it out
  function hush() { if (quiet) return; quiet = true; var f = console.error; console.error = function (m) { if (typeof m === "string" && /^INFO: /.test(m)) return; return f.apply(console, arguments); }; }
  function vision() {
    hush();
    if (visP) return visP;
    var B = base() + "lib/mediapipe/";
    try { if (window.MMPose && window.MMPose.hush) window.MMPose.hush(); } catch (e) {}
    visP = window.MMMP.vision(); // v112: one shared loader (mpload.js) → { V, fs, B, model(name) }
    visP.catch(function () { visP = null; });
    return visP;
  }
  function mkFace(mode, n) {
    return vision().then(function (X) { return X.model("face_landmarker.task").then(function (MU) { return X.V.FaceLandmarker.createFromOptions(X.fs, { baseOptions: { modelAssetPath: MU, delegate: "CPU" }, runningMode: mode, numFaces: n, outputFaceBlendshapes: true, minFaceDetectionConfidence: 0.4, minFacePresenceConfidence: 0.4, minTrackingConfidence: 0.4 }); }); });
  }
  function mkPose() {
    return vision().then(function (X) { return X.model("pose_landmarker_lite.task").then(function (MU) { return X.V.PoseLandmarker.createFromOptions(X.fs, { baseOptions: { modelAssetPath: MU, delegate: "CPU" }, runningMode: "IMAGE", numPoses: 1, minPoseDetectionConfidence: 0.3, minPosePresenceConfidence: 0.3 }); }); });
  }
  // blendshapes → the few values the characters use
  function bsOf(cats) {
    var m = {}; (cats || []).forEach(function (c) { m[c.categoryName] = c.score; });
    var g = function (k) { return +m[k] || 0; };
    return { jaw: g("jawOpen"), blL: g("eyeBlinkLeft"), blR: g("eyeBlinkRight"), sm: (g("mouthSmileLeft") + g("mouthSmileRight")) / 2, bu: Math.max(g("browInnerUp"), (g("browOuterUpLeft") + g("browOuterUpRight")) / 2), pk: Math.max(g("mouthPucker"), g("mouthFunnel")), bd: (g("browDownLeft") + g("browDownRight")) / 2,
      // v109: where the eyes look (0.5 = straight; lx > 0.5 = to the person's own left, ly > 0.5 = up)
      lx: clamp(0.5 + 0.5 * ((g("eyeLookOutLeft") + g("eyeLookInRight")) / 2 - (g("eyeLookInLeft") + g("eyeLookOutRight")) / 2), 0, 1),
      ly: clamp(0.5 + 0.5 * ((g("eyeLookUpLeft") + g("eyeLookUpRight")) / 2 - (g("eyeLookDownLeft") + g("eyeLookDownRight")) / 2), 0, 1) };
  }
  // v109: head turn / nod / tilt from the 478 face points (in the face's own frame, so a sideways picture reads the same):
  // hy 0.5 = straight (> 0.5 turned to the person's left), hp = nose height between the brow and the chin (raw, centred per
  // clip later), hr = the eye line's angle in the picture (0.5 = level, 1 = a full turn)
  function headOf(P) {
    if (!P || P.length < 455) return null;
    var e1 = P[33], e2 = P[263], a = Math.atan2(e2.y - e1.y, e2.x - e1.x), c = Math.cos(-a), s = Math.sin(-a), o = P[168];
    var R = function (q) { var x = q.x - o.x, y = q.y - o.y; return [x * c - y * s, x * s + y * c]; };
    var n = R(P[1]), l = R(P[234]), r = R(P[454]), ch = R(P[152]);
    var w = r[0] - l[0]; if (!(Math.abs(w) > 1e-4) || !(ch[1] > 1e-4)) return null;
    return { hy: clamp(0.5 + ((n[0] - l[0]) / w - 0.5), 0, 1), hp: clamp(n[1] / ch[1], 0, 1), hr: ((0.5 + a / (2 * Math.PI)) % 1 + 1) % 1 };
  }
  var vfP = null, vfBusy = 0, vfT = 0;
  // v116: Cancel closes the video face reader at once (only when no read is using it)
  function vfRelease() { if (vfBusy) return false; clearTimeout(vfT); var p = vfP; vfP = null; if (p) p.then(function (F2) { try { F2.close(); } catch (e) {} }, function () {}); return !!p; }
  function videoFaces() {
    vfBusy++; clearTimeout(vfT);
    if (!vfP) { vfP = mkFace("IMAGE", 1); vfP.catch(function () { vfP = null; }); }
    var cr = document.createElement("canvas"); cr.width = cr.height = 256; var cx2 = cr.getContext("2d", { willReadFrequently: true });
    return vfP.then(function (F) {
      return {
        // people = the bodies found in this frame ({ img: 33 points 0..1 }); a face in a whole-body video is small, so each
        // person's head is cut out (from the nose, ears and shoulders) and read on its own → one blendshape set per person
        detect: function (el, ms, people) {
          var vw = el.videoWidth || el.width, vh = el.videoHeight || el.height, out = [];
          (people || []).forEach(function (p) {
            var I = p && p.img; if (!I || I.length < 13) { out.push(null); return; }
            var nx = I[0].x * vw, ny = I[0].y * vh, ew = Math.hypot((I[7].x - I[8].x) * vw, (I[7].y - I[8].y) * vh), sw = Math.hypot((I[11].x - I[12].x) * vw, (I[11].y - I[12].y) * vh);
            var sz = Math.max(40, ew * 3, sw * 1.2);
            cx2.fillStyle = "#808080"; cx2.fillRect(0, 0, 256, 256);
            try { cx2.drawImage(el, nx - sz / 2, ny - sz / 2, sz, sz, 0, 0, 256, 256); } catch (e) { out.push(null); return; }
            var r = null; try { r = F.detect(cx2.getImageData(0, 0, 256, 256)); } catch (e) { r = null; }
            var bs = r && r.faceLandmarks && r.faceLandmarks[0] ? bsOf(r.faceBlendshapes && r.faceBlendshapes[0] && r.faceBlendshapes[0].categories) : null;
            if (bs) { var hd = headOf(r.faceLandmarks[0]); if (hd) { bs.hy = hd.hy; bs.hp = hd.hp; bs.hr = hd.hr; } } // v109
            out.push(bs);
          });
          return out;
        },
        done: function () { vfBusy = Math.max(0, vfBusy - 1); clearTimeout(vfT); if (!vfBusy) vfT = setTimeout(function () { if (vfBusy) return; var p = vfP; vfP = null; if (p) p.then(function (F2) { try { F2.close(); } catch (e) {} }, function () {}); }, window.MM116 ? window.MM116.keepMs("CPU") : window.__mmLmIdle != null ? +window.__mmLmIdle : 15000); } // v116: CPU reader kept 90 s for the next video
      };
    }, function (e) { vfBusy = Math.max(0, vfBusy - 1); throw e; });
  }

  // the photo readers (face + body) stay open for a next photo and are closed 15 s after the last one (like pose.js)
  var phP = null, phT = 0;
  function photoReaders() { clearTimeout(phT); if (!phP) { phP = Promise.all([mkFace("IMAGE", 1), mkPose()]); phP.catch(function () { phP = null; }); } return phP; }
  function phDone() { clearTimeout(phT); phT = setTimeout(function () { var p = phP; phP = null; if (p) p.then(function (M) { M.forEach(function (x) { try { x.close(); } catch (e) {} }); }, function () {}); }, window.__mmLmIdle != null ? +window.__mmLmIdle : 15000); }

  /* ---------- images ---------- */
  var IMG = {};
  function img(face) {
    if (!face || !face.img) return null;
    var k = face.id || face.img.slice(-40), r = IMG[k];
    if (r) return r.ok ? r.el : null;
    r = IMG[k] = { el: new Image(), ok: false };
    r.el.onload = function () { r.ok = true; try { var m = window.HS3D && window.HS3D.mod && window.HS3D.mod(); if (m && m.invalidate) m.invalidate(); } catch (e) {} try { H().drawNow(); } catch (e) {} };
    r.el.src = face.img;
    return null;
  }
  function ready(face) { return !!img(face); }
  function loadImg(src) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { no(new Error(tr("This photo can't be opened here · try a JPG or PNG", "ee photo open avvatledu · JPG / PNG try cheyyandi"))); }; i.src = src; }); }
  function whenAll() { var ks = Object.keys(IMG); return Promise.all(ks.map(function (k) { var r = IMG[k]; return r.ok ? 1 : new Promise(function (ok) { r.el.addEventListener("load", ok); r.el.addEventListener("error", ok); setTimeout(ok, 3000); }); })); }

  /* ---------- the face with an expression (the same drawing in 2D, in the 3D texture and in the export) ---------- */
  function paint(face, st, cv) {
    var im = img(face); cv = cv || document.createElement("canvas");
    var W = L.W, Hh = L.H, pad = Math.round(Hh * 0.12);
    if (cv.width !== W || cv.height !== Hh + pad) { cv.width = W; cv.height = Hh + pad; }
    var x = cv.getContext("2d", { willReadFrequently: true }); x.clearRect(0, 0, cv.width, cv.height); // a CPU canvas: the 3D texture upload needs no GPU read-back
    if (!im) return cv;
    st = st || {};
    var jaw = clamp(+st.jaw || 0, 0, 1), sm = clamp(+st.sm || 0, 0, 1), bu = clamp(+st.bu || 0, 0, 1), my = L.my * Hh, d = jaw * Hh * 0.085;
    var mx0 = W * 0.5, mw = W * 0.15 * (1 + 0.25 * sm);
    // upper face (brows lifted a little) + lower face moved down by the jaw; the gap is the open mouth
    x.drawImage(im, 0, 0, W, Hh);
    if (bu > 0.02) { var bh = L.ey * Hh * 0.82, lift = bu * Hh * 0.035; x.drawImage(im, 0, 0, W, bh, 0, -lift, W, bh); }
    if (d > 0.5) {
      x.save(); x.beginPath(); x.rect(0, my, W, Hh + pad - my); x.clip(); x.clearRect(0, my, W, Hh + pad - my); x.restore();
      x.drawImage(im, 0, my - 2, W, 2, 0, my, W, d + 1); // the gap beside the mouth keeps the skin (the row above stretched)
      x.fillStyle = "#3a1212"; x.beginPath(); x.ellipse(mx0, my + d * 0.45, mw, Math.max(1, d * 0.62 + 1.5), 0, 0, Math.PI * 2); x.fill();
      if (jaw > 0.3) { x.fillStyle = "rgba(245,245,240,.92)"; x.fillRect(mx0 - mw * 0.62, my - 0.5, mw * 1.24, Math.min(d * 0.28, Hh * 0.022)); }
      x.drawImage(im, 0, my, W, Hh - my, 0, my + d, W, Hh - my);
    }
    // smile: the mouth corners go up a little (mouth area drawn wider and higher)
    if (sm > 0.05 && d <= 0.5) { var ax = W * 0.3, aw = W * 0.4, ay = my - Hh * 0.05, ah = Hh * 0.1, s2 = 1 + 0.12 * sm; x.drawImage(im, ax, ay, aw, ah, mx0 - aw * s2 / 2, ay - sm * Hh * 0.008, aw * s2, ah); }
    // blinks: the lids (skin colour) close over each eye, with a lash line
    var skin = face.skin || "#c68642";
    [[L.ex[0], st.blL], [L.ex[1], st.blR]].forEach(function (e) {
      var b = clamp(+e[1] || 0, 0, 1); if (b < 0.12) return;
      var cx = e[0] * W, cy = L.ey * Hh - (bu * Hh * 0.01), rx = W * 0.085, ry = Hh * 0.034;
      x.save(); x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); x.clip();
      x.fillStyle = skin; x.fillRect(cx - rx, cy - ry, rx * 2, ry * 2 * Math.min(1, b * 1.05)); x.restore();
      if (b > 0.55) { x.strokeStyle = "rgba(25,15,10,.8)"; x.lineWidth = Math.max(1, Hh * 0.008); x.beginPath(); x.ellipse(cx, cy - ry * (1 - b) * 0.6, rx * 0.9, ry * 0.35, 0, 0.1 * Math.PI, 0.9 * Math.PI); x.stroke(); }
    });
    return cv;
  }
  // the face's expression at time t: video face keys first, then lip-sync / expression, then a blink every few seconds
  var EMO = { Happy: [0, 0.75, 0.1], Laughing: [0.55, 1, 0.3], Surprised: [0.55, 0, 1], Scared: [0.25, 0, 0.8], Sad: [0, 0, 0.3], Crying: [0.2, 0, 0.3], Angry: [0.1, 0, 0], Shy: [0, 0.4, 0] };
  function state(o, pp, t, seed) {
    pp = pp || {}; var fc = pp.fc, st = { jaw: 0, blL: 0, blR: 0, sm: 0, bu: 0 }, mix = pp.emoMix || {}, k;
    if (!pp.emoMix && pp.emo) { mix = {}; mix[pp.emo] = 1; }
    for (k in mix) { var e = EMO[k]; if (!e) continue; st.jaw += e[0] * mix[k] * (k === "Laughing" ? 0.6 + 0.4 * Math.abs(Math.sin((t || 0) * 18)) : 1); st.sm += e[1] * mix[k]; st.bu += e[2] * mix[k]; }
    var lip = pp.lip && pp.lip.o != null ? clamp(pp.lip.o, 0, 1) : 0;
    st.jaw = Math.max(st.jaw, lip * 0.85);
    var sd = seed || 0, per = 2.8 + (sd % 1.6), ph = (((t || 0) + sd) % per) / per, bl = ph > 0.955 ? Math.sin((ph - 0.955) / 0.045 * Math.PI) : 0;
    if (mix.Surprised || mix.Scared) bl *= 0.2;
    st.blL = st.blR = bl;
    if (mix.Laughing) { st.blL = st.blR = Math.max(bl, 0.55 * mix.Laughing); }
    if (fc) { st.jaw = Math.max(st.jaw, fc.jaw); st.blL = fc.bl; st.blR = fc.br; st.sm = Math.max(st.sm, fc.sm); st.bu = Math.max(st.bu, fc.bu); }
    return st;
  }
  function key(st) { return [st.jaw, st.blL, st.blR, st.sm, st.bu].map(function (v) { return Math.round(clamp(v, 0, 1) * 20); }).join(","); }

  /* ---------- 2D: the photo face on the figure's head ---------- */
  var C2 = {};
  function draw2d(ctx, o, P, ex, hy, R, es, mode) {
    var f = o && o.face; if (!f || !img(f)) return false;
    var st = state(o, P, P.et == null ? 0 : P.et, P.seed || 0), k = (f.id || "") + "|" + key(st), c = C2[f.id || "x"];
    if (!c) c = C2[f.id || "x"] = { cv: document.createElement("canvas"), k: "" };
    if (c.k !== k) { paint(f, st, c.cv); c.k = k; }
    var w = R * 1.62 * (mode === 2 ? 0.62 : es || 1), h = w / (mode === 2 ? 0.62 : es || 1) * (L.H / L.W), top = hy - R * 0.86;
    var cx = mode === 2 ? ex + R * 0.32 : ex;
    ctx.save();
    try { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high"; } catch (e) {}
    ctx.drawImage(c.cv, 0, 0, c.cv.width, c.cv.height, cx - w / 2, top, w, h * c.cv.height / L.H);
    ctx.restore();
    return true;
  }

  /* ---------- face keys from a video (vid2anim.js) ---------- */
  function fcapAt(c, t) {
    var F = c && c.fcap; if (!F || !F.n) return null;
    var u = (t - (+c.a || 0) - (+F.a || 0)) * F.fps; if (u < -0.5 || u > F.n - 0.5) return null;
    u = clamp(u, 0, F.n - 1); var i = Math.floor(u), f = u - i, j = Math.min(F.n - 1, i + 1);
    var g = function (a) { return a ? ((+a[i] || 0) * (1 - f) + (+a[j] || 0) * f) / 100 : 0; };
    var o = { jaw: g(F.jaw), bl: g(F.bl), br: g(F.br), sm: g(F.sm), bu: g(F.bu), pk: g(F.pk) };
    // v109: eyes look (−1..1), head turn / nod (−1..1), tilt (radians), when the video gave them
    if (F.lx) { o.lx = (g(F.lx) - 0.5) * 2; o.ly = (g(F.ly) - 0.5) * 2; }
    if (F.hy) { o.hy = (g(F.hy) - 0.5) * 2; o.hp = F.hp ? (g(F.hp) - 0.5) * 2 : 0; o.hr = F.hr ? (g(F.hr) - 0.5) * 2 * Math.PI : 0; }
    return o;
  }
  // expressions (the app's own Happy / Laughing / Surprised … ranges in c.emos) read from the face keys
  function emosOf(F) {
    var out = [], cur = null, dt = 1 / F.fps;
    for (var i = 0; i < F.n; i++) {
      var jaw = F.jaw[i] / 100, sm = F.sm[i] / 100, bu = F.bu[i] / 100, bd = F.bd ? F.bd[i] / 100 : 0;
      var e = sm > 0.45 && jaw > 0.35 ? "Laughing" : sm > 0.4 ? "Happy" : bu > 0.45 && jaw > 0.3 ? "Surprised" : bd > 0.6 ? "Angry" : "";
      if (cur && cur.emo === e) { cur.to = +((i + 1) * dt).toFixed(2); continue; }
      if (cur && cur.emo && cur.to - cur.from >= 0.3) out.push(cur);
      cur = { emo: e, from: +(i * dt).toFixed(2), to: +((i + 1) * dt).toFixed(2) };
    }
    if (cur && cur.emo && cur.to - cur.from >= 0.3) out.push(cur);
    return out;
  }

  /* ---------- 📷 photo → character ---------- */
  function avg(cv, pts, r) {
    var x = cv.getContext("2d", { willReadFrequently: true }), s = [0, 0, 0], n = 0;
    pts.forEach(function (p) { var px = Math.round(p[0]), py = Math.round(p[1]); if (px < 0 || py < 0 || px >= cv.width || py >= cv.height) return; var a = Math.max(1, Math.round(r)); var d = x.getImageData(Math.max(0, px - a), Math.max(0, py - a), Math.min(cv.width - Math.max(0, px - a), 2 * a + 1), Math.min(cv.height - Math.max(0, py - a), 2 * a + 1)).data; for (var k = 0; k < d.length; k += 4) { s[0] += d[k]; s[1] += d[k + 1]; s[2] += d[k + 2]; n++; } });
    if (!n) return null; return "#" + s.map(function (v) { return ("0" + Math.round(v / n).toString(16)).slice(-2); }).join("");
  }
  function lum(h) { var v = parseInt(String(h).slice(1), 16); return ((v >> 16) & 255) * 0.3 + ((v >> 8) & 255) * 0.59 + (v & 255) * 0.11; }
  function uid() { return "f" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function fromPhoto(file, opt) {
    opt = opt || {};
    var url = typeof file === "string" ? file : URL.createObjectURL(file);
    return loadImg(url).then(function (im) {
      var sc = Math.min(1, 1280 / Math.max(im.naturalWidth, im.naturalHeight)), cv = document.createElement("canvas");
      cv.width = Math.max(1, Math.round(im.naturalWidth * sc)); cv.height = Math.max(1, Math.round(im.naturalHeight * sc));
      cv.getContext("2d", { willReadFrequently: true }).drawImage(im, 0, 0, cv.width, cv.height);
      var gain = 1; if (window.MM110) try { window.MM110.resetLow(); gain = window.MM110.lowLight(cv, { once: true }); } catch (e) {} // v110: a dark photo is read brighter
      var det = opt.detector ? Promise.resolve(opt.detector(cv)) : photoReaders().then(function (M) {
        try {
          var cvd = cv.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, cv.width, cv.height); // ImageData: read on the CPU, no GPU read-back
          var pr = M[1].detect(cvd), po = pr && pr.landmarks && pr.landmarks[0], fr = M[0].detect(cvd), fa = fr && fr.faceLandmarks && fr.faceLandmarks[0];
          // a full-body photo has a small face: the face reader only sees faces that fill a good part of the picture, so read
          // again on a square around the head (from the body's nose / ears / shoulders), made bigger
          if (!fa) {
            var boxes = [];
            if (po) { var nx = po[0].x * cv.width, ny = po[0].y * cv.height, sw = Math.hypot((po[11].x - po[12].x) * cv.width, (po[11].y - po[12].y) * cv.height), ew = Math.hypot((po[7].x - po[8].x) * cv.width, (po[7].y - po[8].y) * cv.height); var sz = Math.max(48, ew * 3.2, sw * 1.3); boxes.push([nx - sz / 2, ny - sz / 2, sz]); boxes.push([nx - sz, ny - sz, sz * 2]); }
            var m0 = Math.min(cv.width, cv.height); boxes.push([(cv.width - m0) / 2, 0, m0]); boxes.push([(cv.width - m0 * 0.5) / 2, 0, m0 * 0.5]);
            for (var bi = 0; bi < boxes.length && !fa; bi++) {
              var bx = boxes[bi], sub = document.createElement("canvas"); sub.width = sub.height = 512; var sx2 = sub.getContext("2d", { willReadFrequently: true });
              sx2.drawImage(cv, bx[0], bx[1], bx[2], bx[2], 0, 0, 512, 512);
              var r2 = M[0].detect(sx2.getImageData(0, 0, 512, 512)), f2 = r2 && r2.faceLandmarks && r2.faceLandmarks[0];
              if (f2) fa = f2.map(function (p) { return { x: (bx[0] + p.x * bx[2]) / cv.width, y: (bx[1] + p.y * bx[2]) / cv.height, z: p.z }; });
            }
          }
          return { face: fa, pose: po };
        } finally { phDone(); }
      }, function (e) { throw new Error(tr("Couldn't load the face reader", "face reader load avvaledu") + ": " + ((e && e.message) || e)); });
      return det.then(function (D) {
        if (!D || !D.face || D.face.length < 468) throw new Error(tr("No face found · use a clear photo, face to the camera, good light", "face kanipinchaledu · camera vaipu chusthunna clear photo ivvandi"));
        var W = cv.width, Hh = cv.height, P = function (i) { return [D.face[i].x * W, D.face[i].y * Hh]; }, mid = function (a, b) { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
        var e1 = mid(P(33), P(133)), e2 = mid(P(362), P(263)); if (e1[0] > e2[0]) { var tt = e1; e1 = e2; e2 = tt; }
        var em = mid(e1, e2), mo = mid(P(13), P(14)), ang = Math.atan2(e2[1] - e1[1], e2[0] - e1[0]);
        var ed = Math.hypot(e2[0] - e1[0], e2[1] - e1[1]), ca = Math.cos(-ang), sa = Math.sin(-ang);
        var md = (mo[0] - em[0]) * -sa + (mo[1] - em[1]) * ca; // eye line → mouth, across the eye line
        var sx = (L.ex[1] - L.ex[0]) * L.W / ed, sy = (L.my - L.ey) * L.H / Math.max(4, md);
        var mapP = function (p) { var dx = p[0] - em[0], dy = p[1] - em[1], rx = dx * ca - dy * sa, ry = dx * sa + dy * ca; return [0.5 * L.W + rx * sx, L.ey * L.H + ry * sy]; };
        var out = document.createElement("canvas"); out.width = L.W; out.height = L.H; var ox = out.getContext("2d", { willReadFrequently: true });
        ox.save(); ox.translate(0.5 * L.W, L.ey * L.H); ox.scale(sx, sy); ox.rotate(-ang); ox.translate(-em[0], -em[1]); ox.drawImage(cv, 0, 0); ox.restore();
        // the face oval (a little bigger), soft edge
        var ov = OVAL.map(function (i) { return mapP(P(i)); }), cx0 = 0, cy0 = 0; ov.forEach(function (p) { cx0 += p[0]; cy0 += p[1]; }); cx0 /= ov.length; cy0 /= ov.length;
        ov = ov.map(function (p) { return [cx0 + (p[0] - cx0) * 1.04, cy0 + (p[1] - cy0) * (p[1] < cy0 ? 1.28 : 1.04)]; }); // more forehead, up into the hair line (meets the 3D / 2D hair)
        var mk = document.createElement("canvas"); mk.width = L.W; mk.height = L.H; var mx = mk.getContext("2d");
        try { mx.filter = "blur(" + Math.round(L.W * 0.02) + "px)"; } catch (e) {}
        mx.beginPath(); ov.forEach(function (p, i) { if (i) mx.lineTo(p[0], p[1]); else mx.moveTo(p[0], p[1]); }); mx.closePath(); mx.fillStyle = "#000"; mx.fill();
        ox.globalCompositeOperation = "destination-in"; ox.drawImage(mk, 0, 0); ox.globalCompositeOperation = "source-over";
        var dataUrl = out.toDataURL("image/webp", 0.9); if (!/^data:image\/webp/.test(dataUrl)) dataUrl = out.toDataURL("image/png");
        // colours: skin from the cheeks, hair above the forehead, shirt / pants from the body (when the photo shows it)
        var fh = Math.hypot(P(152)[0] - P(10)[0], P(152)[1] - P(10)[1]), skin = avg(cv, [P(50), P(280), P(205), P(425)], fh * 0.025) || "#c68642";
        var hairs = [0.12, 0.18, 0.24].map(function (u) { return avg(cv, [[P(10)[0] - (P(152)[0] - P(10)[0]) * u, P(10)[1] - (P(152)[1] - P(10)[1]) * u]], fh * 0.025); }).filter(Boolean).sort(function (a, b) { return lum(a) - lum(b); }), hair = hairs[0] || "#1b1b1b"; // the darkest spot above the forehead
        if (lum(hair) > 170) hair = "#1b1b1b"; // the wall behind a short haircut, not hair
        var po = D.pose && D.pose.length >= 33 ? D.pose : null, vis = function (i) { return po && (po[i].visibility == null || po[i].visibility > 0.5) && po[i].x > 0 && po[i].x < 1 && po[i].y > 0 && po[i].y < 1; };
        var Q = function (i) { return [po[i].x * W, po[i].y * Hh]; }, lerp = function (a, b, u) { return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; };
        var body = !!po && vis(11) && vis(12) && vis(23) && vis(24), legs = body && vis(25) && vis(26), full = legs && vis(27) && vis(28);
        var top = body ? avg(cv, [lerp(lerp(Q(11), Q(12), 0.5), lerp(Q(23), Q(24), 0.5), 0.35), lerp(lerp(Q(11), Q(12), 0.5), lerp(Q(23), Q(24), 0.5), 0.6), lerp(Q(11), Q(23), 0.45), lerp(Q(12), Q(24), 0.45)], fh * 0.06) : null;
        var bot = legs ? avg(cv, [lerp(Q(23), Q(25), 0.45), lerp(Q(24), Q(26), 0.45)], fh * 0.05) : null;
        var shape = {}, preset = "normal";
        if (full) {
          var sh = Math.hypot(Q(11)[0] - Q(12)[0], Q(11)[1] - Q(12)[1]), hp = Math.hypot(Q(23)[0] - Q(24)[0], Q(23)[1] - Q(24)[1]);
          var ht = Math.max(1, (Q(27)[1] + Q(28)[1]) / 2 - P(10)[1]);
          shape.shoulders = +clamp((sh / ht - 0.23) / 0.06, -1, 1).toFixed(2); shape.hips = +clamp((hp / ht - 0.15) / 0.05, -1, 1).toFixed(2);
          shape.head = +clamp((fh / ht - 0.13) / 0.04, -1, 1).toFixed(2);
        }
        var lid = avg(out, [[L.ex[0] * L.W, (L.ey - 0.07) * L.H], [L.ex[1] * L.W, (L.ey - 0.07) * L.H]], L.W * 0.03) || skin; // eyelid colour = the skin just above the eyes
        var face = { v: 1, id: uid(), img: dataUrl, skin: lid };
        var look = { type: opt.type || "man", skin: skin, hair: "short", hairCol: hair, top: "tshirt", bottom: "pants", shoes: "sneakers", topCol: top || "#1e88e5", botCol: bot || "#263238", shapePreset: preset, shape: shape, outfit: "", beard: false, mustache: false, glasses: false, bindi: false, cap: false, watch: false, bag: false, face: face };
        var info = { body: body, legs: legs, full: full, top: top, bot: bot, skin: skin, hair: hair, gain: gain }, v110 = null;
        if (window.MM110) try { v110 = window.MM110.photo(cv, D, look, info); } catch (e) { v110 = { err: String(e && e.message || e) }; } // v110: eyewear, beard, collar, sleeves, print, shoes…
        return { look: look, face: face, info: info, v110: v110 };
      });
    }).finally(function () { if (typeof file !== "string") try { URL.revokeObjectURL(url); } catch (e) {} });
  }

  /* ---------- Cast library (director.js keeps it; photo characters carry their whole look) ---------- */
  function castList() { var T = window.MMTEAM; return T && T.cast ? T.cast() : []; }
  function saveCast(name, look) { var T = window.MMTEAM; if (T && T.addCast) return T.addCast({ name: name, type: look.type, clothes: "casual", look: JSON.parse(JSON.stringify(look)) }); return null; }
  function lookOf(entry) {
    if (!entry) return null;
    if (entry.look) return JSON.parse(JSON.stringify(entry.look));
    var o = { type: entry.type || "man", skin: "#e8b98f", hair: entry.type === "woman" || entry.type === "girl" ? "long" : "short", hairCol: "#1b1b1b", top: "tshirt", bottom: "pants", shoes: "sneakers", topCol: "#1e88e5", botCol: "#263238", shapePreset: "normal", shape: {}, outfit: "", beard: false, mustache: false, glasses: false, bindi: false, cap: false, watch: false, bag: false };
    var hr = entry.hero; if (hr && typeof hr === "object") Object.keys(hr).forEach(function (q) { if (/^(suit|suitCol|suitAcc|emblem|embTxt|embCol|cape|capeCol|mask|maskCol|hair|hairCol|beard|mustache|glasses)$/.test(q)) o[q] = hr[q]; });
    if (hr && !o.suit) { o.suit = "hero"; }
    return o;
  }

  /* ---------- UI ---------- */
  function css() {
    if ($("mm-v106s")) return;
    var s = document.createElement("style"); s.id = "mm-v106s";
    s.textContent = ".x-v2a .x-mmf__img{width:72px;height:90px;border-radius:12px;background:#2c2c34;object-fit:contain}.x-mmf__row{display:flex;gap:10px;align-items:center}.x-mmf__chips{display:flex;flex-wrap:wrap;gap:6px}" +
      ".x-mmf__chips .x-btn[aria-pressed=true]{outline:2px solid #0a84ff}.x-v2a .x-lab{display:flex;gap:6px;align-items:center}.x-mmf__in{flex:1;min-width:0;padding:8px;border-radius:10px;border:1px solid #444;background:#111;color:#fff;font-size:14px}.x-mmf__err{color:#ff9f8a}";
    document.head.appendChild(s);
  }
  var sheet = null;
  function closeSheet() { if (sheet) { sheet.remove(); sheet = null; } }
  function open(html, label) {
    closeSheet(); css(); if (window.MMV2A && window.MMV2A.css) window.MMV2A.css();
    sheet = document.createElement("div"); sheet.className = "x-v2a x-scsheet"; sheet.id = "mmface"; sheet.setAttribute("role", "dialog"); sheet.setAttribute("aria-label", label);
    sheet.innerHTML = '<div class="x-v2a__box x-scsheet__box">' + html + "</div>"; document.body.appendChild(sheet);
    return sheet;
  }
  function isImg(f) { return /^image\//.test(f.type || "") || /\.(jpe?g|png|webp|gif|heic|bmp)$/i.test(f.name || ""); }
  function isVid(f) { return /^video\//.test(f.type || "") || /\.(mp4|webm|mov|m4v|3gp|mkv)$/i.test(f.name || ""); }
  // + Add Video: one file → ask what to do with it
  function ask(file, addClip) {
    var vid = isVid(file), pic = !vid && isImg(file);
    if (!vid && !pic) { addClip(file); return; }
    var nm = esc(file.name || (vid ? "video" : "photo"));
    var h = "<h3>" + (vid ? "🎞 " : "📷 ") + nm + "</h3><p>" + tr("What should I do with this " + (vid ? "video" : "photo") + "?", vid ? "ee video tho emi cheyyali?" : "ee photo tho emi cheyyali?") + '</p><div class="x-v2a__row" style="flex-direction:column;align-items:stretch">' +
      (vid ? '<button class="x-btn x-btn--go" type="button" id="mmaskanim">🧍 ' + tr("Make animation from this video", "ee video nundi animation cheyyi") + "</button>" +
        '<p class="x-note" style="margin:0">' + tr("Each person (up to 4) becomes an animated character with the same moves and face expressions.", "video lo prathi person (4 varaku) same moves, face expressions tho animated character avtaru.") + "</p>"
        : '<button class="x-btn x-btn--go" type="button" id="mmaskchar">🧑 ' + tr("Make character from photo", "photo nundi character cheyyi") + "</button>" +
        '<p class="x-note" style="margin:0">' + tr("The person's face goes on an animated character (2D + 3D) with the photo's colours.", "photo lo person face tho animated character (2D + 3D) vastundi.") + "</p>") +
      '<button class="x-btn" type="button" id="mmaskclip">' + (vid ? "🎬 " + tr("Add as video clip", "video clip ga add cheyyi") : "🖼 " + tr("Add as photo clip", "photo clip ga add cheyyi")) + "</button>" +
      '<button class="x-btn x-btn--small" type="button" id="mmaskx">' + tr("Cancel", "Cancel") + "</button></div>";
    var sh = open(h, "Add file");
    sh.querySelector("#mmaskclip").addEventListener("click", function () { closeSheet(); addClip(file); });
    sh.querySelector("#mmaskx").addEventListener("click", closeSheet);
    var a = sh.querySelector("#mmaskanim"); if (a) a.addEventListener("click", function () { closeSheet(); if (window.MMV2A) window.MMV2A.open(file); else say("Video → Animation is not loaded"); });
    var c = sh.querySelector("#mmaskchar"); if (c) c.addEventListener("click", function () { closeSheet(); photoSheet(file); });
  }
  var TYPES = [["man", "Man"], ["woman", "Woman"], ["boy", "Boy"], ["girl", "Girl"], ["oldman", "Old man"], ["oldwoman", "Old woman"]];
  var ACTS = [["Walk", "🚶 Walk"], ["Wave", "👋 Wave"], ["Dance", "💃 Dance"], ["Jump", "⤴ Jump"], ["Punch", "👊 Punch"], ["Talk", "🗣 Talk"]];
  function nextName() { var n = 1, used = {}; castList().concat(window.chars || []).forEach(function (c) { var m = /^Photo person (\d+)$/.exec(c && c.name || ""); if (m) used[+m[1]] = 1; }); while (used[n]) n++; return "Photo person " + n; }
  // 📷 Photo → Character: read the photo, show the face, name + type, then Save to Cast + add to the scene; then actions
  function photoSheet(file, opt) {
    opt = opt || {};
    var h = '<h3>📷 Photo → Character</h3><p id="mmfst">' + tr("Reading the face and body on your phone · nothing is uploaded…", "phone lone face, body chaduvutunnam · emi upload avvadu…") + "</p>" +
      '<div id="mmfres"></div><div class="x-v2a__row"><button class="x-btn x-btn--small" type="button" id="mmfx">' + tr("Cancel", "Cancel") + "</button></div>";
    var sh = open(h, "Photo to Character"), done = false;
    sh.querySelector("#mmfx").addEventListener("click", function () { closeSheet(); });
    return fromPhoto(file, { detector: window.__mmFaceDet }).then(function (R) {
      if (!sheet || sheet !== sh) return null;
      var st = sh.querySelector("#mmfst"), res = sh.querySelector("#mmfres"), look = R.look, name = opt.name || nextName();
      st.textContent = R.info.full ? tr("✓ Face + full body found", "✓ face + full body dorikindi") : R.info.upper && !R.info.body ? tr("✓ Face + upper body found · legs use the default", "✓ face + upper body · kaallu default") : R.info.full ? tr("✓ Face + full body found", "✓ face + full body dorikindi") : R.info.body ? tr("✓ Face + upper body found · legs use the default", "✓ face + upper body · kaallu default") : tr("✓ Face found · no body in the photo, the body uses default colours", "✓ face dorikindi · body photo lo ledu, default body");
      res.innerHTML = '<div class="x-mmf__row"><img class="x-mmf__img" id="mmfimg" alt="Face from the photo" src="' + R.face.img + '" /><canvas id="mmfprev" width="120" height="150" style="width:72px;height:90px;border-radius:12px;background:#9ccfff" aria-label="Character preview"></canvas></div>' +
        '<label class="x-lab">' + tr("Name", "Peru") + ' <input class="x-mmf__in" id="mmfname" maxlength="30" value="' + esc(name) + '" /></label>' +
        '<div class="x-mmf__chips" id="mmftype">' + TYPES.map(function (t) { return '<button class="x-btn x-btn--small" type="button" data-ty="' + t[0] + '" aria-pressed="' + (look.type === t[0]) + '">' + t[1] + "</button>"; }).join("") + "</div>" +
        '<div class="x-v2a__row"><button class="x-btn x-btn--go" type="button" id="mmfsave">✓ ' + tr("Save to Cast + add", "save + add cheyyi") + "</button></div>" +
        '<p class="x-note" style="margin:0">' + tr("An animated character that wears this face (not a real video face swap).", "ee face tho animated character (real video face swap kaadu).") + "</p>";
      var pv = res.querySelector("#mmfprev");
      function preview() { var x = pv.getContext("2d"); x.clearRect(0, 0, pv.width, pv.height); try { var pp = { face: "front", emo: "Happy", et: 0.3, seed: 0 }; window.HSdrawPerson ? window.HSdrawPerson(x, look, pv.width / 2, pv.height * 0.96, pv.height * 0.9, pp) : null; } catch (e) {} }
      img(R.face); setTimeout(preview, 60); setTimeout(preview, 400);
      if (window.MM110) try { window.MM110.sheetExtras(sh, R, look, preview); } catch (e) {} // v110: Detected line + Change (eyewear, beard, top, sleeves, print, shoes, photo face)
      res.querySelector("#mmftype").addEventListener("click", function (e) { var b = e.target.closest("[data-ty]"); if (!b) return; look.type = b.dataset.ty; if (/woman|girl/.test(look.type) && look.hair === "short") look.hair = "long"; else if (!/woman|girl/.test(look.type)) look.hair = "short"; Array.prototype.forEach.call(this.querySelectorAll("[data-ty]"), function (x) { x.setAttribute("aria-pressed", x === b); }); preview(); });
      res.querySelector("#mmfsave").addEventListener("click", function () {
        if (done) return; done = true;
        name = (res.querySelector("#mmfname").value || "").trim().slice(0, 30) || name;
        saveCast(name, look);
        var c = opt.onLook ? null : addToScene(name, look);
        if (opt.onLook) { opt.onLook(look, name); closeSheet(); return; }
        afterSave(c);
      });
      return R;
    }, function (er) {
      if (!sheet || sheet !== sh) return null;
      var st = sh.querySelector("#mmfst"); st.textContent = (er && er.message) || tr("Couldn't read the photo", "photo chadavaledu"); st.className = "x-mmf__err";
      sh.querySelector("#mmfx").textContent = tr("Close", "Close"); return null;
    });
  }
  // a new character on the timeline at the playhead, the same way + Character makes one
  function addToScene(name, look, at) {
    var h = H(), S = h.S; try { h.editStart(); } catch (e) {}
    if (!h.clips().length) {
      var c0 = { id: S.seq++, name: "Scene", kind: "blank", url: "", el: null, bg: "sky", a: 0, b: 6, dur: 600, w: 1920, h: 1080, thumb: null };
      for (var tk in h.TDEF) c0[tk] = h.TDEF[tk]; c0.env = "park"; try { h.makeThumb(c0); } catch (e) {} h.clips().push(c0);
    }
    try { h.recompute(); } catch (e) {}
    at = at == null ? Math.max(0, Math.min(+S.time || 0, Math.max(0, (+S.duration || 0) - 0.5))) : at;
    var b = Math.max(at + 3, Math.min(+S.duration || 0, at + 6));
    var c = { type: "person", name: name, uid: "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), o: JSON.parse(JSON.stringify(look)), act: "Idle", dir: "lr", shot: "wide", face: "front", facePk: false, head: { turn: 0, tilt: 0 }, acts: [], a: +at.toFixed(2), b: +b.toFixed(2), x: 0.5, y: 0.95, sz: 100, op: 1, flip: false };
    window.chars.push(c);
    refresh(); return c;
  }
  function refresh() {
    var h = H();
    try { h.recompute(); h.durSync && h.durSync(); h.drawTimeline(); } catch (e) {}
    try { if (window.HSpeople) { window.HSpeople.list(); window.HSpeople.refresh(); } } catch (e) {}
    try { if (window.HSlayers) window.HSlayers.draw(); } catch (e) {}
    try { if (window.HS3D) window.HS3D.sync(); } catch (e) {}
    try { h.drawNow(); } catch (e) {}
    try { document.dispatchEvent(new Event("change")); } catch (e) {}
    try { window.HSundo && window.HSundo.later && window.HSundo.later(); } catch (e) {}
  }
  // ✨ Animate this photo: preset actions or the moves of a video
  function afterSave(c) {
    var h = "<h3>✓ " + esc(c.name) + "</h3><p>" + tr("Saved to the Cast library and added at the playhead. Animate it:", "Cast library lo save ayyindi, playhead daggara add ayyindi. Animate cheyyandi:") + "</p>" +
      '<div class="x-mmf__chips" id="mmfacts">' + ACTS.map(function (a) { return '<button class="x-btn x-btn--small" type="button" data-act="' + a[0] + '">' + a[1] + "</button>"; }).join("") + "</div>" +
      '<label class="x-btn x-btn--small x-file" id="mmfmov">🎞 ' + tr("Copy moves from a video", "video nundi moves copy cheyyi") + '<input type="file" accept="video/*" hidden /></label><p class="x-note" id="mmfst2" style="margin:0"></p>' +
      '<div class="x-v2a__row"><button class="x-btn x-btn--small" type="button" id="mmfdone">' + tr("Done", "Done") + "</button></div>";
    var sh = open(h, "Animate this photo");
    sh.querySelector("#mmfdone").addEventListener("click", closeSheet);
    sh.querySelector("#mmfacts").addEventListener("click", function (e) {
      var b = e.target.closest("[data-act]"); if (!b) return; var hh = H(); try { hh.editStart(); } catch (er) {}
      var span = Math.max(0.5, c.b - c.a); c.act = b.dataset.act; if (c.o && c.o.pose110) { c.o = JSON.parse(JSON.stringify(c.o)); delete c.o.pose110; } // v110: a preset action replaces the photo's still pose c.acts = [{ act: b.dataset.act, dir: "lr", from: 0, to: +span.toFixed(2) }];
      if (b.dataset.act === "Talk") c.emo = "Happy";
      refresh(); say("✓ " + c.name + " · " + b.textContent.replace(/^\S+\s/, "")); Array.prototype.forEach.call(this.querySelectorAll("[data-act]"), function (x) { x.setAttribute("aria-pressed", x === b); });
    });
    sh.querySelector("#mmfmov input").addEventListener("change", function (e) {
      var f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f || !window.MMV2A) return;
      var st = sh.querySelector("#mmfst2"); st.textContent = tr("Reading the moves…", "moves chaduvutunnam…");
      window.MMV2A.movesOnto(c, f, function (i, n) { st.textContent = tr("Reading the moves… ", "moves… ") + Math.round(i / n * 100) + " %"; }).then(function () { st.textContent = tr("✓ Moves + face expressions copied", "✓ moves + face expressions copy ayyayi"); }, function (er) { st.textContent = (er && er.message) || "Couldn't read the moves"; });
    });
  }

  window.MMFACE = { vision: vision, headOf: headOf, L: L, fromPhoto: fromPhoto, paint: paint, state: state, key: key, draw2d: draw2d, img: img, ready: ready, whenAll: whenAll, fcapAt: fcapAt, emosOf: emosOf, bsOf: bsOf, vfRelease: vfRelease, videoFaces: videoFaces,
    ask: ask, photoSheet: photoSheet, addToScene: addToScene, saveCast: saveCast, lookOf: lookOf, castList: castList, close: closeSheet, isOpen: function () { return !!sheet; }, refresh: refresh };
})();
