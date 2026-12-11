/* Mini Maker v63 · Clip touch: tapping a clip on the timeline shows only that clip's own options.
   The clip tools are grouped (Background / Position & size / Speed & sound / Crop / Colour / Transition) and only the
   groups that fit this kind of clip are offered: a Blank Scene has no sound, speed, crop or fit; a photo has no sound,
   speed or freeze frame; a video has no background colour. One group opens at a time, so the sheet stays short. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  function H() { return window.HS; }
  var bar = $("clipbar"); if (!bar) return;

  var css = document.createElement("style");
  css.textContent = [
    "#clipbar .mm-cg-off{display:none !important}",
    ".mm-cgrow{display:flex;gap:6px;flex-wrap:wrap}",
    ".mm-cgrow button[aria-pressed=true]{background:#ffd60a;color:#000}",
    ".mm-cgnote{font-size:12px;color:#c7c7cc;margin:0}"
  ].join("\n");
  document.head.appendChild(css);

  /* tag the existing clip tools with their group (walking the clip box in order) */
  var KS = { sc: "pos", x: "pos", y: "pos", rot: "pos", op: "pos", spd: "spd", vol: "spd", cl: "crop", cr: "crop", ct: "crop", cb: "crop", cbr: "col", cct: "col", csat: "col", td: "tr" };
  var g = "base";
  Array.prototype.forEach.call(bar.children, function (el) {
    var tx = (el.textContent || "").trim();
    if (el.id === "clipname" || el.id === "cquick") { el.dataset.cg = "base"; return; }
    if (el.classList.contains("x-pill")) { if (/^Crop/.test(tx)) g = "crop"; else if (/^Colour/.test(tx)) g = "col"; else if (/^Transitions/.test(tx)) g = "tr"; el.dataset.cg = g; return; }
    if (el.id === "bgbox") { el.dataset.cg = "bg"; return; }
    if (el.id === "fits") { el.dataset.cg = "pos"; return; }
    var r = el.querySelector && el.querySelector("input[data-k]");
    if (r && KS[r.dataset.k]) { el.dataset.cg = KS[r.dataset.k]; return; }
    if (el.querySelector && el.querySelector("#rot90")) { el.dataset.cg = "pos"; return; }
    if (el.querySelector && el.querySelector("#trimA")) { el.dataset.cg = "base"; return; }
    el.dataset.cg = g === "base" ? "base" : g;
  });

  var NAMES = { bg: "Background", pos: "Position & size", spd: "Speed & sound", crop: "Crop", col: "Clip colour", tr: "Transition" };
  var FOR = { blank: ["bg", "col", "tr"], image: ["pos", "crop", "col", "tr"], video: ["pos", "spd", "crop", "col", "tr"] };
  var row = document.createElement("div"); row.className = "mm-cgrow"; row.id = "mmcgrow"; row.setAttribute("aria-label", "Clip options");
  var note = document.createElement("p"); note.className = "mm-cgnote"; note.textContent = "Tap an option to open it.";
  var trimRow = $("trimA") && $("trimA").closest(".x-row");
  var after = trimRow && trimRow.parentNode === bar ? trimRow : $("cquick");
  bar.insertBefore(row, after.nextSibling); bar.insertBefore(note, row.nextSibling);
  row.dataset.cg = "base"; note.dataset.cg = "base";

  var open = null, lastKey = "";
  function kindOf(c) { return c.kind === "blank" ? "blank" : c.kind === "image" ? "image" : "video"; }
  function apply(force) {
    var h = H(); if (!h) return;
    var c = h.clips()[h.sel()]; if (!c) return;
    var k = kindOf(c), key = c.id + "|" + k;
    if (key !== lastKey) { lastKey = key; open = null; force = true; }
    if (!force) return;
    var gs = FOR[k];
    if (open && gs.indexOf(open) < 0) open = null;
    row.innerHTML = gs.map(function (x) { return '<button class="x-btn x-btn--small" type="button" data-cgo="' + x + '" aria-pressed="' + (open === x) + '">' + NAMES[x] + "</button>"; }).join("");
    note.hidden = !!open;
    Array.prototype.forEach.call(bar.children, function (el) {
      var cg = el.dataset.cg; if (!cg) return;
      el.classList.toggle("mm-cg-off", cg !== "base" && cg !== open);
    });
    // quick buttons that do not fit this kind of clip
    var hide = { cmute: k !== "video", cfreeze: k !== "video", cleft: false, cright: false };
    Object.keys(hide).forEach(function (id) { var b = $(id); if (b) b.classList.toggle("mm-cg-off", hide[id]); });
  }
  row.addEventListener("click", function (e) {
    var b = e.target.closest("[data-cgo]"); if (!b) return;
    open = open === b.dataset.cgo ? null : b.dataset.cgo; apply(true);
  });
  // follow the selected clip (showClip rewrites the clip name on every selection)
  new MutationObserver(function () { apply(false); }).observe($("clipname"), { childList: true, characterData: true, subtree: true });
  $("tlclips").addEventListener("click", function () { setTimeout(function () { apply(false); }, 0); });
  setInterval(function () { if (!bar.hidden) apply(false); }, 500);
  /* character / object / effect bars: one button that opens the Pro studio on THAT item with only its own tools */
  function proBtn(box, sel) {
    var host = box && box.querySelector(sel); if (!host) return null;
    var b = document.createElement("button"); b.className = "x-btn x-btn--small"; b.type = "button"; b.dataset.mmst = "1";
    host.insertBefore(b, host.firstChild); return b;
  }
  var cb = proBtn($("cebox"), ".x-chips"), ob = proBtn($("oebox"), "#oebox .x-row:has([data-oe=\"del\"])") || proBtn($("oebox"), ".x-row");
  function selNow() { var L = window.HSlayers && window.HSlayers.sel(); return L && L.ref ? L : null; }
  function isFx(r) { return r && typeof r.type === "string" && r.type.indexOf("pro_") === 0; }
  function label() {
    var L = selNow(); if (!L) return;
    if (cb && L.kind === "char") cb.textContent = "✦ Keys & Hero FX";
    if (ob && L.kind === "obj") ob.textContent = isFx(L.ref) ? "✦ Colour · size · speed" : "✦ Animate (keys)";
  }
  [cb, ob].forEach(function (b) {
    if (!b) return;
    b.addEventListener("click", function () {
      var L = selNow(); if (!L || !window.MMSTUDIO) return;
      window.MMSTUDIO.open({ kind: L.kind, ref: L.ref, tab: L.kind === "obj" && isFx(L.ref) ? "layer" : "keys" });
    });
  });
  setInterval(label, 400); label();

  window.MMclipOpts = { apply: apply, open: function (gname) { open = gname; apply(true); } };
})();
