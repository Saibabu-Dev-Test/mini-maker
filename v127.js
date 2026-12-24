/* Mini Maker v127 (window.MM127) · owner 2026-12-24 (asked as "v123"):
   "characters ni like A turn towards B, B turn towards C, or C A vaipu thiragali, or D C vaipu finger chupinchi warning
   ivvali. Like this actions raste alage chesela undali. 3D like almost GTA 5 laga animation characters undali, no breaking,
   perfect bodies, run, movements, walking, some steps walk, turning, sit, kick etc."  + "normal small Play/Pause toggle".
   3D SCENE SCRIPT: rail → Scene → "🎭 3D Scene Script" opens a full screen: the 3D view (people A, B, C, D … with letter
   tags), a small ▶ / ❚❚ toggle + ⟲ Replay + ■ Stop on the view (like a video player), and a script box, one action per
   line (English or romanized Telugu). MM127.parse(text) → [{ n, src, acts:[…], err }]; 3d/scene3d.js runs it (rigged CC0
   Quaternius people, AnimationMixer cross-fades, turn-in-place stepping, aim layer for pointing / waving / looking).
   Lines run one after another; "together: A wave & B sit" (or "&" on one line) runs actions at the same time. */
(function () {
  "use strict";
  var VERSION = "v127";
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* ---------------- parser ---------------- */
  // verb words (lower case, English + romanized Telugu); checked in this order
  var VERBS = [
    ["wait", /^(wait|aagu|aagandi|agu|pause|aapu)\b|\b(seconds?|secs?)\s*(wait|aagu|agu)\b/],
    ["kick", /\b(kick|kicks|kicked|thannu|thanni|thannali|tannu|tanni|thannadu|thannindi)\b/],
    ["point", /\b(point|points|pointing|finger|velu|veli|chupinch\w*|chupi\w*|choopinch\w*)\b/],
    ["wave", /\b(wave|waves|waving|cheyyi\s+oop\w*|chey\s+oop\w*|cheyi\s+oop\w*|oopu)\b/],
    ["sit", /\b(sit|sits|sitting|sit\s+down|kurcho\w*|kurchu\w*|koorcho\w*|kurchun\w*)\b/],
    ["stand", /\b(stand|stands|standing|get\s+up|gets\s+up|nilabad\w*|nilchu\w*|lechi|lechu|levu)\b/],
    ["run", /\b(run|runs|running|ran|jog|jogs|sprint|sprints|parug\w*|parig\w*|parugetth?\w*)\b/],
    ["walk", /\b(walk|walks|walking|go|goes|move|moves|step|steps|nadu|nadav\w*|nadach\w*|nadich\w*|nadusth\w*|adug\w*|vellu|vell\w*)\b/],
    ["turn", /\b(turn|turns|turning|face|faces|facing|look|looks|looking|thirug\w*|thirag\w*|tirug\w*|tirag\w*|chudu|choodu|chusthu\w*)\b/],
    ["say", /\b(say|says|said|tell|tells|shout|shouts|cheppu|cheppandi|antadu|antundi|anu|ane)\b/],
    ["idle", /\b(idle|relax|relaxes|rest|stop|stops|aagipo\w*)\b/]];
  var HELP = 'Try: A turn to B · A walk to B · A walk 3 steps · A run to C · B sit · B stand · C kick D · D point at C warning "jagratha!" · A wave · A say "hi" · wait 2 · together: A wave & B sit';
  function who(src) {
    var out = [], re = /(^|[^A-Za-z0-9])([A-H])(?=$|[^A-Za-z0-9])/g, m;
    while ((m = re.exec(src))) out.push(m[2]);
    if (!out.length) { re = /(^|[^A-Za-z0-9])([a-h])(?=$|[^A-Za-z0-9])/g; while ((m = re.exec(src))) { if (m[2] === "a" && m.index + m[1].length > 0) continue; out.push(m[2].toUpperCase()); } }
    return out;
  }
  function part(src) {
    var q = /["“”]([^"“”]*)["“”]/.exec(src), text = q ? q[1].trim() : "", bare = src.replace(/["“”][^"“”]*["“”]/g, " ").trim(), low = bare.toLowerCase();
    var num = /(\d+(?:\.\d+)?)/.exec(low), n = num ? +num[1] : 0, verb = null;
    for (var i = 0; i < VERBS.length; i++) if (VERBS[i][1].test(low)) { verb = VERBS[i][0]; break; }
    if (verb === "wait") return { a: { type: "wait", secs: Math.max(0.2, Math.min(30, n || 1)) } };
    var L = who(bare);
    if (!verb && text && L.length) verb = "say";
    if (!verb) return { err: "I don't know this action. " + HELP };
    if (!L.length) return { err: "Who? Put a person's letter (A–H) in the line, e.g. \"A " + verb + (verb === "sit" || verb === "stand" || verb === "wave" ? "" : " to B") + "\"." };
    var a = { type: verb, who: L[0], target: L[1] || null, text: text || "" };
    if (a.target === a.who) a.target = L[2] || null;
    if (verb === "point") { a.warn = /\b(warn\w*|hechcharik\w*|hecharik\w*|jagrat\w*|careful|danger)\b/.test(low) || /jagrat|warn/i.test(text); if (!a.target) return { err: "Point at whom? e.g. \"" + a.who + " point at C\"." }; }
    if (verb === "kick" && !a.target) a.target = null;
    if (verb === "turn" && !a.target) {
      if (/\b(left|edam\w*|yedam\w*)\b/.test(low)) a.deg = 90; else if (/\b(right|kudi\w*)\b/.test(low)) a.deg = -90; else if (/\b(around|back|venak\w*|venukk?\w*)\b/.test(low)) a.deg = 180;
      else return { err: "Turn to whom? e.g. \"" + a.who + " turn to B\" (or turn left / right / around)." };
    }
    if ((verb === "walk" || verb === "run") && n) a.steps = Math.max(1, Math.min(20, Math.round(n)));
    if ((verb === "walk" || verb === "run") && !a.target && !a.steps) a.steps = verb === "run" ? 6 : 3;
    if (verb === "say" && !text) return { err: "Say what? Put the words in quotes: " + a.who + ' say "hello"' };
    return { a: a };
  }
  function parse(text) {
    var out = [];
    String(text || "").split(/\r?\n/).forEach(function (raw, i) {
      var src = raw.trim(); if (!src || /^(#|\/\/)/.test(src)) return;
      var body = src.replace(/^(together|kalisi|okesari|okkasari)\s*:\s*/i, ""), parts = body.split(/\s*(?:&|\+|;|\bkalisi\b)\s*/i).filter(Boolean);
      var ln = { n: i + 1, src: src, acts: [], err: "" };
      parts.forEach(function (p) { var r = part(p); if (r.err) ln.err = ln.err || r.err; else ln.acts.push(r.a); });
      // two actions for one person on one line would fight: keep the first
      var seen = {}; ln.acts = ln.acts.filter(function (a) { if (!a.who) return true; if (seen[a.who]) return false; seen[a.who] = 1; return true; });
      out.push(ln);
    });
    return out;
  }

  var SAMPLE = {
    en: 'A turn to B\nB turn to C\nC turn to A\nD point at C warning "Jagratha!"\nA walk to B\ntogether: C run to D & B sit\nC kick D\nB stand\nA walk 3 steps\nD wave at A "Bye!"',
    te: 'A B vaipu thirugu\nB C vaipu thirugu\nC A vaipu thirugu\nD C vaipu finger chupinchi warning ivvu "jagratha!"\nA B daggaraki nadu\nC D daggaraki parigettu & B kurcho\nC D ni thannu\nB lechi nilabadu\nA 3 adugulu nadu\nD A ki cheyyi oopu "bye"'
  };

  /* ---------------- screen ---------------- */
  var st = { mod: null, api: null, loading: null, open: false, src: null, prog: [] };
  function css() {
    if ($("mm127css")) return;
    var s = document.createElement("style"); s.id = "mm127css";
    s.textContent = [
      "#mm127{position:fixed;inset:0;z-index:2147483000;background:#0b0b0d;color:#fff;display:flex;flex-direction:column;font:14px/1.35 system-ui,sans-serif}",
      "#mm127[hidden]{display:none}",
      "body.x-rot #mm127{inset:auto;top:0;left:0;width:100vh;width:100dvh;height:100vw;transform-origin:top left;transform:rotate(90deg) translateY(-100%)}",
      "#mm127.mm127land{flex-direction:row}",
      ".mm127view{position:relative;flex:1 1 58%;min-height:0;min-width:0;background:#9fc4e8;overflow:hidden}",
      ".mm127view canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}",
      ".mm127ov{position:absolute;inset:0;pointer-events:none;overflow:hidden}",
      ".mm127tag{position:absolute;left:0;top:0;display:flex;flex-direction:column;align-items:center;will-change:transform}",
      ".mm127tag>b{display:block;transform:translate(-50%,-100%);min-width:22px;height:22px;line-height:22px;border-radius:11px;text-align:center;font:800 13px/22px system-ui,sans-serif;color:#fff;box-shadow:0 1px 3px rgba(0,0,0,.5);border:2px solid #fff;position:absolute;left:0;top:0}",
      ".mm127bub{position:absolute;left:0;top:-30px;transform:translate(-50%,-100%);background:#fff;color:#111;border-radius:12px;padding:5px 10px;font:700 14px/1.2 system-ui,'Noto Sans Telugu',sans-serif;white-space:nowrap;max-width:60vw;overflow:hidden;text-overflow:ellipsis;box-shadow:0 2px 6px rgba(0,0,0,.35)}",
      ".mm127bub::after{content:'';position:absolute;left:50%;bottom:-6px;margin-left:-6px;border:6px solid transparent;border-top-color:#fff;border-bottom:0}",
      ".mm127ctl{position:absolute;left:8px;bottom:8px;display:flex;align-items:center;gap:6px;z-index:2;pointer-events:auto;background:rgba(0,0,0,.55);border-radius:10px;padding:4px 6px;max-width:calc(100% - 16px)}",
      ".mm127ctl button{width:36px;height:32px;min-width:36px;padding:0;border:0;border-radius:8px;background:#2c2c2e;color:#fff;font:700 15px/32px system-ui,sans-serif;cursor:pointer}",
      ".mm127ctl button#mm127pp{background:#fff;color:#000}",
      ".mm127ctl button:focus-visible{outline:3px solid #0a84ff}",
      "#mm127st{font-size:12px;color:#e5e5ea;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:52vw}",
      ".mm127side{flex:1 1 42%;min-height:0;min-width:0;display:flex;flex-direction:column;gap:6px;padding:8px;box-sizing:border-box;overflow:auto;border-top:1px solid #2c2c2e}",
      "#mm127.mm127land .mm127side{flex:0 0 40%;border-top:0;border-left:1px solid #2c2c2e}",
      ".mm127hd{display:flex;align-items:center;gap:8px}.mm127hd h2{flex:1;margin:0;font-size:16px}",
      ".mm127hd button,.mm127row button{border:0;border-radius:8px;background:#2c2c2e;color:#fff;padding:6px 10px;font:600 13px system-ui,sans-serif;cursor:pointer;min-height:32px}",
      "#mm127x{width:34px;height:34px;padding:0;font-size:18px}",
      "#mm127txt{flex:1 1 auto;min-height:7.5em;width:100%;box-sizing:border-box;resize:none;background:#1c1c1e;color:#fff;border:1px solid #3a3a3c;border-radius:10px;padding:8px;font:14px/1.45 ui-monospace,Menlo,monospace,'Noto Sans Telugu'}",
      ".mm127row{display:flex;flex-wrap:wrap;gap:6px}",
      "#mm127err{margin:0;padding:0;list-style:none;font-size:13px}",
      "#mm127err li{color:#ff6961;background:#3a1715;border-radius:8px;padding:5px 8px;margin:3px 0}",
      "#mm127err li.mm127cur{color:#000;background:#ffd60a}",
      ".mm127help{font-size:12px;color:#aeaeb2;margin:0}",
      "#mm127open{white-space:nowrap}"].join("\n");
    document.head.appendChild(s);
  }
  function build() {
    if ($("mm127")) return $("mm127");
    css();
    var d = document.createElement("div"); d.id = "mm127"; d.hidden = true; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", "3D Scene Script");
    d.innerHTML = '<div class="mm127view" id="mm127view"><canvas id="mm127cv" aria-label="3D scene"></canvas><div class="mm127ov" id="mm127ov"></div>' +
      '<div class="mm127ctl" id="mm127ctl"><button type="button" id="mm127pp" aria-label="Play" title="Play / Pause" aria-pressed="false">▶</button>' +
      '<button type="button" id="mm127rep" aria-label="Replay" title="Replay">⟲</button><button type="button" id="mm127stop" aria-label="Stop" title="Stop">■</button><span id="mm127st">Loading 3D people…</span></div></div>' +
      '<div class="mm127side"><div class="mm127hd"><h2>🎭 3D Scene Script</h2><button type="button" id="mm127x" class="mm125x" aria-label="Close" title="Close">✕</button></div>' +
      '<textarea id="mm127txt" spellcheck="false" aria-label="Scene script, one action per line"></textarea>' +
      '<ul id="mm127err" aria-live="polite"></ul>' +
      '<div class="mm127row"><button type="button" id="mm127en">Sample (English)</button><button type="button" id="mm127te">Sample (Telugu)</button><button type="button" id="mm127clr">Clear</button></div>' +
      '<p class="mm127help">One action per line. ' + esc(HELP) + '</p></div>';
    document.body.appendChild(d);
    var t = $("mm127txt"); var saved = null; try { saved = localStorage.getItem("mm-v127-script"); } catch (e) {}
    t.value = saved || SAMPLE.en;
    t.addEventListener("input", function () { try { localStorage.setItem("mm-v127-script", t.value); } catch (e) {} showErrs(parse(t.value), -1); });
    $("mm127pp").addEventListener("click", toggle);
    $("mm127rep").addEventListener("click", replay);
    $("mm127stop").addEventListener("click", stop);
    $("mm127x").addEventListener("click", close);
    $("mm127en").addEventListener("click", function () { setText(SAMPLE.en); });
    $("mm127te").addEventListener("click", function () { setText(SAMPLE.te); });
    $("mm127clr").addEventListener("click", function () { setText(""); });
    document.addEventListener("keydown", function (e) { if (st.open && e.key === "Escape") { e.stopPropagation(); close(); } }, true);
    window.addEventListener("resize", layout);
    return d;
  }
  function setText(v) { var t = $("mm127txt"); t.value = v; try { localStorage.setItem("mm-v127-script", v); } catch (e) {} stop(); showErrs(parse(v), -1); }
  function layout() {
    var d = $("mm127"); if (!d) return;
    var rot = document.body.classList.contains("x-rot"), w = rot ? innerHeight : innerWidth, h = rot ? innerWidth : innerHeight;
    d.classList.toggle("mm127land", w > h * 1.05);
    if (st.api) st.api.render();
  }
  function status(m) { var s = $("mm127st"); if (s) s.textContent = m; }
  function showErrs(prog, cur) {
    var ul = $("mm127err"); if (!ul) return;
    ul.innerHTML = prog.filter(function (l) { return l.err; }).map(function (l) { return '<li data-n="' + l.n + '">Line ' + l.n + ': “' + esc(l.src) + '” — ' + esc(l.err) + "</li>"; }).join("");
  }
  function ppBtn() { var b = $("mm127pp"), p = !!(st.api && st.api.playing()); if (!b) return; b.textContent = p ? "❚❚" : "▶"; b.setAttribute("aria-label", p ? "Pause" : "Play"); b.setAttribute("aria-pressed", String(p)); }
  function fresh() {
    var src = $("mm127txt").value;
    if (src === st.src && st.prog.length) return st.prog;
    st.src = src; st.prog = parse(src); showErrs(st.prog, -1);
    st.api.load(st.prog.filter(function (l) { return l.acts.length; }));
    return st.prog;
  }
  function toggle() {
    if (!st.api) return;
    if (st.api.playing()) { st.api.pause(); status("Paused"); }
    else { var changed = $("mm127txt").value !== st.src; fresh(); if (changed) st.api.stop(); st.api.play(); }
    ppBtn();
  }
  function replay() { if (!st.api) return; fresh(); st.api.stop(); st.api.play(); ppBtn(); }
  function stop() { if (!st.api) return; st.api.pause(); st.api.stop(); status("Stopped · press ▶"); ppBtn(); }
  // the 3D files are big and on demand (not in sw.js's install list): keep them in the app cache once loaded (offline next time)
  var FILES = ["3d/scene3d.js", "3d/three.module.min.js", "3d/GLTFLoader.min.js", "3d/SkeletonUtils.min.js", "3d/meshopt_decoder.module.js", "3d/body_m.glb", "3d/body_f.glb", "3d/anims.glb", "3d/scene_anims.glb"];
  function precache() { try { if (window.caches) caches.keys().then(function (k) { var c = k.filter(function (n) { return /^mm-v/.test(n); }).sort().pop(); if (c) caches.open(c).then(function (cc) { FILES.forEach(function (u) { cc.match(u).then(function (r) { if (!r) cc.add(u).catch(function () {}); }); }); }); }); } catch (e) {} }
  function loadMod() {
    if (st.loading) return st.loading;
    var imp = new Function("u", "return import(u)");
    st.loading = imp(new URL("3d/scene3d.js", location.href).href).then(function (m) {
      st.mod = m; return m.setup($("mm127cv"), $("mm127ov"));
    }).then(function (api) {
      st.api = api;
      api.on("line", function (i) { var good = st.prog.filter(function (l) { return l.acts.length; }), l = good[i]; if (l) status("Line " + l.n + ": " + l.src); });
      api.on("end", function () { api.pause(); status("Done · ⟲ to replay"); ppBtn(); });
      fresh(); api.show(st.open); status("Ready · press ▶"); ppBtn(); precache(); return api;
    }).catch(function (e) { st.loading = null; status("3D couldn't load: " + ((e && e.message) || e)); if (window.console) console.error(e); throw e; });
    return st.loading;
  }
  function open() {
    var d = build(); d.hidden = false; st.open = true; layout();
    showErrs(parse($("mm127txt").value), -1);
    try { if (window.HS && HS.S && HS.S.play && $("play")) $("play").click(); } catch (e) {}
    return loadMod().then(function (api) { api.show(true); layout(); return api; });
  }
  function close() { var d = $("mm127"); if (!d) return; if (st.api) { st.api.pause(); st.api.show(false); } ppBtn(); d.hidden = true; st.open = false; }

  /* ---------------- entry button in the rail's Scene group ---------------- */
  function mountBtn() {
    if ($("mm127open")) return;
    var v3 = $("v3row"), b = document.createElement("button");
    b.type = "button"; b.id = "mm127open"; b.className = "x-btn"; b.textContent = "🎭 3D Scene Script"; b.title = "Act out a script with 3D people (A turn to B, C kick D …)";
    b.setAttribute("data-g125", "scene");
    if (v3 && v3.parentNode) v3.parentNode.insertBefore(b, v3); else (document.querySelector(".x-right") || document.body).appendChild(b);
    b.addEventListener("click", open);
    try { var M = window.MM125; if (M && M.GROUPS) { M.GROUPS.forEach(function (g) { if (g.k === "scene" && g.sel.indexOf("#mm127open") < 0) g.sel.push("#mm127open"); }); var c = M.rail && M.rail().cur; if (c) M.setGroup(c, false); } } catch (e) {}
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mountBtn); else mountBtn();
  setTimeout(mountBtn, 800);

  window.MM127 = { VERSION: VERSION, parse: parse, SAMPLE: SAMPLE, HELP: HELP, open: open, close: close, toggle: toggle, replay: replay, stop: stop,
    api: function () { return st.api; }, isOpen: function () { return st.open; } };
})();
