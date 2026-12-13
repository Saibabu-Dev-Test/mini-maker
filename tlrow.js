/* Mini Maker v80 · One-row edit options for 3D projects (main editor).
   When the project is in 3D mode, tapping an item on the timeline (clip, character, object, music, sound, voice) opens
   its options as ONE horizontal row of buttons (swipe right-to-left for more), not the tall edit sheet:
     row 1  = the item's quick actions (Split, Duplicate, Flip, Delete, Mute …) + "✎ Edit"
     ✎ Edit = only the titles of its option groups (Name & time, Size & position, Moves, Actions, Fight, Colour …)
     title  = that one group's controls open under the row (one group at a time).
   The tools themselves are the editor's own (cebox / oebox / clipbar / aebox / xseg): this file only shows / hides them
   and adds proxy buttons, so every handler, undo and autosave keeps working. 2D projects keep the old sheet. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  function H() { return window.HS; }
  var sheet = $("tlsheet"); if (!sheet) return;
  var css = document.createElement("style");
  css.textContent = [
    "#mmorow{display:none;flex-wrap:nowrap;gap:6px;overflow-x:auto;overflow-y:hidden;-webkit-overflow-scrolling:touch;touch-action:pan-x;scrollbar-width:none;padding:2px 0 6px;margin:0 0 4px;scroll-snap-type:x proximity}",
    "#mmorow::-webkit-scrollbar{display:none}",
    "#mmorow .x-btn{flex:none;white-space:nowrap;scroll-snap-align:start}",
    "#mmorow .x-btn[aria-pressed=true]{background:#ffd60a;color:#000}",
    "#mmorow .mm-ot{font-weight:700}",
    "#tlsheet.mm-h3 #mmorow{display:flex}",
    "#tlsheet.mm-h3 .mm-h3x{display:none !important}",
    "#tlsheet.mm-h3 .mm-h3g{max-height:none}",
    "#tlsheet.mm-h3 .x-ebox,#tlsheet.mm-h3 #clipbar{padding-top:0}"
  ].join("\n");
  document.head.appendChild(css);
  var row = document.createElement("div"); row.id = "mmorow"; row.setAttribute("role", "toolbar"); row.setAttribute("aria-label", "Item options");
  var hd = sheet.querySelector(".x-sheethd"); sheet.insertBefore(row, hd ? hd.nextSibling : sheet.firstChild);

  var BOXES = ["clipbar", "cebox", "oebox", "aebox"];
  var st = { key: "", mode: "opts", open: null };
  function on3() { var h = H(); return !!(h && h.S && h.S.v3 && h.S.v3.on); }
  function vis(el) { return el && !el.hidden && !el.classList.contains("mm-cg-off") && getComputedStyle(el).display !== "none"; }
  function ctl(el) { return el.querySelectorAll ? el.querySelectorAll("button,input,select,textarea,label.x-file").length : 0; }
  function isHead(el) { return el.matches && el.matches("p.x-note,p.x-pill") && !ctl(el) && (el.textContent || "").trim().length > 0 && (el.textContent || "").trim().length < 44; }
  function btnOnly(el) { return el.matches && el.matches(".x-chips,.x-row") && !el.querySelector("input:not([type=file]),select,textarea,.x-slider,ul") && el.querySelector("button,label.x-file"); }
  function hasHead(el) { return Array.prototype.some.call(el.children || [], isHead); }
  function curBox() { for (var i = 0; i < BOXES.length; i++) { var b = $(BOXES[i]); if (b && !b.hidden) return b; } return null; }
  function clean(t) { return String(t || "").replace(/\s+/g, " ").trim(); }

  /* split the open box into quick actions and titled groups (leaf elements keep their place in the page) */
  function segment(box) {
    var quick = [], groups = [], cur = null, lead = true;
    function group(name) { var g = null; groups.forEach(function (x) { if (x.name === name) g = x; }); if (!g) { g = { name: name, els: [] }; groups.push(g); } return g; }
    function leaf(el, top) {
      if (top && btnOnly(el)) { Array.prototype.forEach.call(el.querySelectorAll("button,label.x-file"), function (b) { if (!b.closest(".mm-cg-off") && !b.classList.contains("mm-cg-off") && clean(b.textContent)) quick.push(b); }); el._mmq = 1; return; }
      if (!cur || lead) { var nm = el.querySelector && el.querySelector(".x-slider,input[type=range]") || el.matches(".x-slider") ? "Size & position" : "Name & time"; group(nm).els.push(el); return; }
      cur.els.push(el);
    }
    function walk(par, top) {
      Array.prototype.forEach.call(par.children, function (el) {
        if (el.id === "mmorow") return;
        if (top && el === par.firstElementChild && el.matches("p.x-pill")) { el._mmt = 1; return; } // the box title (the sheet header shows it)
        if (isHead(el)) { lead = false; cur = group(clean(el.textContent).replace(/\s*\(.*\)$/, "")); cur.head = el; el._mmh = 1; return; }
        if (hasHead(el) && el.children.length > 1) { el._mmc = 1; walk(el, false); return; }
        leaf(el, top);
      });
    }
    walk(box, true);
    return { quick: quick, groups: groups.filter(function (g) { return g.els.length; }) };
  }
  // clips: the clip box already has its own groups (clipopts.js); Trim / timing goes first
  function segClip(box) {
    var quick = [], trim = [], gb = [];
    Array.prototype.forEach.call(($("cquick") || box).querySelectorAll("button,label.x-file"), function (b) { if (!b.classList.contains("mm-cg-off") && clean(b.textContent)) quick.push(b); });
    Array.prototype.forEach.call(box.children, function (el) {
      if (el.id === "clipname" || el.id === "cquick" || el.id === "mmorow") return;
      if (el.id === "mmcgrow") { Array.prototype.forEach.call(el.querySelectorAll("[data-cgo]"), function (b) { gb.push({ name: clean(b.textContent), cg: b.dataset.cgo }); }); return; }
      if (el.dataset.cg === "base" && !el.classList.contains("mm-cgnote")) trim.push(el);
    });
    var groups = []; if (trim.length) groups.push({ name: "Trim & timing", els: trim });
    gb.forEach(function (g) { groups.push({ name: g.name, cg: g.cg, els: [] }); });
    return { quick: quick, groups: groups, clip: 1 };
  }
  function boxKey(box) { return box.id + "|" + clean(($("tlshtitle") || {}).textContent); }

  function btn(txt, attrs) { var b = document.createElement("button"); b.type = "button"; b.className = "x-btn x-btn--small"; b.textContent = txt; for (var k in attrs || {}) b.setAttribute(k, attrs[k]); return b; }
  var lastSig = "";
  function apply() {
    var box = curBox(), act = on3() && !sheet.hidden && !!box;
    sheet.classList.toggle("mm-h3", act);
    if (!act) { Array.prototype.forEach.call(sheet.querySelectorAll(".mm-h3x"), function (e) { e.classList.remove("mm-h3x"); }); lastSig = ""; return; }
    var k = boxKey(box); if (k !== st.key) { st.key = k; st.mode = "opts"; st.open = null; }
    var seg = box.id === "clipbar" ? segClip(box) : segment(box);
    var xs = $("xseg"); if (xs && !xs.hidden && box.id !== "clipbar" && box.id !== "aebox") seg.groups.push({ name: "Motion", els: [xs] });
    if (st.open && !seg.groups.some(function (g) { return g.name === st.open; })) st.open = null;
    // hide everything the row replaces; show only the open group
    var show = new Set();
    seg.groups.forEach(function (g) { if (g.name === st.open && st.mode === "titles") g.els.forEach(function (e) { show.add(e); }); });
    var all = [];
    Array.prototype.forEach.call(box.querySelectorAll("*"), function (e) { if (e._mmq || e._mmh || e._mmt) all.push(e); });
    seg.groups.forEach(function (g) { g.els.forEach(function (e) { all.push(e); }); });
    if (box.id === "clipbar") Array.prototype.forEach.call(box.children, function (el) { if (el.id === "clipname" || el.id === "cquick" || el.id === "mmcgrow" || el.classList.contains("mm-cgnote")) all.push(el); });
    all.forEach(function (e) { e.classList.toggle("mm-h3x", !show.has(e)); });
    // the clip box's own groups follow the open title
    if (seg.clip && window.MMclipOpts) { var cg = null; seg.groups.forEach(function (g) { if (g.name === st.open && st.mode === "titles") cg = g.cg || null; }); if (box._mmcg !== cg) { box._mmcg = cg; window.MMclipOpts.open(cg); } }
    if (xs && box.id !== "clipbar") xs.classList.toggle("mm-h3x", !show.has(xs));
    // the row
    var sig = st.mode + "|" + st.open + "|" + (st.mode === "opts" ? seg.quick.map(function (b) { return clean(b.textContent) + (b.getAttribute("aria-pressed") || ""); }).join(",") : seg.groups.map(function (g) { return g.name; }).join(","));
    if (sig === lastSig && row.children.length) return;
    lastSig = sig; row.innerHTML = "";
    if (st.mode === "opts") {
      var eb = btn("✎ Edit", { "data-mmo": "edit", "aria-label": "Edit: show option groups" }); eb.classList.add("mm-ot"); row.appendChild(eb);
      seg.quick.forEach(function (q) {
        var b = btn(clean(q.textContent), { "data-mmo": "q" }); if (q.getAttribute("aria-pressed")) b.setAttribute("aria-pressed", q.getAttribute("aria-pressed"));
        b._q = q; row.appendChild(b);
      });
    } else {
      row.appendChild(btn("‹ Back", { "data-mmo": "back", "aria-label": "Back to the item options" }));
      seg.groups.forEach(function (g) { var b = btn(g.name, { "data-mmo": "g", "aria-pressed": String(g.name === st.open) }); b.classList.add("mm-ot"); b._g = g.name; row.appendChild(b); });
    }
  }
  row.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    var m = b.getAttribute("data-mmo");
    if (m === "edit") { st.mode = "titles"; st.open = null; }
    else if (m === "back") { st.mode = "opts"; st.open = null; }
    else if (m === "g") st.open = st.open === b._g ? null : b._g;
    else if (m === "q" && b._q) { var q = b._q; if (q.matches("label.x-file")) { var fi = q.querySelector("input[type=file]"); if (fi) fi.click(); } else q.click(); }
    lastSig = ""; apply();
  });
  // 3D projects: one tap on a timeline item opens its option row straight away (2D keeps tap-again-to-edit)
  var pd = null;
  var tr = $("tltrack");
  if (tr) {
    tr.addEventListener("pointerdown", function (e) { pd = e.target.closest(".x-lbar,.x-clip") && !e.target.closest(".mmk") ? { x: e.clientX, y: e.clientY } : null; }, true); // v101: a keyframe ◆ opens its own popup
    tr.addEventListener("pointerup", function (e) {
      if (!pd || !on3()) return; var far = Math.abs(e.clientX - pd.x) > 8 || Math.abs(e.clientY - pd.y) > 8; pd = null; if (far) return;
      if (e.target.closest(".x-mmute")) return;
      setTimeout(function () { st.key = ""; if (sheet.hidden && $("edopen")) $("edopen").click(); apply(); }, 30);
    }, true);
  }
  setInterval(apply, 300);
  ["click", "change"].forEach(function (ev) { sheet.addEventListener(ev, function () { setTimeout(apply, 0); }); });
  window.MMtlrow = { apply: apply, state: function () { return { mode: st.mode, open: st.open, on: sheet.classList.contains("mm-h3") }; } };
})();
