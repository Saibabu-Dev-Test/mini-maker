/* Mini Maker v61 · Content language (per project).
   The app's own words stay English. What the user types (dialogue, captions, script) and the AI / speech voice follow
   the content language chosen here or in the Script tab: English, Telugu, Hindi, Tamil, Kannada, Malayalam.
   Indic fonts (Noto Sans, SIL OFL 1.1) are bundled in fonts/ so text shapes correctly in the preview and the MP4
   export on every phone; each font downloads only when its letters are used. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var L = {
    en: { n: "English", bcp: "en-IN", f: null, s: "Aa" },
    te: { n: "Telugu", bcp: "te-IN", f: "NotoSansTelugu", s: "తెలుగు", r: "U+0951-0952, U+0964-0965, U+0C00-0C7F, U+1CD5-1CD6, U+1CD8, U+1CDA, U+1CF2, U+200C-200D, U+25CC", re: /[\u0C00-\u0C7F]/ },
    hi: { n: "Hindi", bcp: "hi-IN", f: "NotoSansDevanagari", s: "हिन्दी", r: "U+0900-097F, U+1CD0-1CF9, U+200C-200D, U+20A8, U+20B9, U+25CC, U+A830-A839, U+A8E0-A8FF", re: /[\u0900-\u097F]/ },
    ta: { n: "Tamil", bcp: "ta-IN", f: "NotoSansTamil", s: "தமிழ்", r: "U+0964-0965, U+0B82-0BFA, U+200C-200D, U+20B9, U+25CC", re: /[\u0B80-\u0BFF]/ },
    kn: { n: "Kannada", bcp: "kn-IN", f: "NotoSansKannada", s: "ಕನ್ನಡ", r: "U+0951-0952, U+0964-0965, U+0C80-0CF3, U+1CD0, U+1CD2-1CD3, U+1CDA, U+1CF2, U+1CF4, U+200C-200D, U+20B9, U+25CC, U+A830-A835", re: /[\u0C80-\u0CFF]/ },
    ml: { n: "Malayalam", bcp: "ml-IN", f: "NotoSansMalayalam", s: "മലയാളം", r: "U+0307, U+0323, U+0951-0952, U+0964-0965, U+0D00-0D7F, U+1CDA, U+1CF2, U+200C-200D, U+20B9, U+25CC, U+A830-A832", re: /[\u0D00-\u0D7F]/ }
  };
  var ORDER = ["en", "te", "hi", "ta", "kn", "ml"];

  // one family, one face per script: the browser picks the face by the letters it has to draw
  var css = "";
  ORDER.forEach(function (k) { var x = L[k]; if (!x.f) return; css += "@font-face{font-family:'MM Indic';src:url('fonts/" + x.f + ".woff2') format('woff2');font-weight:100 900;font-style:normal;font-display:swap;unicode-range:" + x.r + ";}\n"; });
  css += "body{font-family:system-ui,-apple-system,Roboto,'Segoe UI','MM Indic',sans-serif}\n";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  // canvases: put the bundled face before the system font only for Indic letters (its unicode-range keeps Latin on the system font)
  window.MMFONT = "'MM Indic', system-ui, Roboto, sans-serif";

  function S() { return window.HS && window.HS.S; }
  function get() { var s = S(); return s && L[s.lang] ? s.lang : "en"; }
  var loaded = {};
  function loadFont(k) {
    var x = L[k]; if (!x || !x.f || loaded[k] || !document.fonts || !document.fonts.load) return Promise.resolve();
    return (loaded[k] = document.fonts.load("600 32px 'MM Indic'", x.s).then(function () { try { window.HS.drawNow(); } catch (e) {} }, function () { delete loaded[k]; }));
  }
  // every script used anywhere in the project's text, plus the chosen language
  function fontsInUse() {
    var txt = [], need = {};
    (window.lines || []).forEach(function (l) { txt.push(l.text || ""); });
    (window.chars || []).forEach(function (c) { txt.push(c.name || ""); });
    var s = S(); if (s && s.fx) s.fx.forEach(function (f) { if (f.text) txt.push(f.text); });
    var all = txt.join(" ");
    ORDER.forEach(function (k) { if (L[k].re && L[k].re.test(all)) need[k] = 1; });
    need[get()] = 1;
    return Promise.all(Object.keys(need).map(loadFont));
  }
  window.HSlangFonts = fontsInUse;

  // typing fields for content: language hint for the keyboard / spell checker and the right font
  function isContent(el) {
    if (!el || !el.tagName) return false;
    if (el.closest && el.closest("#mmpro, .mm-pay, #rdy")) return false;
    if (el.tagName === "TEXTAREA") return true;
    return el.tagName === "INPUT" && (el.type === "text" || el.type === "search" || !el.getAttribute("type")) && !/^(mm|pay)/.test(el.id || "");
  }
  function tag(el) {
    var k = get(), x = L[k];
    el.setAttribute("lang", x.bcp); el.setAttribute("inputmode", "text");
    el.setAttribute("autocapitalize", k === "en" ? "sentences" : "off");
    if (k !== "en") el.setAttribute("spellcheck", "false");
    el.style.fontFamily = "system-ui, -apple-system, Roboto, 'MM Indic', sans-serif";
  }
  function tagAll(root) { Array.prototype.forEach.call((root || document).querySelectorAll("textarea, input"), function (el) { if (isContent(el)) tag(el); }); }

  function apply() {
    var k = get(), x = L[k];
    ["sclang", "pjlang"].forEach(function (id) { var e = $(id); if (e && e.value !== k) e.value = k; });
    tagAll();
    var pv = $("preview"); if (pv) pv.setAttribute("lang", x.bcp);
    fontsInUse();
  }
  function set(k, silent) {
    if (!L[k]) k = "en";
    var s = S(); if (!s) { setTimeout(function () { set(k, silent); }, 100); return; }
    var was = s.lang; s.lang = k; apply();
    if (!silent && was !== k) { try { window.HS.toast("Content language: " + L[k].n); } catch (e) {} try { document.dispatchEvent(new Event("change")); } catch (e) {} }
  }
  window.HSlang = { get: get, set: set, list: function () { return ORDER.map(function (k) { return [k, L[k].n, L[k].bcp]; }); }, bcp: function () { return L[get()].bcp; } };

  // a "Content language" setting next to the project name (always reachable; the Script tab has the same setting)
  function ui() {
    var nm = $("pjname"); if (!nm || $("pjlang")) return;
    var lab = document.createElement("label"); lab.className = "x-lab"; lab.style.paddingRight = "4px";
    lab.innerHTML = 'Content language <select id="pjlang" aria-label="Content language for dialogue, captions and voice">' + ORDER.map(function (k) { return '<option value="' + k + '">' + L[k].n + "</option>"; }).join("") + "</select>";
    var host = nm.closest("label") || nm; host.parentNode.insertBefore(lab, host.nextSibling);
    $("pjlang").addEventListener("change", function () { set(this.value); });
  }
  new MutationObserver(function (m) {
    m.forEach(function (r) { Array.prototype.forEach.call(r.addedNodes || [], function (n) { if (n.nodeType !== 1) return; if (isContent(n)) tag(n); else if (n.querySelectorAll) tagAll(n); if (n.querySelector && n.querySelector("#sclang")) { var e = $("sclang"); if (e) e.value = get(); } }); });
  }).observe(document.body, { childList: true, subtree: true });
  (function wait() {
    if (!S()) { setTimeout(wait, 100); return; }
    if (!L[S().lang]) { var old = null; try { old = (JSON.parse(localStorage.getItem("mm-script") || "null") || {}).lang; } catch (e) {} S().lang = L[old] ? old : "en"; }
    ui(); apply();
    setInterval(fontsInUse, 3000);
  })();
})();
