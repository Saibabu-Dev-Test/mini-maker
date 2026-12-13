/* v101 · 🎬 Takes: after a script / Auto Director story is built into clips, every shot (a dialogue line or an
   action step on the timeline) gets 2-3 render options ("takes") made from the Director's movie camera shots
   (MMDIR.camShot / CAMV, same keys the build writes) and the hero / feeling FX (MMHERO presets, same layers the
   build adds). Take 1 = the shot as it is now (default). One "Render" applies the picks (one undo step), then runs
   the editor's own export (Quick draft 480p or the full Render button, so prices / pay rules stay the same) and
   the result opens in the existing "Your video is ready" player (Download / Share / Save in app).
   Preview = export: picks only change camera keys + effect layers, which the one render() draws for both.
   window.MMTakes { open, close, isOpen, shots, options, pick, picks, apply, render, peek } */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  function H() { return window.HS; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function toast(m) { try { H().toast(m); } catch (e) {} }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function mmss(t) { t = Math.max(0, +t || 0); var m = Math.floor(t / 60), s = t - m * 60; return m + ":" + (s < 10 ? "0" : "") + s.toFixed(1); }
  var CAMN = { static: "Static", dolly_in: "Dolly in", orbit: "Orbit around", crane: "Crane", over_shoulder: "Over the shoulder", close_up: "Close-up", wide: "Wide", dutch_tilt: "Dutch tilt", tracking: "Tracking", push_in: "Push in", pull_out: "Pull out", low_angle: "Low angle (hero)", high_angle: "High angle" };
  var CAMI = { close_up: "🔍", wide: "🌄", dolly_in: "🎥", orbit: "🔄", crane: "🏗", over_shoulder: "👥", dutch_tilt: "📐", tracking: "🏃", low_angle: "🦸", high_angle: "⬇", push_in: "🎥", pull_out: "🎥" };
  var CH = ["z", "h", "o", "r", "x", "y"];
  var MOVE = /^(Run|Walk|Fly|Fly up|Jump|Sky jump|Dash|Chase|Super speed)/i, FIGHT = /punch|kick|fight|hit|blast|beam|laser|fire|ice|lightning|power|smash|throw|shield/i;
  var st = { picks: {}, base: null, sig: "", peekId: null, busy: false }, root = null;

  function is3D() { var S = H() && H().S; return !!(S && S.v3 && S.v3.on); }
  function heroOf(c) { return !!(c && (c.hero || c.suit === "hero")); }
  function fxName(id) { var p = window.MMHERO && window.MMHERO.PRE.filter(function (x) { return x[0] === id; })[0]; return p ? p[1] : id; }

  /* ---------- the built shots: dialogue lines + action steps, in time order ---------- */
  function shots() {
    var cs = (window.chars || []).filter(function (c) { return c && !c.hid; }), byU = {}, out = [];
    cs.forEach(function (c) { if (c.uid) byU[c.uid] = c; });
    (window.lines || []).forEach(function (l) {
      if (!l || !l.text || !(+l.b > +l.a)) return; var c = byU[l.cid]; if (!c) return;
      out.push({ kind: "line", c: c, a: +l.a, b: +l.b, emo: l.emo || "", text: String(l.text) });
    });
    cs.forEach(function (c) {
      (c.acts || []).forEach(function (x) {
        if (!x || !x.act || /^(Idle|Stand|Talk|)$/i.test(x.act)) return;
        var a = +c.a + +x.from, b = +c.a + +x.to; if (!(b > a + 0.2)) return;
        out.push({ kind: "act", c: c, a: a, b: b, emo: x.emo || "", act: x.act, text: x.act });
      });
    });
    out.sort(function (p, q) { return p.a - q.a || (p.kind === "line" ? -1 : 1); });
    // a shot mostly inside the one before it is the same moment on screen: keep the first
    var keep = [];
    out.forEach(function (s) {
      var p = keep[keep.length - 1];
      if (p) { var ov = Math.min(p.b, s.b) - Math.max(p.a, s.a); if (ov > 0.5 * (s.b - s.a)) return; if (s.a < p.b) s.a = +p.b.toFixed(3); if (!(s.b > s.a + 0.2)) return; }
      keep.push(s);
    });
    keep = keep.slice(0, 60);
    keep.forEach(function (s, i) { s.n = i + 1; s.id = s.kind + "|" + (s.c.uid || s.c.name) + "|" + s.a.toFixed(2); });
    return keep;
  }

  /* ---------- 2-3 options per shot, made from the Director's camera shots + hero / feeling FX ---------- */
  function feelFx(emo) { emo = String(emo || ""); return /Angry/i.test(emo) ? "anger" : /Sad|Cry/i.test(emo) ? "sweat" : /Love/i.test(emo) ? "heart" : /Surpris|Scared/i.test(emo) ? "shock" : /Laugh|Happy/i.test(emo) ? "sparkle" : "sparkle"; }
  function heroFx(s) { var t = s.text || ""; return /laser|eye/i.test(t) ? "laser" : /fire/i.test(t) ? "fireball" : /ice|freez/i.test(t) ? "ice" : /lightning|thunder/i.test(t) ? "lightning" : /shield/i.test(t) ? "shield" : FIGHT.test(t) ? "blast" : "aura"; }
  function options(s) {
    var three = is3D(), cams, fx;
    if (s.kind === "line") cams = ["dolly_in", (window.chars || []).filter(function (c) { return c !== s.c && c.a < s.b && c.b > s.a && !c.hid; }).length ? "over_shoulder" : "orbit"];
    else if (MOVE.test(s.act || "")) cams = ["tracking", "wide"];
    else if (FIGHT.test(s.act || "") || heroOf(s.c)) cams = ["low_angle", "crane"];
    else cams = ["dolly_in", "wide"];
    fx = heroOf(s.c) ? heroFx(s) : feelFx(s.emo);
    var o = [{ k: "now", label: "Take 1 · As built", icon: "🎬", cam: null, fx: null }];
    if (three) {
      o.push({ k: "b", label: "Take 2 · " + CAMN[cams[0]], icon: CAMI[cams[0]] || "🎥", cam: cams[0], fx: null });
      o.push({ k: "c", label: "Take 3 · " + CAMN[cams[1]] + " + " + fxName(fx), icon: CAMI[cams[1]] || "🎥", cam: cams[1], fx: fx });
    } else {
      // 2D: the camera channels are 3D only, so the takes differ by effect
      var fx2 = heroOf(s.c) ? "aura" : fx === "sparkle" ? "confetti" : "sparkle";
      o.push({ k: "b", label: "Take 2 · " + fxName(fx), icon: "✨", cam: null, fx: fx });
      o.push({ k: "c", label: "Take 3 · " + fxName(fx2), icon: "✨", cam: null, fx: fx2 });
    }
    return o;
  }

  /* ---------- base state (= Take 1 for every shot) ---------- */
  function sigOf(L) { return L.map(function (s) { return s.id; }).join(";"); }
  function snapBase(L) {
    var S = H().S, sg = sigOf(L);
    if (st.base && st.sig === sg) return;
    st.sig = sg; st.picks = {};
    st.base = { ck: JSON.parse(JSON.stringify((S.v3 && S.v3.ck) || {})) };
    // effects a pick made earlier (before a reload / rebuild) are plain layers of the new Take 1
    (window.objs || []).forEach(function (o) { if (o && o.tkv) delete o.tkv; });
  }
  function cleanFx() { var o = window.objs || []; for (var i = o.length - 1; i >= 0; i--) if (o[i] && o[i].tkv) o.splice(i, 1); }
  function mkFx(id, c, t) {
    var P = window.MMHERO, pre = P && P.PRE.filter(function (x) { return x[0] === id; })[0]; if (!pre) return null;
    var ob = { type: "pro_hx_" + id, a: +(+t).toFixed(2), b: +(t + pre[4]).toFixed(2), x: Math.round((+c.x || 0.5) * 100), y: Math.round((c.y != null ? +c.y : 0.95) * 100), s: 100, layer: pre[5], tkv: 1,
      pa: { col: pre[2], size: 1, spd: 1, int: 1, amt: 50, dir: "auto", fol: c.uid } };
    if (id === "impact") ob.pa.txt = "POW!";
    if (c.hero && c.hero.fxCol && /blast|laser|fireball|ice|lightning|aura|shield/.test(id)) ob.pa.col = c.hero.fxCol;
    return ob;
  }
  // put the timeline in the state the picks describe (from the base): camera keys + the takes' FX layers
  function applyTo(L, picks) {
    var S = H().S; if (!S.v3) S.v3 = { on: false, env: "park", cam: { angle: "front", zoom: 1, height: 0 } };
    S.v3.ck = JSON.parse(JSON.stringify(st.base.ck));
    cleanFx();
    L.forEach(function (s) {
      var k = picks[s.id]; if (!k || k === "now") return;
      var op = options(s).filter(function (x) { return x.k === k; })[0]; if (!op) return;
      if (op.cam && window.MMDIR && is3D()) window.MMDIR.camShot(s.a, s.b, op.cam, s.c);
      if (op.fx) { var ob = mkFx(op.fx, s.c, s.a + 0.1); if (ob) window.objs.push(ob); }
    });
    CH.forEach(function (k) { if (S.v3.ck[k] && !S.v3.ck[k].length) delete S.v3.ck[k]; });
    try { if (window.HS3D && window.HS3D.mod && window.HS3D.mod()) window.HS3D.mod().invalidate(); } catch (e) {}
  }
  function apply() {
    var L = shots(); if (!L.length) return 0; snapBase(L);
    try { window.HSundo && window.HSundo.flush(); } catch (e) {}
    applyTo(L, st.picks);
    try { var h = H(); h.drawTimeline && h.drawTimeline(); if (window.HSlayers) window.HSlayers.draw(); if (window.HSobjects) window.HSobjects.list(); h.drawNow && h.drawNow(); } catch (e) {}
    try { window.HSundo && window.HSundo.later(); } catch (e) {}
    try { document.dispatchEvent(new Event("change")); } catch (e) {}
    return L.filter(function (s) { return st.picks[s.id] && st.picks[s.id] !== "now"; }).length;
  }

  /* ---------- peek: one still of a shot with a take, drawn by the same render() the export uses ---------- */
  var peekTok = 0;
  function peek(id) {
    var L = shots(), s = L.filter(function (x) { return x.id === id; })[0], cv = $("mmtkpeek"); if (!s || !cv) return Promise.resolve(false);
    snapBase(L); st.peekId = id;
    var tok = ++peekTok, h = H(), S = h.S, ck0 = JSON.parse(JSON.stringify((S.v3 && S.v3.ck) || {})), ob0 = (window.objs || []).slice();
    var t = s.a + Math.min(1.2, (s.b - s.a) * 0.6), x = cv.getContext("2d", { willReadFrequently: true });
    var cap = $("mmtkpcap"); if (cap) cap.textContent = "Shot " + s.n + " · " + (options(s).filter(function (o) { return o.k === (st.picks[id] || "now"); })[0] || {}).label + " · at " + mmss(t);
    applyTo(L, st.picks);
    var put = function () { if (S.v3) S.v3.ck = ck0; window.objs.length = 0; ob0.forEach(function (o) { window.objs.push(o); }); try { window.HS3D && window.HS3D.mod && window.HS3D.mod() && window.HS3D.mod().invalidate(); } catch (e) {} };
    try { h.render(x, cv.width, cv.height, t); } catch (e) {}
    return sleep(60).then(function () {
      if (tok === peekTok) { try { applyTo(L, st.picks); h.render(x, cv.width, cv.height, t + 1e-4); } catch (e) {} }
      put(); return true;
    }, function () { put(); return false; });
  }

  /* ---------- the sheet ---------- */
  function css() {
    if ($("mm-v101")) return;
    var s = document.createElement("style"); s.id = "mm-v101";
    s.textContent = ".mm-tk{z-index:4900}.mm-tk .x-scsheet__box{max-height:94%;overflow:auto;overscroll-behavior:contain;gap:8px;max-width:720px}" +
      ".mm-tk__hd{display:flex;align-items:center;gap:8px}.mm-tk__hd b{font-size:15px}.mm-tk__hd .x-btn{margin-left:auto}" +
      ".mm-tk__pv{display:flex;gap:8px;align-items:center}.mm-tk__pv canvas{width:168px;height:auto;border-radius:8px;background:#000;flex:0 0 auto}.mm-tk__pv p{margin:0;font-size:12px;opacity:.85}" +
      ".mm-tk__list{display:flex;flex-direction:column;gap:6px}.mm-tk__sh{background:#262938;border-radius:12px;padding:6px 8px}.mm-tk__sh.is-peek{outline:2px solid #ffd60a}" +
      ".mm-tk__t{font-size:12px;margin:0 0 4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mm-tk__ops{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none}.mm-tk__ops::-webkit-scrollbar{display:none}" +
      ".mm-tk__op{flex:0 0 auto;font-size:12px;min-height:28px;padding:4px 10px;border-radius:14px;border:1px solid #4a4f66;background:#1b1d26;color:#fff;white-space:nowrap}" +
      ".mm-tk__op[aria-pressed=true]{background:#ffd60a;color:#111;border-color:#ffd60a;font-weight:600}" +
      ".mm-tk__go{display:flex;flex-wrap:wrap;gap:6px;align-items:center;position:sticky;bottom:-16px;background:#1b1d26;padding:6px 0}.mm-tk__go select{min-height:28px}.mm-tk__msg{font-size:12px;opacity:.9;margin:0}";
    document.head.appendChild(s);
  }
  function opBtn(s, o) { var on = (st.picks[s.id] || "now") === o.k; return '<button type="button" class="mm-tk__op" data-tks="' + esc(s.id) + '" data-tko="' + o.k + '" aria-pressed="' + on + '">' + o.icon + " " + esc(o.label) + "</button>"; }
  function draw() {
    if (!root) return;
    var L = shots(); snapBase(L);
    var box = root.querySelector(".x-scsheet__box"), keepScroll = box ? box.scrollTop : 0;
    var pv = $("preview"), aspect = pv && pv.width ? pv.height / pv.width : 9 / 16;
    var h = '<div class="mm-tk__hd"><b>🎬 Takes · pick one per shot</b><button class="x-btn x-btn--small" type="button" data-tk="close">✕ Close</button></div>';
    if (!L.length) h += '<p class="x-note">Nothing built yet. Build a script (Script tab) or a story (🤖 Director) first, then come back to pick a take for each shot.</p>';
    else {
      h += '<p class="mm-tk__msg">' + L.length + " shot" + (L.length > 1 ? "s" : "") + (is3D() ? " · camera shots and effects" : " · effects (camera shots need 3D)") + " · Take 1 = as built. Tap a take to see it, then Render.</p>" +
        '<div class="mm-tk__pv"><canvas id="mmtkpeek" width="320" height="' + Math.round(320 * Math.min(2, Math.max(0.4, aspect))) + '"></canvas><p id="mmtkpcap">Tap a take to see a still of it here.</p></div>' +
        '<div class="mm-tk__list">' + L.map(function (s) {
          return '<div class="mm-tk__sh' + (s.id === st.peekId ? " is-peek" : "") + '" data-tkrow="' + esc(s.id) + '"><p class="mm-tk__t"><b>' + s.n + ".</b> " + mmss(s.a) + "–" + mmss(s.b) + " · " + esc(s.c.name || "Character") + " · " + (s.kind === "line" ? "“" + esc(s.text.slice(0, 60)) + "”" : esc(s.act)) + "</p>" +
            '<div class="mm-tk__ops">' + options(s).map(function (o) { return opBtn(s, o); }).join("") + "</div></div>";
        }).join("") + "</div>" +
        '<div class="mm-tk__go"><label style="flex-direction:row;align-items:center;gap:4px;font-size:12px">Quality <select id="mmtkq"><option value="draft">Quick draft 480p (free)</option><option value="full">Full (Export size)</option></select></label>' +
        '<button class="x-btn x-btn--go" type="button" data-tk="render" id="mmtkrender">🎬 Render</button><button class="x-btn x-btn--small" type="button" data-tk="reset">Reset to Take 1</button><span class="mm-tk__msg" id="mmtkmsg" role="status"></span></div>';
    }
    if (!box) { root.innerHTML = '<div class="x-scsheet__box">' + h + "</div>"; }
    else { var q = box.querySelector("#mmtkq"), qv = q && q.value; box.innerHTML = h; if (qv && box.querySelector("#mmtkq")) box.querySelector("#mmtkq").value = qv; box.scrollTop = keepScroll; }
    if (st.peekId && L.some(function (s) { return s.id === st.peekId; })) peek(st.peekId);
  }
  function msg(t) { var m = $("mmtkmsg"); if (m) m.textContent = t || ""; }
  function open() {
    css();
    try { if (H().S.playing && $("play")) $("play").click(); } catch (e) {}
    // the Script tab's "What next" sheet (it offers this button after a build) makes room
    Array.prototype.forEach.call(document.querySelectorAll(".x-scsheet:not(#mmtakes)"), function (x) { x.remove(); });
    if (!root) {
      root = document.createElement("div"); root.id = "mmtakes"; root.className = "x-scsheet mm-tk"; root.setAttribute("role", "dialog"); root.setAttribute("aria-modal", "true"); root.setAttribute("aria-label", "Takes");
      root.addEventListener("click", onClick);
      document.body.appendChild(root);
    }
    root.hidden = false; root.style.display = ""; draw();
    return shots().length;
  }
  function close() { if (root) { root.remove(); root = null; } stopWatch(); }
  function isOpen() { return !!root; }
  function pick(id, k) { st.picks[id] = k; if (root) { Array.prototype.forEach.call(root.querySelectorAll('[data-tks]'), function (b) { if (b.dataset.tks === id) b.setAttribute("aria-pressed", String(b.dataset.tko === k)); }); Array.prototype.forEach.call(root.querySelectorAll("[data-tkrow]"), function (r) { r.classList.toggle("is-peek", r.dataset.tkrow === id); }); } return peek(id); }
  function onClick(e) {
    if (e.target === root) { if (!st.busy) close(); return; }
    var o = e.target.closest("[data-tko]"); if (o) { pick(o.dataset.tks, o.dataset.tko); return; }
    var b = e.target.closest("[data-tk]"); if (!b) return;
    var k = b.dataset.tk;
    if (k === "close") { close(); return; }
    if (k === "reset") { st.picks = {}; apply(); draw(); msg("Back to Take 1 for every shot"); return; }
    if (k === "render") render(($("mmtkq") || {}).value || "draft");
  }

  /* ---------- Render: apply the picks, run the editor's own export, open the result player ---------- */
  var watch = 0;
  function stopWatch() { if (watch) { clearInterval(watch); watch = 0; } st.busy = false; }
  function render(q) {
    var h = H(); if (!h || !h.S.kind) { toast("Build something first"); return false; }
    if (h.S.recording) { toast("Already rendering"); return false; }
    var n = apply();
    var btn = $(q === "full" ? "render" : "renderdraft"); if (!btn || btn.disabled) { msg("Export is busy"); return false; }
    st.busy = true; var rb = $("mmtkrender"); if (rb) rb.disabled = true;
    msg("Rendering " + (n ? n + " new take" + (n > 1 ? "s" : "") : "as built") + "…");
    var rdy = $("rdy"), was = rdy && !rdy.hidden ? 1 : 0, t0 = Date.now();
    btn.click();
    stopWatch(); st.busy = true;
    // the result player opens: make room at once
    if (rdy && window.MutationObserver) { var mo = new MutationObserver(function () { if (!rdy.hidden) { mo.disconnect(); close(); } }); mo.observe(rdy, { attributes: true, attributeFilter: ["hidden"] }); setTimeout(function () { mo.disconnect(); }, 600000); }
    watch = setInterval(function () {
      var p = $("pct"), on = h.S.recording || ($("stop") && !$("stop").disabled);
      if (rdy && !rdy.hidden && (!was || Date.now() - t0 > 400)) { close(); return; }
      if (!on && Date.now() - t0 > 4000) { stopWatch(); var r2 = $("mmtkrender"); if (r2) r2.disabled = false; msg("Render did not start (see the Export tab)"); return; }
      msg("Rendering… " + (p ? p.textContent : ""));
      was = 0;
    }, 300);
    return true;
  }

  // entry buttons: Script tab + 🤖 Director panel
  function mount() {
    css();
    var ps = $("panel-script");
    if (ps && !$("mmtkopen")) { var b = document.createElement("button"); b.className = "x-btn x-btn--small"; b.type = "button"; b.id = "mmtkopen"; b.textContent = "🎬 Takes · pick & render"; b.addEventListener("click", open); ps.insertBefore(b, ps.firstChild); }
  }
  document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("[data-mmtk]"); if (b) open(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && root && !st.busy) close(); });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();
  setTimeout(mount, 1500);

  window.MMTakes = { open: open, close: close, isOpen: isOpen, shots: shots, options: options, pick: pick, picks: function () { return st.picks; }, apply: apply, render: render, peek: peek, draw: draw };
})();
