/* Mini Maker v52 · real voices for dialogue (no mic, no account).
   Piper neural TTS (English default + Telugu, Hindi, Tamil, Kannada, Malayalam) runs on the phone with
   onnxruntime-web. Tenglish (Telugu typed in English letters) is converted to Telugu letters
   first, so it sounds Telugu. Voice files download once (~60 MB each) and stay cached. */
(function () {
  "use strict";
  var ORT = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.18.0/dist/";
  var PH = "https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/";
  var HF = "https://huggingface.co/rhasspy/piper-voices/resolve/main/";
  // v130: tests (no internet) point these at local copies: window.__mmTtsBase = { ort, ph, hf }
  var TB = window.__mmTtsBase || {}; if (TB.ort) ORT = TB.ort; if (TB.ph) PH = TB.ph; if (TB.hf) HF = TB.hf;
  function pv(dir, name, sid) { var lc = dir.split("/")[1]; return { path: dir + "/" + name + "/medium/" + lc + "-" + name + "-medium", sid: sid || 0 }; }
  // language -> male / female voice (Piper, free, MIT/CC voices)
  var LANG = {
    en: { label: "English", m: pv("en/en_US", "hfc_male"), f: pv("en/en_US", "hfc_female"), mb: [61, 61] },
    te: { label: "Telugu", m: pv("te/te_IN", "venkatesh"), f: pv("te/te_IN", "maya"), mb: [61, 61], tr: 0 },
    hi: { label: "Hindi", m: pv("hi/hi_IN", "pratham"), f: pv("hi/hi_IN", "priyamvada"), mb: [61, 61], tr: -0x300 },
    ta: { label: "Tamil", m: pv("ta/ta_IN", "google", 23), f: pv("ta/ta_IN", "google", 0), mb: [73, 0] },
    kn: { label: "Kannada", m: pv("kn/kn_IN", "google", 20), f: pv("kn/kn_IN", "google", 0), mb: [73, 0], tr: 0x80 },
    ml: { label: "Malayalam", m: pv("ml/ml_IN", "arjun"), f: pv("ml/ml_IN", "meera"), mb: [61, 61], tr: 0x100 }
  };
  function vo(lang, g) { var L = LANG[lang] || LANG.en; return L[g] || L.m; }
  var CACHE = "mm-tts-v1";

  function script(src) {
    return new Promise(function (ok, no) {
      var s = document.createElement("script"); s.src = src; s.async = true; s.crossOrigin = "anonymous";
      s.onload = ok; s.onerror = function () { no(new Error("couldn't load " + src.split("/").pop())); }; document.head.appendChild(s);
    });
  }
  var phP = null, phOut = null;
  function phon() {
    if (!phP) phP = script(PH + "piper_phonemize.js").then(function () {
      return window.createPiperPhonemize({ print: function (d) { try { phOut = JSON.parse(d); } catch (e) {} }, printErr: function () {}, locateFile: function (u) { return PH + u.split("/").pop(); } });
    });
    return phP;
  }
  function ids(text) {
    return phon().then(function (m) {
      phOut = null;
      m.callMain(["-l", ids.voice || "en-us", "--input", JSON.stringify([{ text: text }]), "--espeak_data", "/espeak-ng-data"]);
      if (!phOut || !phOut.phoneme_ids || !phOut.phoneme_ids.length) throw new Error("no phonemes");
      return phOut.phoneme_ids;
    });
  }
  var ortP = null;
  function ortLib() {
    if (!ortP) ortP = (window.ort ? Promise.resolve() : script(ORT + "ort.wasm.min.js")).then(function () {
      window.ort.env.wasm.wasmPaths = ORT; window.ort.env.wasm.numThreads = 1; return window.ort;
    });
    return ortP;
  }
  function fetchCached(url, onp) {
    var C = window.caches ? caches.open(CACHE) : Promise.resolve(null);
    return C.then(function (c) {
      return (c ? c.match(url) : Promise.resolve(null)).then(function (hit) {
        if (hit) return hit.arrayBuffer();
        return fetch(url).then(function (r) {
          if (!r.ok) throw new Error("download failed " + r.status);
          var tot = +r.headers.get("content-length") || 0;
          if (!r.body || !r.body.getReader || !onp) return r.arrayBuffer();
          var rd = r.body.getReader(), parts = [], got = 0;
          return (function pump() {
            return rd.read().then(function (x) {
              if (x.done) { var u = new Uint8Array(got), o = 0; parts.forEach(function (p) { u.set(p, o); o += p.length; }); return u.buffer; }
              parts.push(x.value); got += x.value.length; if (tot) onp(got / tot); return pump();
            });
          })();
        }).then(function (ab) {
          if (c) c.put(url, new Response(ab.slice(0), { headers: { "content-type": "application/octet-stream" } })).catch(function () {});
          return ab;
        });
      });
    });
  }
  var SES = {};
  // v130: opt.voice = { path, sid } picks any Piper voice (Make Film: one LibriTTS speaker per character)
  function session(lang, g, onp, V) {
    var v = (V || vo(lang, g)).path;
    if (!SES[v]) {
      var base = HF + v + ".onnx";
      SES[v] = ortLib().then(function (ort) {
        return Promise.all([fetchCached(base + ".json"), fetchCached(base, onp)]).then(function (r) {
          var cfg = JSON.parse(new TextDecoder().decode(r[0]));
          return ort.InferenceSession.create(r[1], { executionProviders: ["wasm"] }).then(function (s) { return { s: s, cfg: cfg, ort: ort }; });
        });
      });
      SES[v].catch(function () { delete SES[v]; });
    }
    return SES[v];
  }
  function isCached(lang, g, V) {
    if (!window.caches) return Promise.resolve(false);
    var v = (V || vo(lang, g)).path;
    return caches.open(CACHE).then(function (c) { return c.match(HF + v + ".onnx"); }).then(function (r) { return !!r; }, function () { return false; });
  }

  /* ---------- Tenglish → Telugu letters ---------- */
  var EN = { sorry: "సారీ", party: "పార్టీ", birthday: "బర్త్‌డే", traffic: "ట్రాఫిక్", super: "సూపర్", sir: "సార్", thanks: "థాంక్స్", thank: "థాంక్", you: "యూ", ok: "ఓకే", okay: "ఓకే",
    time: "టైమ్", office: "ఆఫీస్", phone: "ఫోన్", hello: "హలో", hi: "హాయ్", hey: "హే", wow: "వావ్", boss: "బాస్", late: "లేట్", bye: "బై", please: "ప్లీజ్", love: "లవ్", friend: "ఫ్రెండ్",
    friends: "ఫ్రెండ్స్", school: "స్కూల్", college: "కాలేజ్", car: "కార్", bus: "బస్", bike: "బైక్", home: "హోమ్", good: "గుడ్", morning: "మార్నింగ్", night: "నైట్", evening: "ఈవినింగ్", cake: "కేక్",
    gift: "గిఫ్ట్", happy: "హ్యాపీ", yes: "యెస్", no: "నో", money: "మనీ", police: "పోలీస్", doctor: "డాక్టర్", help: "హెల్ప్", coffee: "కాఫీ", tea: "టీ", movie: "మూవీ", game: "గేమ్", match: "మ్యాచ్",
    team: "టీమ్", work: "వర్క్", meeting: "మీటింగ్", tomorrow: "టుమారో", today: "టుడే", the: "ద", and: "అండ్", is: "ఈజ్", my: "మై", what: "వాట్", where: "వేర్", why: "వై", come: "కమ్", go: "గో",
    welcome: "వెల్కమ్", congrats: "కంగ్రాట్స్", congratulations: "కంగ్రాచ్యులేషన్స్", mobile: "మొబైల్", ticket: "టికెట్", hotel: "హోటల్", hospital: "హాస్పిటల్", class: "క్లాస్", exam: "ఎగ్జామ్",
    pass: "పాస్", fail: "ఫెయిల్", dance: "డాన్స్", song: "సాంగ్", baby: "బేబీ", mummy: "మమ్మీ", daddy: "డాడీ", uncle: "అంకుల్", aunty: "ఆంటీ", sister: "సిస్టర్", brother: "బ్రదర్", soldier: "సోల్జర్",
    army: "ఆర్మీ", chef: "షెఫ్", manager: "మేనేజర్", room: "రూమ్", road: "రోడ్", park: "పార్క్", shop: "షాప్", market: "మార్కెట్", city: "సిటీ", train: "ట్రైన్", flight: "ఫ్లైట్", lunch: "లంచ్",
    dinner: "డిన్నర్", breakfast: "బ్రేక్‌ఫాస్ట్", tv: "టీవీ", fan: "ఫ్యాన్", light: "లైట్", door: "డోర్", wait: "వెయిట్", stop: "స్టాప్", start: "స్టార్ట్", fine: "ఫైన్", nice: "నైస్", cool: "కూల్", very: "వెరీ",
    much: "మచ్", sure: "ష్యూర్", really: "రియల్లీ", boy: "బాయ్", girl: "గర్ల్" };
  var VW = [["aa", "ఆ", "ా"], ["ai", "ఐ", "ై"], ["au", "ఔ", "ౌ"], ["ou", "ఔ", "ౌ"], ["ee", "ఈ", "ీ"], ["ii", "ఈ", "ీ"], ["oo", "ఊ", "ూ"], ["uu", "ఊ", "ూ"], ["a", "అ", ""], ["i", "ఇ", "ి"], ["u", "ఉ", "ు"], ["e", "ఎ", "ె"], ["o", "ఒ", "ొ"], ["y", "ఇ", "ి"]];
  var CN = [["ksh", "క్ష"], ["chh", "ఛ"], ["kh", "ఖ"], ["gh", "ఘ"], ["ch", "చ"], ["jh", "ఝ"], ["th", "త"], ["dh", "ద"], ["ph", "ఫ"], ["bh", "భ"], ["sh", "శ"], ["k", "క"], ["g", "గ"], ["c", "చ"], ["j", "జ"],
    ["t", "త"], ["d", "ద"], ["n", "న"], ["p", "ప"], ["f", "ఫ"], ["b", "బ"], ["m", "మ"], ["y", "య"], ["r", "ర"], ["l", "ల"], ["v", "వ"], ["w", "వ"], ["s", "స"], ["h", "హ"], ["z", "జ"], ["x", "క్స"], ["q", "క"]];
  function word(w) {
    var lw = w.toLowerCase(); if (EN[lw]) return EN[lw];
    var out = "", i = 0, prevC = false, n = lw.length;
    while (i < n) {
      var hit = null, k;
      for (k = 0; k < CN.length; k++) if (lw.substr(i, CN[k][0].length) === CN[k][0]) { hit = CN[k]; break; }
      // "y" between consonant and nothing acts like a vowel only at word end
      if (hit && hit[0] === "y" && prevC && (i === n - 1)) hit = null;
      if (hit) { if (prevC) out += "్"; out += hit[1]; prevC = true; i += hit[0].length; continue; }
      var v = null; for (k = 0; k < VW.length; k++) if (lw.substr(i, VW[k][0].length) === VW[k][0]) { v = VW[k]; break; }
      if (v) {
        var vv = v; if (i + v[0].length === n && v[0] === "e") vv = ["e", "ఏ", "ే"];
        out += prevC ? vv[2] : vv[1]; prevC = false; i += v[0].length; continue;
      }
      out += lw.charAt(i); prevC = false; i++;
    }
    if (prevC) out += "్";
    return out;
  }
  function toTelugu(text) {
    return String(text).replace(/[A-Za-z]+/g, function (w) { return word(w); }).replace(/\.\.\.+/g, ", ");
  }
  // Indian scripts share one layout: shift Telugu letters into Hindi / Kannada / Malayalam blocks
  function shift(t, off) {
    return t.replace(/[\u0C00-\u0C7F]/g, function (ch) {
      var c = ch.charCodeAt(0) + off;
      if (off === -0x300) { if (c === 0x946) c = 0x947; else if (c === 0x94A) c = 0x94B; else if (c === 0x90E) c = 0x90F; else if (c === 0x912) c = 0x913; }
      return String.fromCharCode(c);
    }).replace(/\u200C/g, "");
  }
  function prepText(text, lang) {
    var L = LANG[lang] || LANG.en, s = String(text).replace(/\.\.\.+/g, ", ");
    if (L.tr == null) return s;                       // English / Tamil: read as typed
    if (!/[A-Za-z]/.test(s)) return s;                // already in the language's own letters
    var te = toTelugu(s); return L.tr ? shift(te, L.tr) : te;
  }

  /* ---------- speak ---------- */
  function wav(f32, sr) {
    var n = f32.length, b = new ArrayBuffer(44 + n * 2), d = new DataView(b), i;
    function s(o, t) { for (var k = 0; k < t.length; k++) d.setUint8(o + k, t.charCodeAt(k)); }
    s(0, "RIFF"); d.setUint32(4, 36 + n * 2, true); s(8, "WAVE"); s(12, "fmt "); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true);
    d.setUint32(24, sr, true); d.setUint32(28, sr * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); s(36, "data"); d.setUint32(40, n * 2, true);
    for (i = 0; i < n; i++) { var x = Math.max(-1, Math.min(1, f32[i])); d.setInt16(44 + i * 2, x < 0 ? x * 0x8000 : x * 0x7fff, true); }
    return new Blob([b], { type: "audio/wav" });
  }
  // kids sound higher, old people a little lower: play the voice faster/slower (pitch goes with it)
  function resample(x, r) { if (Math.abs(r - 1) < 0.01) return x; var n = Math.floor(x.length / r), y = new Float32Array(n); for (var i = 0; i < n; i++) { var p = i * r, a = Math.floor(p), f = p - a; y[i] = (x[a] || 0) * (1 - f) + (x[a + 1] || 0) * f; } return y; }
  var Q = Promise.resolve();
  function say(text, opt) {
    opt = opt || {};
    var job = Q.then(function () {
      var lang = opt.lang || "en", V = opt.voice || vo(lang, opt.g || "m");
      return session(lang, opt.g || "m", opt.progress, V).then(function (S) {
        var tt = prepText(text, lang); ids.voice = (S.cfg.espeak && S.cfg.espeak.voice) || "en-us";
        return ids(tt).then(function (pid) {
          var inf = S.cfg.inference || {}, sp = opt.speed || 1, feeds = {
            input: new S.ort.Tensor("int64", BigInt64Array.from(pid.map(function (v) { return BigInt(v); })), [1, pid.length]),
            input_lengths: new S.ort.Tensor("int64", BigInt64Array.from([BigInt(pid.length)]), [1]),
            scales: new S.ort.Tensor("float32", Float32Array.from([inf.noise_scale || 0.667, (inf.length_scale || 1) / sp, inf.noise_w || 0.8]), [3])
          };
          if (S.cfg.num_speakers > 1) feeds.sid = new S.ort.Tensor("int64", BigInt64Array.from([BigInt(V.sid || 0)]), [1]);
          return S.s.run(feeds).then(function (o) {
            var pcm = resample(o.output.data, opt.rate || 1), sr = S.cfg.audio.sample_rate;
            return { blob: opt.noBlob ? null : wav(pcm, sr), pcm: pcm, sr: sr, dur: pcm.length / sr, text: tt };
          });
        });
      });
    });
    Q = job.catch(function () {});
    return job;
  }
  var VT = { man: ["m", 1, 1], woman: ["f", 1, 1], boy: ["m", 1.22, 1.05], girl: ["f", 1.15, 1.05], baby: ["f", 1.3, 1], oldman: ["m", 0.9, 0.92], oldwoman: ["f", 0.92, 0.92] };
  function forType(type) { var v = VT[type] || VT.man; return { g: v[0], rate: v[1], speed: v[2] }; }
  function mb(lang, gs) { var L = LANG[lang] || LANG.en, seen = {}, n = 0; gs.forEach(function (g) { var p = vo(lang, g).path; if (!seen[p]) { seen[p] = 1; n += L.mb[g === "f" ? 1 : 0] || L.mb[0]; } }); return n; }
  function langs() { return Object.keys(LANG).map(function (k) { return [k, LANG[k].label]; }); }
  window.MMTTS = { say: say, toTelugu: toTelugu, prepText: prepText, forType: forType, isCached: isCached, mb: mb, langs: langs, same: function (lang, a, b) { return vo(lang, a).path === vo(lang, b).path; } };
})();
