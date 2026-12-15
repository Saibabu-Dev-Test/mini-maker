/* Mini Maker v114 · every video smooth + its own sound + nothing cut + 9:16 Reels / Shorts (window.MM114, after v113.js)
   Owner (16 Dec 2026): "all videos ki ilage smooth ga undali, with music or music track, any dialogues or voice kuda
   thisukovali. animation videos lo appudappudu hands or any part cut avtundi, ala kakunda undali." + vertical 9:16 export.
   A. EVERY VIDEO SMOOTH  the v113 fine-move read (30 fps on a fast reader, light zero-lag smoothing, dance part, feet
      planted) was only used for ONE upright whole-body person. Now any person the probe finds (turned 90° / 270°, several
      people, waist-up) gets it (probe.q14); the full pose model still needs one whole body (probe.q). The fallback seek
      reader (vid2anim detectSeek) reads 20-30 fps with the same smoothing and now reads fingers too.
   B. THE VIDEO'S OWN SOUND  music, dialogue, voice: decoded on the phone while the moves are read; after the people are made
      it goes on the timeline as a music / audio block starting at the animation's time 0 ("🎞 … (video sound)"), plays in the
      preview, is in every export (HQ WebCodecs + old recorder: both take S.music), saved with the project (WAV of the used
      part). "🔊 Keep video sound" (default on) in the sheet; no sound track in the video = nothing added, no message.
      ↻ Rotate / Undo take it away with the people.
   C. NOTHING CUT  3d/mm3d.js autoFrame(): the camera slides / steps back just enough that every body (fingertips, toes,
      top of the head + a margin) stays inside the frame, smoothly (looks ahead 0.9 s), in any frame; bone-carried parts
      are never frustum-culled. Real 3D sneakers (mm3d shoe_l / shoe_r) and a real 2D sneaker shape.
   D. 9:16 REELS / SHORTS  Export tab: Frame 16:9 / 9:16 Vertical / 1:1 (same as Edit → Frame); 720p = 720×1280 (free, with
      the mark), 1080p = 1080×1920 (Pro). A 9:16 export is named MiniMaker-REEL-<VIDEO ID>-… (id = hash of the project + size:
      the same video again = the same id); paywall.js "reel" rule: 5 free Reels downloads per user, then ₹10 per video id. */
(function () {
  "use strict";
  var ST = { seekFps: 20, seekFast: 30, maxMB: 220, soundKey: "mm-v114-sound" };
  function H() { return window.HS; }

  /* ================= A. every video gets the fine-move read ================= */
  function wrapProbe() {
    var M13 = window.MM113; if (!M13 || M13.__v114) return !!(M13 && M13.__v114);
    var pr = M13.probe;
    M13.probe = function () {
      return pr.apply(this, arguments).then(function (out) {
        if (out) {
          var seen = (out.up0 || []).some(function (v) { return v > 0.15; }) || out.people >= 1 || out.full > 0;
          out.qFull = out.q; out.q14 = out.up === 1 || !!out.rot || seen ? 1 : 0;
          window.__v114Probe = out;
        }
        return out;
      });
    };
    M13.__v114 = 1; return true;
  }
  // the seek reader's rate: 30 fps when the probe found a fast reader, else 20 (seeking costs a decode per frame)
  function seekFps(P) { if (window.__v114SeekFps) return window.__v114SeekFps; return P && P.msRead > 0 && P.msRead <= 25 ? ST.seekFast : ST.seekFps; }

  /* ================= B. the video's own sound ================= */
  function soundOn() { try { return localStorage.getItem(ST.soundKey) !== "0"; } catch (e) { return true; } }
  var LAST = null; // { an, at, made, buf, name }
  function decode(file) {
    if (!file || typeof file === "string" || !file.arrayBuffer) return Promise.resolve(null);
    if (file.size > ST.maxMB * 1048576) return Promise.resolve(null); // a very long / huge video: moves only (memory)
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return Promise.resolve(null);
    return file.arrayBuffer().then(function (ab) {
      var ac = new AC();
      return new Promise(function (ok) {
        var done = false, fin = function (b) { if (done) return; done = true; try { ac.close(); } catch (e) {} ok(b || null); };
        try { var p = ac.decodeAudioData(ab, fin, function () { fin(null); }); if (p && p.catch) p.catch(function () { fin(null); }); } catch (e) { fin(null); }
        setTimeout(function () { fin(null); }, 60000);
      });
    }).catch(function () { return null; });
  }
  function peak(buf) { var p = 0; for (var c = 0; c < buf.numberOfChannels; c++) { var d = buf.getChannelData(c); for (var i = 0; i < d.length; i += 7) { var v = Math.abs(d[i]); if (v > p) p = v; } } return p; }
  function trim(buf, sec) {
    var n = Math.max(1, Math.min(buf.length, Math.round(sec * buf.sampleRate))); if (n >= buf.length) return buf;
    var out; try { out = new AudioBuffer({ length: n, numberOfChannels: buf.numberOfChannels, sampleRate: buf.sampleRate }); } catch (e) { return buf; }
    for (var c = 0; c < buf.numberOfChannels; c++) out.getChannelData(c).set(buf.getChannelData(c).subarray(0, n));
    return out;
  }
  // 16-bit PCM WAV (the saved project keeps the sound without the whole video file)
  function wav(buf) {
    var ch = Math.min(2, buf.numberOfChannels), n = buf.length, sr = buf.sampleRate, ab = new ArrayBuffer(44 + n * ch * 2), dv = new DataView(ab), o = 0;
    function s(t) { for (var i = 0; i < t.length; i++) dv.setUint8(o++, t.charCodeAt(i)); }
    function u32(v) { dv.setUint32(o, v, true); o += 4; } function u16(v) { dv.setUint16(o, v, true); o += 2; }
    s("RIFF"); u32(36 + n * ch * 2); s("WAVE"); s("fmt "); u32(16); u16(1); u16(ch); u32(sr); u32(sr * ch * 2); u16(ch * 2); u16(16); s("data"); u32(n * ch * 2);
    var D = []; for (var c = 0; c < ch; c++) D.push(buf.getChannelData(c));
    for (var i = 0; i < n; i++) for (c = 0; c < ch; c++) { var v = Math.max(-1, Math.min(1, D[c][i])); dv.setInt16(o, v < 0 ? v * 0x8000 : v * 0x7fff, true); o += 2; }
    return new Blob([ab], { type: "audio/wav" });
  }
  function ownSound(made) { var h = H(); if (!h || !made || !made.length) return []; var ids = {}; made.forEach(function (c) { ids[c.uid] = 1; }); return h.S.music.filter(function (m) { return m.vsnd && m.v2a && m.v2a.some(function (u) { return ids[u]; }); }); }
  function refresh() { var h = H(); try { h.listMusic(); h.musicSync(); h.recompute(); h.durSync && h.durSync(); h.drawTimeline(); h.drawNow(); } catch (e) {} try { window.HSundo && window.HSundo.later && window.HSundo.later(); } catch (e) {} }
  function putSound(buf, an, at, made, file) {
    var name = String((file && file.name) || (an && an.name) || "video").replace(/\.[^.]+$/, "");
    LAST = { an: an, at: at, made: made, buf: buf, name: name };
    var st = window.__v114Snd = { decoded: !!buf, on: soundOn() };
    if (!buf || !an || !made || !made.length || !soundOn()) return null;
    var h = H(); if (!h || !h.S || !Array.isArray(h.S.music)) return null;
    if (ownSound(made).length) return null;
    var pk = peak(buf); st.peak = +pk.toFixed(4); if (!(pk > 0.0005)) { st.silent = 1; return null; } // a silent track: skip quietly
    var b = trim(buf, (+an.dur || buf.duration) + 0.05);
    var m = { id: h.S.seq++, name: "🎞 " + name.slice(0, 32) + " (video sound)", buf: b, start: +(+at || 0).toFixed(2), end: null, vol: 1, fade: false, loop: false, blob: wav(b), vsnd: 1, v2a: made.map(function (c) { return c.uid; }) };
    if (window.HSmusX) window.HSmusX(m, m);
    h.S.music.push(m); refresh();
    st.added = 1; st.dur = +b.duration.toFixed(2); st.start = m.start; st.ch = b.numberOfChannels; st.sr = b.sampleRate;
    return m;
  }
  function dropSound(ids) {
    var h = H(); if (!h || !h.S || !Array.isArray(h.S.music)) return 0; var n = 0;
    for (var i = h.S.music.length - 1; i >= 0; i--) { var m = h.S.music[i]; if (m && m.vsnd && m.v2a && m.v2a.some(function (u) { return ids[u]; })) { h.S.music.splice(i, 1); n++; } }
    if (n) refresh(); return n;
  }
  function soundBox() { return '<label class="x-lab" style="display:flex;gap:6px;align-items:center;font-size:13px;margin-left:auto"><input type="checkbox" id="v2asnd"' + (soundOn() ? " checked" : "") + "> 🔊 Keep video sound</label>"; }
  function wireBox(sheet, getMade, sndP) {
    var cb = sheet && sheet.querySelector("#v2asnd"); if (!cb) return;
    cb.addEventListener("change", function () {
      try { localStorage.setItem(ST.soundKey, cb.checked ? "1" : "0"); } catch (e) {}
      var made = getMade(); if (!made || !made.length) return;
      try { H().editStart(); } catch (e) {}
      if (!cb.checked) { var ids = {}; made.forEach(function (c) { ids[c.uid] = 1; }); dropSound(ids); say("🔇 Video sound removed"); return; }
      Promise.resolve(sndP).then(function (b) { var L = LAST && LAST.made === made ? LAST : null; if (L && putSound(b, L.an, L.at, made, { name: L.name })) say("🔊 Video sound added"); else if (!b) say("This video has no sound"); });
    });
  }
  function say(t) { try { if (window.HS && HS.toast) HS.toast(t); } catch (e) {} }

  /* ================= D. 9:16 Reels / Shorts ================= */
  function fnv(str, seed) { var h = seed >>> 0; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; }
  var B32 = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  function b32(n, k) { var s = ""; for (var i = 0; i < k; i++) { s += B32[n & 31]; n = Math.floor(n / 32); } return s; }
  // the same project + size = the same id (a re-download of the same video stays free)
  function reelId(size) {
    var snap = ""; try { var d = window.HSproj && window.HSproj.snapshot ? window.HSproj.snapshot() : {}; delete d.saved; delete d.name; snap = JSON.stringify(d); } catch (e) { snap = String(Date.now()); }
    var key = snap + "|" + (size || []).join("x");
    return b32(fnv(key, 2166136261), 6) + b32(fnv(key, 0x9e3779b1), 6);
  }
  function isReel(size) { var h = H(); return !!(h && h.frame && h.frame() === "9:16" && size && +size[0] < +size[1]); }
  function reelTag(size) { if (!isReel(size)) return ""; var id = reelId(size); window.__v114Reel = { id: id, size: size.slice() }; return "REEL-" + id + "-"; }
  function exFrame() {
    var sel = document.getElementById("exframe"), h = H(); if (!sel || !h || !h.frame) return;
    var fr = h.frame(), known = fr === "16:9" || fr === "9:16" || fr === "1:1", oth = sel.querySelector("option[value=other]");
    if (oth) { oth.hidden = known; oth.textContent = known ? "Other (Edit tab)" : fr + " (Edit tab)"; }
    var v = known ? fr : "other"; if (sel.value !== v) sel.value = v;
  }
  function wireExport() {
    var sel = document.getElementById("exframe"); if (!sel || sel.__v114) return !!sel; sel.__v114 = 1;
    sel.addEventListener("change", function () {
      var h = H(); if (!h || !h.setFrame || sel.value === "other") return;
      h.setFrame(sel.value); var f = document.getElementById("frame"); if (f) f.value = sel.value;
      say(sel.value === "9:16" ? "9:16 Vertical · Reels / Shorts (720×1280 free, 1080×1920 Pro)" : "Frame " + sel.selectedOptions[0].textContent);
      try { if (window.MMLock) window.MMLock.refresh(); } catch (e) {}
    });
    var f = document.getElementById("frame"); if (f) f.addEventListener("change", function () { setTimeout(exFrame, 0); });
    var tb = document.getElementById("tab-export"); if (tb) tb.addEventListener("click", function () { setTimeout(exFrame, 0); });
    exFrame(); return true;
  }

  function boot() { var a = wrapProbe(), b = wireExport(); if (!(a && b && window.HS)) setTimeout(boot, 200); else exFrame(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
  window.MM114 = { ST: ST, seekFps: seekFps, soundOn: soundOn, decode: decode, putSound: putSound, dropSound: dropSound, ownSound: ownSound, soundBox: soundBox, wireBox: wireBox, wav: wav, reelId: reelId, reelTag: reelTag, isReel: isReel, exFrame: exFrame, last: function () { return LAST; } };
})();
