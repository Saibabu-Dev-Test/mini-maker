/* Mini Maker v126 (window.MM126, loaded after v125.js) — owner 2026-12-24:
   1 the saree BLOUSE in its own, traditional contrasting colour (Sita pink saree + maroon blouse, Kaikeyi teal + purple,
     Draupadi red + green, Kunti white + deep rose), short sleeves with a zari edge, a zari line at the blouse hem; 3D + 2D
   2 front PLEATS on the saree (waist to hem, fanning out) and a gold ZARI border at the hem; 3D + 2D
   3 (storyfile.js) a Telugu name of a known character maps to that character (సీత → Sita, not "Seeta")
   + (owner "changes kuda cheyyochu face body dress saree etc all edits") the Characters editor has a Saree group:
     saree colour, blouse colour, pallu on / off + colour, pleats on / off, zari colour (index.html #psaree)
   One look → one picture: sareeOf(o) is read by the 2D drawer (index.html drawPerson hooks), the 3D dress
   (3d/mm3d.js uniforms uZr / uZrY + v123 e_pallu) and the editor, so preview = export and edits save with the project. */
(function () {
  "use strict";
  var GOLD = "#d4a017";
  var st = { d2: { skirt: 0, torso: 0, sleeve: 0 }, d3: { parts: 0, dress: 0, pleatsOn: 0 }, err: null };
  function shade(hex, k) { var m = /^#?([0-9a-f]{6})$/i.exec(String(hex || "")); if (!m) return hex; var v = parseInt(m[1], 16), r = Math.min(255, Math.round(((v >> 16) & 255) * k)), g = Math.min(255, Math.round(((v >> 8) & 255) * k)), b = Math.min(255, Math.round((v & 255) * k)); return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1); }
  function lum(hex) { var m = /^#?([0-9a-f]{6})$/i.exec(String(hex || "")); if (!m) return 0.5; var v = parseInt(m[1], 16); return (0.2126 * ((v >> 16) & 255) + 0.7152 * ((v >> 8) & 255) + 0.0722 * (v & 255)) / 255; }
  var off = function (v) { return v === "off" || v === false; };

  // what the saree wears; null when the look is not a saree (or a hero suit / pro outfit covers it)
  function sareeOf(o) {
    if (!o || o.top !== "saree" || o.suit || o.outfit) return null;
    var e = o.epic || {}, sc = o.topCol || "#d81b60";
    return {
      saree: sc,
      blouse: o.blouseCol || e.blouse || (o.epic ? (lum(sc) > 0.75 ? "#8e1b3a" : "#7b1020") : null), // a plain (non-epic) saree has no blouse colour until one is picked
      pallu: off(o.pallu) ? false : !!(o.epic || o.pallu),
      palluCol: o.palluCol || e.pallu || shade(sc, 0.7),
      pleats: !off(o.pleats),
      zari: o.zariCol || e.zari || GOLD
    };
  }
  // the editor's buttons: which one shows as chosen
  function pressed(o, k, v) {
    var S = sareeOf(o); if (!S) return null;
    if (k === "pallu") return (S.pallu ? "on" : "off") === v;
    if (k === "pleats") return (S.pleats ? "on" : "off") === v;
    if (k === "blouseCol") return S.blouse === v;
    if (k === "palluCol") return S.palluCol === v;
    if (k === "zariCol") return S.zari === v;
    return null;
  }
  // the 2D drawer's own saree pieces are replaced when the look says what it wears (epic women, or any edited saree)
  function owns(o) { var S = sareeOf(o); return !!S && (!!S.blouse || o.pallu != null || !!o.epic); }

  /* ---------------------------------------------------------------- 2D (index.html drawPerson hooks) */
  function P(c, p, col) { c.beginPath(); c.moveTo(p[0], p[1]); for (var k = 2; k < p.length; k += 2) c.lineTo(p[k], p[k + 1]); c.closePath(); c.fillStyle = col; c.fill(); }
  function L(c, a, b, x, y, w, col) { c.beginPath(); c.moveTo(a, b); c.lineTo(x, y); c.lineWidth = w; c.strokeStyle = col; c.stroke(); }
  // after the saree skirt: front pleats (fanning from the waist to the hem) + the zari border at the hem
  function skirt2d(c, o, G) {
    var S = sareeOf(o); if (!S) return false;
    try {
      st.d2.skirt++; c.save(); c.lineCap = "butt";
      var x = G.x, hip = G.hip, an = G.ankle, hw = G.hw, h = G.h, bx = x + (G.hm || 0) * 1.3, y0 = hip + h * 0.005, y1 = an - h * 0.012;
      if (S.pleats && !G.back) {
        var N = G.side ? 4 : 7, tA = G.side ? [x + hw * 0.35, x + hw * 0.95] : [x - hw * 0.32, x + hw * 0.32], bA = G.side ? [bx + hw * 0.55, bx + hw * 1.38] : [bx - hw * 0.82, bx + hw * 0.82];
        var dk = shade(S.saree, 0.78), lt = shade(S.saree, 1.12), ln = "rgba(0,0,0,0.28)";
        for (var i = 0; i < N; i++) {
          var u0 = i / N, u1 = (i + 1) / N, xa = tA[0] + (tA[1] - tA[0]) * u0, xb = tA[0] + (tA[1] - tA[0]) * u1, xc = bA[0] + (bA[1] - bA[0]) * u1, xd = bA[0] + (bA[1] - bA[0]) * u0;
          P(c, [xa, y0, xb, y0, xc, y1, xd, y1], i % 2 ? dk : lt);
          L(c, xa, y0, xd, y1, Math.max(0.6, h * 0.0025), ln);
        }
        L(c, tA[1], y0, bA[1], y1, Math.max(0.6, h * 0.0025), ln);
        L(c, tA[0] - hw * 0.05, y0, tA[1] + hw * 0.05, y0, h * 0.008, shade(S.saree, 0.7)); // the tuck at the waist
        // the zari of the pleats' own border, fanned at their foot
        L(c, bA[0], y1 - h * 0.006, bA[1], y1 - h * 0.006, h * 0.012, S.zari);
      }
      // the hem border: a wide zari band right round the hem, a thin dark line above it
      var w0 = hw * 1.4, wb = G.side ? w0 : w0;
      P(c, [bx - wb * 0.985, an - h * 0.034, bx + wb * 0.985, an - h * 0.034, bx + wb, an, bx - wb, an], S.zari);
      L(c, bx - wb * 0.98, an - h * 0.034, bx + wb * 0.98, an - h * 0.034, Math.max(0.6, h * 0.003), shade(S.zari, 0.6));
      L(c, bx - wb * 0.99, an - h * 0.017, bx + wb * 0.99, an - h * 0.017, Math.max(0.6, h * 0.0035), shade(S.zari, 0.75));
      c.restore(); return true;
    } catch (er) { st.err = String(er && er.message || er); try { c.restore(); } catch (x2) {} return false; }
  }
  // after the torso: the blouse (upper torso, short sleeves come from sleeveCol) + the pallu over it
  // (from her right hip across the chest, over her LEFT shoulder, like the 3D e_pallu; front view: screen left = her right)
  function torso2d(c, o, G) {
    var S = sareeOf(o); if (!S || !owns(o)) return false;
    try {
      st.d2.torso++; c.save(); c.lineCap = "round";
      var x = G.x, sy = G.sy, hip = G.hip, sw = G.sw, hw = G.hw, h = G.h, by = sy + (hip - sy) * 0.52, bwx = sw / 2 + (hw - sw / 2) * 0.52;
      if (S.blouse) {
        P(c, [x - sw / 2, sy, x + sw / 2, sy, x + bwx, by, x - bwx, by], S.blouse);
        if (!G.back && !G.side) { c.beginPath(); c.arc(x, sy, sw * 0.17, 0, Math.PI); c.fillStyle = G.skin; c.fill(); c.beginPath(); c.arc(x, sy, sw * 0.17, 0, Math.PI); c.lineWidth = h * 0.004; c.strokeStyle = S.zari; c.stroke(); }
        L(c, x - bwx, by, x + bwx, by, h * 0.007, S.zari); // zari at the blouse hem
      }
      if (S.pallu) {
        var pc = S.palluCol, zw = Math.max(0.8, h * 0.0045);
        if (G.back) { // the pallu falls down her back from the left shoulder (screen left from behind)
          var pa = [x - sw * 0.42, sy - h * 0.004, x - sw * 0.02, sy - h * 0.004, x + hw * 0.15, hip + (G.ankle - hip) * 0.32, x - hw * 0.95, hip + (G.ankle - hip) * 0.36];
          P(c, pa, pc); L(c, pa[0], pa[1], pa[6], pa[7], zw, S.zari); L(c, pa[2], pa[3], pa[4], pa[5], zw, S.zari); L(c, pa[6], pa[7], pa[4], pa[5], h * 0.012, S.zari);
        } else if (G.side) { // across the chest to the shoulder, then down the back
          var ps = [x + sw * 0.55, hip + h * 0.01, x + sw * 0.15, hip + h * 0.02, x - sw * 0.25, sy - h * 0.005, x + sw * 0.25, sy - h * 0.005];
          P(c, ps, pc); L(c, ps[0], ps[1], ps[6], ps[7], zw, S.zari); L(c, ps[2], ps[3], ps[4], ps[5], zw, S.zari);
          var pb = [x - sw * 0.25, sy, x - sw * 0.55, sy + h * 0.02, x - sw * 0.75, hip + (G.ankle - hip) * 0.3, x - sw * 0.35, hip + (G.ankle - hip) * 0.3];
          P(c, pb, shade(pc, 0.85)); L(c, pb[4], pb[5], pb[6], pb[7], h * 0.01, S.zari);
        } else {
          var pf = [x - hw * 1.08, hip + h * 0.02, x - hw * 0.15, hip + h * 0.03, x + sw * 0.5, sy + h * 0.012, x + sw * 0.12, sy - h * 0.004];
          P(c, pf, pc); L(c, pf[0], pf[1], pf[6], pf[7], zw, S.zari); L(c, pf[2], pf[3], pf[4], pf[5], zw, S.zari);
          P(c, [x + sw * 0.12, sy - h * 0.004, x + sw * 0.5, sy + h * 0.012, x + sw * 0.47, sy - h * 0.012, x + sw * 0.2, sy - h * 0.014], shade(pc, 0.85)); // over the shoulder
        }
      }
      c.restore(); return true;
    } catch (er) { st.err = String(er && er.message || er); try { c.restore(); } catch (x2) {} return false; }
  }
  // the blouse sleeve colour (null = the drawer's own) and its zari edge at the sleeve end
  function sleeveCol(o) { var S = sareeOf(o); return S && S.blouse ? S.blouse : null; }
  function sleeveEdge(c, o, x0, y0, x1, y1, w) { var S = sareeOf(o); if (!S || !S.blouse) return; try { st.d2.sleeve++; var dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l; c.save(); c.lineCap = "butt"; L(c, x1 - ux * w * 0.3, y1 - uy * w * 0.3, x1 + ux * w * 0.05, y1 + uy * w * 0.05, w * 1.2, S.zari); c.restore(); } catch (er) { st.err = String(er && er.message || er); } }

  /* ---------------------------------------------------------------- 3D (wraps window.MM3D123, called from 3d/mm3d.js) */
  var BY = 0.655, BW = 0.006; // blouse hem height (share of the body height) + half width of its zari line (body shader)
  function wrap3d() {
    var M = window.MM3D123; if (!M || M.__v126) return !!M; M.__v126 = 1;
    var parts0 = M.parts, dress0 = M.dress;
    M.parts = function (K) {
      parts0.apply(this, arguments);
      try {
        var T = K.THREE, A = K.A, SK = A.skirt; if (!SK || !SK.mesh) return;
        var X = A.e126 = { pleat: new T.MeshStandardMaterial({ color: 0xd81b60, roughness: 0.78, side: T.DoubleSide, flatShading: true }), zari: new T.MeshStandardMaterial({ color: GOLD, roughness: 0.35, metalness: 0.7 }) };
        var m = SK.mesh, cx = m.position.x, cz = m.position.z, sx = m.scale.x, sz = m.scale.z, wy = SK.wy, Ls = wy - SK.ankle;
        var rad = function (t) { return 1 + 0.75 * t; }; // the skirt cone: radius 1 at the waist → 1.75 at the hem (CylinderGeometry(1, 1.75))
        var at = function (t, th, out) { var r = rad(t); return [cx + (sx * r + out) * Math.sin(th), wy - t * Ls, cz + (sz * r + out) * Math.cos(th)]; };
        K.part("e126_pleats", "pelvis", function (o) { // front pleats: an accordion panel on the front of the skirt, gathered at the waist, fanned at the hem
          var R = 14, N = 10, pos = [], idx = [], foot = [];
          for (var j = 0; j <= R; j++) {
            var t = 0.03 + 0.95 * j / R, half = 0.17 + 0.17 * t, dep = 0.006 + 0.02 * t;
            for (var i = 0; i <= 2 * N; i++) { var th = -half + 2 * half * i / (2 * N), p = at(t, th, 0.004 + (i % 2 ? dep : 0)); pos.push(p[0], p[1], p[2]); if (j === R) foot.push(new T.Vector3(p[0], p[1] + 0.004, p[2] + 0.002)); }
          }
          var C = 2 * N + 1; for (j = 0; j < R; j++) for (i = 0; i < 2 * N; i++) { var a = j * C + i; idx.push(a, a + C, a + 1, a + 1, a + C, a + C + 1); }
          var gm = new T.BufferGeometry(); gm.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); gm.setIndex(idx); gm.computeVertexNormals();
          o.add(new T.Mesh(gm, X.pleat));
          o.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(foot), 60, 0.011, 5, false), X.zari)); // the pleats' own zari at their foot
          var tk = []; for (i = 0; i <= 12; i++) { var p2 = at(0.03, -0.19 + 0.38 * i / 12, 0.012); tk.push(new T.Vector3(p2[0], p2[1], p2[2])); }
          o.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(tk), 24, 0.008, 5, false), X.pleat)); // the tuck at the waist
        });
        K.part("e126_hem", "pelvis", function (o) { // the zari border right round the saree's hem (two bands)
          [[0.985, 0.014], [0.94, 0.007]].forEach(function (q) {
            var pts = []; for (var i = 0; i < 48; i++) { var th = i / 48 * Math.PI * 2, p = at(q[0], th, 0.006); pts.push(new T.Vector3(p[0], p[1], p[2])); }
            o.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), 96, q[1], 5, true), X.zari));
          });
        });
        st.d3.parts++;
      } catch (er) { st.err = String(er && er.message || er); }
    };
    M.dress = function (P, o, it, hexC, skin) {
      dress0.apply(this, arguments);
      try {
        st.d3.dress++;
        var S = sareeOf(o), FM = o.mask === "full", X = it.acc && it.acc.e126;
        if (P.e126_pleats) P.e126_pleats.visible = !!S && S.pleats;
        if (P.e126_hem) P.e126_hem.visible = !!S;
        if (S && X) { X.pleat.color.copy(hexC(S.saree, "#d81b60")).multiplyScalar(0.96); X.zari.color.copy(hexC(S.zari, GOLD)); if (S.pleats) st.d3.pleatsOn++; }
        var B = S && S.blouse ? hexC(S.blouse, "#7b1020") : null, sc = S ? hexC(S.saree, "#d81b60") : null, Z = S ? hexC(S.zari, GOLD) : null;
        (it.mats && it.mats.body || []).forEach(function (m) {
          var U = m.userData.U; if (!U || !U.uZr) return;
          if (B) {
            U.uG.value[1].set(B.r, B.g, B.b, 1); U.uG.value[2].set(B.r, B.g, B.b, 1); // blouse: torso + short sleeves (the lower arm stays bare)
            U.uBand.value.set(sc.r, sc.g, sc.b, 1); U.uBandY.value.set(BY, 9, 0, 0); // the saree wraps the body below the blouse
            U.uZr.value.set(Z.r, Z.g, Z.b, 1); U.uZrY.value.set(BY, BW, 1, 0); // zari at the blouse hem + the sleeve ends
          } else U.uZr.value.set(1, 1, 1, 0);
          if (U.uLg) U.uLg.value.x = S ? 1 : 0; // v126 WIP 3: the legs stay inside the saree (owner "ala kanapadakunda undali leg bayatiki")
        });
      } catch (er) { st.err = String(er && er.message || er); }
    };
    return true;
  }
  if (!wrap3d()) { var tries = 0, iv = setInterval(function () { if (wrap3d() || ++tries > 100) clearInterval(iv); }, 100); }

  window.MM126 = { v: 126, sareeOf: sareeOf, pressed: pressed, owns: owns, skirt2d: skirt2d, torso2d: torso2d, sleeveCol: sleeveCol, sleeveEdge: sleeveEdge, shade: shade,
    SAREE: ["#d81b60", "#b71c1c", "#00897b", "#f5f5f5", "#ffb300", "#1565c0", "#6a1b9a", "#2e7d32"],
    BLOUSE: ["#7b1020", "#1b5e20", "#4a148c", "#8e1b3a", "#d4a017", "#0d47a1", "#e65100", "#fafafa"],
    PALLU: ["#ff8f00", "#ffb300", "#6a1b9a", "#f5f5f5", "#d81b60", "#b71c1c", "#00897b", "#1b5e20"],
    ZARI: ["#d4a017", "#c0c0c0", "#b87333", "#fafafa"], BY: BY,
    stat: function () { return JSON.parse(JSON.stringify(st)); } };
})();
