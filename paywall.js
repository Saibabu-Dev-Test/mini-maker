/* Mini Maker v111 · Free vs Pro: the ONE list of Pro options and the ONE gate (window.MMLock).
   Free: Easy mode readymade scenes, basic characters / outfits, basic moves, timeline, music / voice, editing of any
   length, 720p export with a "Mini Maker" mark in the middle (v119), 3D Studio (use + render).
   Pro (MMPay "pro", ₹99 / 30 days): every option below. Locked options stay where they are with a 🔒; a tap opens the
   pay sheet (MMPay.need("pro", cb)); after unlocking the tap goes through. The owner and Pro members see no locks.
   How: one capture listener on window (before every other handler) for taps, slider drags and picker changes.
   v114 (owner, 2026-12-16): a vertical 9:16 Reels / Shorts export (file name MiniMaker-REEL-<VIDEO ID>-…): its download /
   share / open buttons are the "reel" rule: the first 5 Reels downloads are free per user, then ₹10 per video id
   (MMPay.needReel); the same video id again is free; Pro / owner download free. 720p free with the mark, 1080p+ = Pro as before. */
(function () {
  var P = window.MMPay; if (!P) return;
  function scenes() { try { return window.MMScript.state().scenes.length; } catch (e) { return 0; } }
  var FREE_SCENES = 3;
  // [selector, feature, kind?, when?]  kind: "tap" (default) | "drag" (sliders, ◆ keys: blocked on touch) | "pick" (select: some values)
  var RULES = [
    ["#mmprobtn, [data-mmst], #mmpro button, #mmpro select, #mmpro input", "Pro studio"],
    ["#tlkey, #mm7key, #mm7p0", "Keyframes"],
    ["#mm7pose input[type=range]", "Keyframes", "drag"],
    [".mmk", "Keyframes", "drag"],
    ["#mmtkopen, [data-mmtk], #dirtakes", "Takes"],
    ["#v2aadd, #v2adir, #v2ace, #mcapfile, #mmaskanim, #v2afx", "Video → Animation"],
    ["#mmaskchar, [data-dk=castphoto]", "Photo → Character"],
    ["[data-hxa]", "VFX & hero powers"],
    ["[data-pem]:not([data-pem=Normal]), [data-qe]:not([data-qe=Normal])", "Face & body emotions"],
    ["#mm7lipf", "Lip-sync"],
    ["#mm7toon, #mm7lips", "Cartoon face & lip-sync", "drag"],
    ["select[data-icam]", "Camera shots", "pick", function (v) { return !!v; }],
    ["#scup, #scpaste, [data-dk=file], [data-dk=filego]", "Full-movie script"],
    ["[data-pk=next]", "Full-movie script (more than " + FREE_SCENES + " scenes)", "tap", function () { return scenes() >= FREE_SCENES; }],
    ["#scall", "Full-movie script (more than " + FREE_SCENES + " scenes)", "tap", function () { return scenes() > FREE_SCENES; }],
    ["#res", "1080p / 4K export without the mark", "pick", function (v) { return +v > 720; }],
    ["#rdydl, #rdydl2, #rdysh, #rdyop, #rdyboth, #dlrow a, #dlrow button, #svlist button", "Reels / Shorts download (5 free, then ₹10 a video)", "reel", function (el) { return !!reelIdOf(el); }]
  ];
  // v114: the Reels video id of a download / share button (from the export's file name), or "" for any other video
  function reelIdOf(el) {
    if (!el || !el.closest) return ""; var nm = "";
    if (el.closest("#rdy")) { var r = document.getElementById("rdyn"); nm = r ? r.textContent : ""; }
    else if (el.closest("#dlrow")) { var a = el.closest("#dlrow").querySelector("a[download]"); nm = a ? a.getAttribute("download") : ""; }
    else if (el.closest("#svlist")) { if (!/^(Download|Share)/.test((el.textContent || "").trim())) return ""; var li = el.closest("li"), sp = li && li.querySelector(".x-sv__name"); nm = sp ? sp.textContent : ""; }
    var m = /MiniMaker-REEL-([A-Z0-9]{6,16})-/.exec(nm || ""); return m ? m[1] : "";
  }
  var SEL = RULES.map(function (r) { return r[0]; }).join(", ");
  function pro() { return P.has("pro"); }
  function ruleOf(t) {
    if (!t || !t.closest) return null;
    for (var i = 0; i < RULES.length; i++) { var el = t.closest(RULES[i][0]); if (el) return { el: el, r: RULES[i] }; }
    return null;
  }
  var pass = false, last = null;
  function locked(m) { if (!m || pass || pro()) return false; var r = m.r; if ((r[2] || "tap") === "pick" || r[2] === "reel") return false; return !r[3] || r[3](); }
  function stop(e) { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); }
  function ask(m, replay) {
    if (P.isOpen && P.isOpen()) return;
    last = { feature: m.r[1], at: Date.now() };
    P.need("pro", function () { if (replay) { pass = true; try { replay(); } finally { pass = false; } } else if (window.HS && HS.toast) HS.toast("Pro unlocked · tap again"); });
  }
  // taps (buttons, chips, file pickers)
  window.addEventListener("click", function (e) {
    var m = ruleOf(e.target); if (!locked(m)) return;
    stop(e);
    if ((m.r[2] || "tap") === "drag") { if (m.el.tagName !== "SELECT") ask(m); return; }
    var el = m.el; ask(m, function () { el.click(); });
  }, true);
  // finger / mouse down on locked sliders, pickers and ◆ keys: nothing moves, the pay sheet opens
  ["pointerdown", "mousedown", "touchstart"].forEach(function (ty) {
    window.addEventListener(ty, function (e) {
      var m = ruleOf(e.target); if (!locked(m) || (m.r[2] || "tap") !== "drag") return;
      if (e.cancelable) e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
      if (ty === "pointerdown" || (ty === "touchstart" && !window.PointerEvent)) ask(m);
    }, { capture: true, passive: false });
  });
  // a picker with some Pro values (#res, Camera): remember the value, put it back if a locked value is picked
  function remember(e) { var m = ruleOf(e.target); if (m && m.el.tagName === "SELECT") m.el.dataset.mmPrev = m.el.value; }
  window.addEventListener("focusin", remember, true); window.addEventListener("pointerdown", remember, true);
  function onPick(e) {
    if (pass) return;
    var m = ruleOf(e.target); if (!m || pro()) return;
    var r = m.r, el = m.el, kind = r[2] || "tap";
    if (kind === "drag" || (kind === "tap" && /^(INPUT|SELECT)$/.test(el.tagName) && el.type !== "file")) {
      if (!locked(m)) return;
      stop(e); if (el.tagName === "SELECT") el.value = el.dataset.mmPrev != null ? el.dataset.mmPrev : (el.options[0] || {}).value; else el.value = el.defaultValue;
      if (e.type === "change") ask(m); return;
    }
    if (kind !== "pick" || !r[3](el.value)) { el.dataset.mmPrev = el.value; return; }
    stop(e);
    var want = el.value, prev = el.dataset.mmPrev != null && !r[3](el.dataset.mmPrev) ? el.dataset.mmPrev : free(el);
    el.value = prev;
    if (e.type === "change") ask(m, function () { el.value = want; el.dataset.mmPrev = want; el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true })); });
  }
  function free(el) { var r = ruleOf(el); for (var i = 0; i < el.options.length; i++) if (!r.r[3](el.options[i].value)) return el.options[i].value; return el.value; }
  window.addEventListener("input", onPick, true); window.addEventListener("change", onPick, true);
  // v114: Reels / Shorts downloads (the "reel" rule): 5 free, then ₹10 per video id, the same id again free, Pro free
  var reelPass = false;
  window.addEventListener("click", function (e) {
    if (reelPass || pass) return;
    var m = ruleOf(e.target); if (!m || m.r[2] !== "reel") return;
    var id = reelIdOf(m.el); if (!id || !P.reelState) return;
    var st = P.reelState(id); if (st === "pro" || st === "paid" || st === "again") return;
    stop(e); last = { feature: m.r[1], at: Date.now(), reel: id, state: st };
    var el = m.el; P.needReel(id, function () { reelPass = true; try { el.click(); } finally { reelPass = false; } badges(); });
  }, true);

  /* ---------- 🔒 badges ---------- */
  var css = document.createElement("style"); css.id = "mm-v111";
  css.textContent = ".mm-lk::after{content:\"🔒\";margin-left:4px;font-size:.82em;opacity:.9;filter:grayscale(.2)}" +
    "summary.mm-lk::after{content:\" 🔒 Pro\"}" + "#mmprobtn.mm-lk::after{content:\"🔒\"}" +
    "#exprice{white-space:normal;max-width:100%}" + (P.CFG.FREE_ALL ? "#exowner{display:none!important}" : "");
  document.head.appendChild(css);
  function badgeOf(el) {
    if (/^(BUTTON|LABEL|SUMMARY)$/.test(el.tagName)) return el;
    if (el.classList.contains("mmk")) return null;
    var lb = el.closest("label"); if (lb) return lb;
    var d = el.closest("details"); if (d && d.querySelector("summary")) return d.querySelector("summary");
    return null;
  }
  var busy = 0;
  function badges() {
    busy = 0;
    var on = !pro(), want = new Set();
    if (on) document.querySelectorAll(SEL).forEach(function (el) {
      var m = ruleOf(el); if (!m || m.el !== el) return;
      var r = m.r, kind = r[2] || "tap";
      if (kind === "pick") { Array.prototype.forEach.call(el.options, function (o) { if (o.dataset.mmT == null) o.dataset.mmT = o.textContent; var lk = r[3](o.value), t = o.dataset.mmT + (lk ? " 🔒 Pro" : ""); if (o.textContent !== t) o.textContent = t; }); return; }
      if (kind === "reel") return; // v114: no lock badge (the first 5 are free; the price shows on the Export tab)
      if (r[3] && !r[3]()) return;
      var b = badgeOf(el); if (b) want.add(b);
    });
    else document.querySelectorAll("option[data-mm-t]").forEach(function (o) { if (o.textContent !== o.dataset.mmT) o.textContent = o.dataset.mmT; });
    document.querySelectorAll(".mm-lk").forEach(function (b) { if (!want.has(b)) b.classList.remove("mm-lk"); });
    want.forEach(function (b) { if (!b.classList.contains("mm-lk")) b.classList.add("mm-lk"); });
    exportTab();
  }
  function soon() { if (!busy) busy = setTimeout(badges, 400); }
  new MutationObserver(function (ms) { for (var i = 0; i < ms.length; i++) if (ms[i].addedNodes.length) { soon(); return; } }).observe(document.body, { childList: true, subtree: true });

  /* ---------- Export tab: 720p free with the mark, 1080p / 1440p / 4K Pro ---------- */
  var res = document.getElementById("res");
  if (res && !res.querySelector("option[value='720']")) { var o7 = document.createElement("option"); o7.value = "720"; o7.textContent = "720p"; res.insertBefore(o7, res.firstChild); }
  function exportTab() {
    if (res && !pro() && +res.value > 720) { pass = true; try { res.value = "720"; res.dataset.mmPrev = "720"; res.dispatchEvent(new Event("change", { bubbles: true })); } finally { pass = false; } }
    var el = document.getElementById("exprice"); if (!el) return;
    var u = P.proUntil(), t = P.CFG.FREE_ALL ? "Free: every size up to 4K, no mark" : P.isOwner() ? "Owner: everything free" : u ? "Pro until " + P.fmtDate(u) + " · up to 4K, no mark" : "Free: 720p with a \"Mini Maker\" mark in the middle · Pro ₹" + P.CFG.ITEMS.pro.price + " / month: up to 4K, no mark" + (P.isTest() ? " · test mode" : "");
    var fr = window.HS && HS.frame ? HS.frame() : "";
    if (fr === "9:16" && !pro() && P.reelFreeLeft) t += " · Reels / Shorts (9:16) downloads: " + P.CFG.ITEMS.reel.free + " free, then ₹" + P.CFG.ITEMS.reel.price + " a video · " + P.reelFreeLeft() + " free left";
    if (el.textContent !== t) el.textContent = t;
    var dn = document.getElementById("draftnote"); if (dn && !pro() && dn.textContent.indexOf("mark") < 0) dn.textContent = dn.textContent.replace(/ · to check/, " · with the mark · to check");
  }
  P.onChange(badges); P.ready.then(badges);
  setInterval(function () { if (document.visibilityState === "visible") badges(); }, 5000);

  /* Render: a project with Pro body shapes / outfits, or a size over 720p, needs Pro first (runs before Render's own handler) */
  function advUsed() { return (window.chars || []).some(function (c) { var o = c && c.o || {}; return o.outfit || (o.shapePreset && o.shapePreset !== "normal") || (o.shape && Object.keys(o.shape).some(function (k) { return +o.shape[k]; })); }); }
  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest("#exowner"); if (t) { P.ownerPanel(); return; }
    var b = e.target.closest && e.target.closest("#render"); if (!b || pass || pro()) return;
    var s = window.HS && window.HS.S; if (!s || !s.kind) return; // the normal handler says "Add a video first"
    if (!advUsed() && !(res && +res.value > 720)) return; // free 720p render with the mark
    e.stopImmediatePropagation(); e.preventDefault();
    P.need("pro", function () { pass = true; try { b.click(); } finally { pass = false; } });
  }, true);

  window.MMLock = { RULES: RULES, refresh: badges, isLocked: function (el) { var m = ruleOf(el); return !!m && (locked(m) || ((m.r[2] === "pick") && !pro())); }, last: function () { return last; }, FREE_SCENES: FREE_SCENES };
})();
