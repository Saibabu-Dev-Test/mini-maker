/* Mini Maker - paid features (v49)
   Free models stay free. Advanced models (body shapes, pro outfits) and export are paid by users through UPI.
   No server: the user pays by UPI, sends the transaction ID, the owner checks it in the bank app and makes an
   unlock code in the Owner panel. A code is an ECDSA P-256 signature made with the owner's private key (kept only
   on the owner's phone, never in this repo); the app checks it with the public key below, so nobody can make a
   fake code, and a code only works on the one device and item it was made for.
   Owner gets everything free: Google sign-in with OWNER_EMAIL (browser), or the owner key imported on his phone.
   TEST MODE: while UPI_ID is empty, the pay sheet shows "Test mode: unlock free" so everything can be tested. */
(function () {
  var CFG = {
    UPI_ID: "",                              // <- owner gives this after testing is final (e.g. name@okaxis)
    UPI_NAME: "Mini Maker",
    OWNER_EMAIL: "saibabu8870@gmail.com",
    GOOGLE_CLIENT_ID: "",                    // <- Google Cloud OAuth Web client ID, origin https://saibabu-dev-test.github.io
    OWNER_WHATSAPP: "",                      // optional, e.g. 919876543210: payment requests open WhatsApp to this number
    PUB: { kty: "EC", crv: "P-256", x: "Fn1x1YPsr9tFn2UxbDUF-pAZILR1kEYmOIkCSb5SGCM", y: "qo6-vbuz1O05eEFN5k-WlH45nTAsHR5GIO7rB8ywtDY" },
    ITEMS: {
      shapes: { name: "Body shapes (advanced models)", price: 150 },
      outfits: { name: "Pro outfits: Military, Police, Doctor, Chef, Suit", price: 300 },
      all: { name: "All advanced models", price: 300 }
    },
    EXPORT_PER_HOUR: 1000, EXPORT_MIN: 50, EXPORT_MAX_SEC: 3 * 3600
  };
  var LS = window.localStorage, enc = new TextEncoder(), subtle = window.crypto && window.crypto.subtle;
  function get(k, d) { try { var v = LS.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function put(k, v) { try { LS.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function b64u(buf) { var s = "", b = new Uint8Array(buf); for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function unb64u(s) { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; var r = atob(s), b = new Uint8Array(r.length); for (var i = 0; i < r.length; i++) b[i] = r.charCodeAt(i); return b; }
  function rid(n) { var a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", b = new Uint8Array(n), s = ""; crypto.getRandomValues(b); for (var i = 0; i < n; i++) s += a[b[i] % a.length]; return s; }
  function dev() { var d = get("mm-dev", ""); if (!d) { d = rid(8); put("mm-dev", d); } return d; }
  function test() { return !CFG.UPI_ID; }
  function msg(device, item) { return "MM1|" + device + "|" + item; }

  /* ---------- crypto ---------- */
  var pubKey = null;
  function pub() { return pubKey || (pubKey = subtle.importKey("jwk", CFG.PUB, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"])); }
  function verify(device, item, code) {
    code = String(code || "").trim().replace(/^MM-/, "").replace(/\s+/g, "");
    if (!subtle || code.length < 80) return Promise.resolve(false);
    var sig; try { sig = unb64u(code); } catch (e) { return Promise.resolve(false); }
    if (sig.length !== 64) return Promise.resolve(false);
    return pub().then(function (k) { return subtle.verify({ name: "ECDSA", hash: "SHA-256" }, k, sig, enc.encode(msg(device, item))); }).catch(function () { return false; });
  }
  function ownerPriv() {
    var t = get("mm-owner-key", ""); if (!t || t.indexOf("MMOWNER1.") !== 0) return Promise.resolve(null);
    var jwk; try { jwk = JSON.parse(new TextDecoder().decode(unb64u(t.slice(9)))); } catch (e) { return Promise.resolve(null); }
    return subtle.importKey("jwk", jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]).catch(function () { return null; });
  }
  function sign(device, item) {
    return ownerPriv().then(function (k) {
      if (!k) throw new Error("Owner key not imported");
      return subtle.sign({ name: "ECDSA", hash: "SHA-256" }, k, enc.encode(msg(device, item))).then(function (s) { return "MM-" + b64u(s); });
    });
  }

  /* ---------- owner ---------- */
  var owner = false, ownerHow = "";
  function checkOwnerKey() {
    return ownerPriv().then(function (k) {
      if (!k) return false;
      var ch = enc.encode("owner-check|" + Date.now());
      return subtle.sign({ name: "ECDSA", hash: "SHA-256" }, k, ch).then(function (s) { return pub().then(function (p) { return subtle.verify({ name: "ECDSA", hash: "SHA-256" }, p, s, ch); }); });
    }).catch(function () { return false; });
  }
  function jwtVerify(tok) {
    try {
      var p = tok.split("."), h = JSON.parse(new TextDecoder().decode(unb64u(p[0]))), c = JSON.parse(new TextDecoder().decode(unb64u(p[1])));
      if (!CFG.GOOGLE_CLIENT_ID || c.aud !== CFG.GOOGLE_CLIENT_ID) return Promise.resolve(false);
      if (c.iss !== "accounts.google.com" && c.iss !== "https://accounts.google.com") return Promise.resolve(false);
      if (!c.email_verified || String(c.email).toLowerCase() !== CFG.OWNER_EMAIL || c.exp * 1000 < Date.now()) return Promise.resolve(false);
      return fetch("https://www.googleapis.com/oauth2/v3/certs").then(function (r) { return r.json(); }).then(function (j) {
        var k = (j.keys || []).filter(function (x) { return x.kid === h.kid; })[0]; if (!k) return false;
        return subtle.importKey("jwk", k, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]).then(function (key) {
          return subtle.verify("RSASSA-PKCS1-v1_5", key, unb64u(p[2]), enc.encode(p[0] + "." + p[1]));
        });
      }).catch(function () { return false; });
    } catch (e) { return Promise.resolve(false); }
  }
  var ready = Promise.all([checkOwnerKey(), jwtVerify(get("mm-owner-jwt", ""))]).then(function (r) {
    owner = r[0] || r[1]; ownerHow = r[0] ? "owner key" : r[1] ? CFG.OWNER_EMAIL : ""; fire(); return owner;
  });
  function googleSignIn() {
    if (!CFG.GOOGLE_CLIENT_ID) { note("Google sign-in isn't set up yet (needs the Google Client ID). Use the owner key for now."); return; }
    var go = function () {
      google.accounts.id.initialize({ client_id: CFG.GOOGLE_CLIENT_ID, callback: function (r) {
        jwtVerify(r.credential).then(function (ok) {
          if (ok) { put("mm-owner-jwt", r.credential); owner = true; ownerHow = CFG.OWNER_EMAIL; fire(); note("Owner signed in. Everything is free."); render(); }
          else note("This Google account isn't the owner.");
        });
      } });
      google.accounts.id.prompt();
    };
    if (window.google && google.accounts) return go();
    var s = document.createElement("script"); s.src = "https://accounts.google.com/gsi/client"; s.onload = go; s.onerror = function () { note("Couldn't load Google sign-in"); }; document.head.appendChild(s);
  }

  /* ---------- unlocks ---------- */
  var subs = [];
  function fire() { subs.forEach(function (f) { try { f(); } catch (e) {} }); }
  function owned() { return get(test() ? "mm-unlock-test" : "mm-unlock", {}); }
  function has(item) {
    if (owner) return true;
    var o = owned(); return !!(o[item] || ((item === "shapes" || item === "outfits") && o.all));
  }
  function grant(item, code) { var k = test() ? "mm-unlock-test" : "mm-unlock", o = get(k, {}); o[item] = code || true; put(k, o); fire(); }
  function exportPrice(sec) { var m = Math.max(1, Math.ceil(Math.max(0, sec) / 60)); return Math.max(CFG.EXPORT_MIN, Math.ceil(m * CFG.EXPORT_PER_HOUR / 60)); }
  function fmtDur(sec) { var s = Math.ceil(sec), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + "h " : "") + (h || m ? m + "m " : "") + x + "s"; }

  /* ---------- sheet UI ---------- */
  var box = null, state = null;
  function el(h) { var d = document.createElement("div"); d.innerHTML = h; return d.firstElementChild; }
  function note(t) { var te = document.getElementById("toast"); if (te) te.style.zIndex = 10001; if (window.HS && window.HS.toast) window.HS.toast(t); else alert(t); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function open(st) { state = st; if (!box) { box = el('<div id="mmpay" style="position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center"></div>'); box.addEventListener("click", function (e) { if (e.target === box) close(false); }); document.body.appendChild(box); } box.hidden = false; box.style.display = "flex"; render(); }
  function close(ok) { if (box) { box.hidden = true; box.style.display = "none"; } var s = state; state = null; if (s && s.done) s.done(!!ok); }
  function card(inner) { return '<div style="background:#fff;color:#111;width:100%;max-width:520px;max-height:92vh;overflow:auto;border-radius:18px 18px 0 0;padding:18px 16px 22px;font:15px/1.4 system-ui,sans-serif">' + inner + "</div>"; }
  var row = function (h) { return '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:10px">' + h + "</div>"; };
  var inp = function (id, ph) { return '<input id="' + id + '" placeholder="' + ph + '" style="flex:1;min-width:0;padding:10px;border:1px solid #ccc;border-radius:10px;font:inherit" />'; };
  var B = function (id, t, go) { return '<button type="button" class="x-btn x-btn--small' + (go ? " x-btn--go" : "") + '" id="' + id + '">' + t + "</button>"; };
  function render() {
    if (!box || !state) return;
    if (state.mode === "owner") return renderOwner();
    var s = state, upi = CFG.UPI_ID, h = '<h3 style="margin:0 0 4px">' + esc(s.title) + '</h3><p style="margin:0;font-size:28px;font-weight:700">₹' + s.amount + "</p>";
    h += '<p style="margin:6px 0 0;color:#555">' + esc(s.sub || "") + "</p>";
    h += '<p style="margin:10px 0 0;color:#555;font-size:13px">Device: <b>' + dev() + "</b>" + (s.order ? " · Order: <b>" + s.order + "</b>" : "") + "</p>";
    if (upi) {
      h += '<p style="margin:12px 0 0"><b>1.</b> Pay ₹' + s.amount + " by UPI</p>" + row(B("mmupi", "Pay ₹" + s.amount + " with UPI app", true) + '<span style="font-size:13px;color:#555">UPI ID: ' + esc(upi) + "</span>");
      h += '<p style="margin:12px 0 0"><b>2.</b> Send the UPI transaction ID (12 digits)</p>' + row(inp("mmutr", "UPI transaction ID") + B("mmsend", "Send"));
      h += '<p style="margin:12px 0 0"><b>3.</b> Paste the unlock code you get back</p>';
    } else {
      h += '<p style="margin:12px 0 0;padding:8px 10px;background:#fff6d6;border-radius:10px;font-size:13px">Test mode: UPI ID not set yet, so payments are off.</p>';
      h += row(B("mmtest", "Test mode: unlock free", true));
      h += '<p style="margin:12px 0 0;font-size:13px;color:#555">Or test an unlock code from the Owner panel:</p>';
    }
    h += row(inp("mmcode", "Unlock code (MM-…)") + B("mmok", "Unlock"));
    h += row(B("mmclose", "Cancel") + B("mmowner", owner ? "Owner panel" : "I'm the owner"));
    box.innerHTML = card(h);
    var $ = function (i) { return document.getElementById(i); };
    $("mmclose").onclick = function () { close(false); };
    $("mmowner").onclick = function () { state = { mode: "owner", back: s }; render(); };
    if ($("mmtest")) $("mmtest").onclick = function () { s.grant(); close(true); };
    if ($("mmupi")) $("mmupi").onclick = function () {
      location.href = "upi://pay?pa=" + encodeURIComponent(upi) + "&pn=" + encodeURIComponent(CFG.UPI_NAME) + "&am=" + s.amount + ".00&cu=INR&tn=" + encodeURIComponent("MiniMaker " + dev() + " " + (s.order || s.item));
    };
    if ($("mmsend")) $("mmsend").onclick = function () {
      var utr = $("mmutr").value.trim(); if (!/^\d{12}$/.test(utr)) { note("Enter the 12-digit UPI transaction ID"); return; }
      var t = "Mini Maker payment\nItem: " + s.title + "\nAmount: ₹" + s.amount + "\nDevice: " + dev() + "\nUnlock: " + s.item + "\nUPI transaction ID: " + utr;
      if (CFG.OWNER_WHATSAPP) location.href = "https://wa.me/" + CFG.OWNER_WHATSAPP + "?text=" + encodeURIComponent(t);
      else if (navigator.share) navigator.share({ text: t }).catch(function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { note("Copied. Send it to the Mini Maker owner."); });
    };
    $("mmok").onclick = function () {
      verify(dev(), s.item, $("mmcode").value).then(function (ok) { if (ok) { s.grant($("mmcode").value.trim()); note("Unlocked"); close(true); } else note("This code doesn't match this device and item"); });
    };
  }
  function renderOwner() {
    var back = state.back, h = '<h3 style="margin:0 0 6px">Owner panel</h3>';
    if (!owner) {
      h += '<p style="margin:0;color:#555">Sign in as ' + esc(CFG.OWNER_EMAIL) + ", or import the owner key on your phone (one time).</p>";
      h += row(B("mmg", "Sign in with Google", true));
      h += row(inp("mmkey", "Owner key (MMOWNER1.…)") + B("mmimp", "Import"));
      h += row(B("mmback", "Back"));
    } else {
      h += '<p style="margin:0;color:#2e7d32">Owner (' + esc(ownerHow) + "): all models and exports are free on this device.</p>";
      h += '<p style="margin:12px 0 0"><b>Make an unlock code</b> after you see the money in your bank app</p>';
      h += row(inp("mmdev", "Customer device") ) + row('<select id="mmitem" style="padding:9px;border-radius:10px;border:1px solid #ccc;font:inherit"><option value="shapes">Body shapes ₹' + CFG.ITEMS.shapes.price + '</option><option value="outfits">Pro outfits ₹' + CFG.ITEMS.outfits.price + '</option><option value="all">All advanced ₹' + CFG.ITEMS.all.price + '</option><option value="exp">Export (order)</option></select>' + inp("mmord", "Export unlock, e.g. exp:5:AB12CD"));
      h += row(B("mmgen", "Make code", true)) + '<textarea id="mmout" readonly style="width:100%;margin-top:8px;min-height:70px;border-radius:10px;border:1px solid #ccc;font:12px monospace;padding:8px"></textarea>';
      h += row(B("mmcopy", "Copy / Share") + (back ? B("mmback", "Back") : B("mmclose2", "Close")) + (get("mm-owner-jwt", "") ? B("mmout2", "Sign out Google") : ""));
    }
    box.innerHTML = card(h);
    var $ = function (i) { return document.getElementById(i); };
    if ($("mmback")) $("mmback").onclick = function () { if (back) { state = back; render(); } else close(false); };
    if ($("mmclose2")) $("mmclose2").onclick = function () { close(false); };
    if ($("mmg")) $("mmg").onclick = googleSignIn;
    if ($("mmimp")) $("mmimp").onclick = function () {
      put("mm-owner-key", $("mmkey").value.trim());
      checkOwnerKey().then(function (ok) { if (ok) { owner = true; ownerHow = "owner key"; fire(); note("Owner key imported. Everything is free."); if (back && back.done) { close(true); } else render(); } else { LS.removeItem("mm-owner-key"); note("That isn't the owner key"); } });
    };
    if ($("mmout2")) $("mmout2").onclick = function () { LS.removeItem("mm-owner-jwt"); location.reload(); };
    if ($("mmgen")) $("mmgen").onclick = function () {
      var d = $("mmdev").value.trim().toUpperCase(), it = $("mmitem").value; if (it === "exp") it = $("mmord").value.trim();
      if (!/^[A-Z0-9]{8}$/.test(d)) { note("Device is 8 letters/numbers"); return; }
      if (!/^(shapes|outfits|all|exp:\d+:[A-Z0-9]{6})$/.test(it)) { note("Export unlock looks like exp:5:AB12CD"); return; }
      sign(d, it).then(function (c) { $("mmout").value = c; }).catch(function (e) { note(e.message || "Couldn't sign. Import the owner key on this phone first."); });
    };
    if ($("mmcopy")) $("mmcopy").onclick = function () { var c = $("mmout").value; if (!c) return; if (navigator.share) navigator.share({ text: "Mini Maker unlock code:\n" + c }).catch(function () {}); else if (navigator.clipboard) navigator.clipboard.writeText(c).then(function () { note("Copied"); }); };
    if (back && back.order && $("mmord")) { $("mmord").value = back.item; $("mmdev").value = dev(); }
  }

  /* ---------- public ---------- */
  function need(item, cb) {
    ready.then(function () {
      if (has(item)) return cb && cb(true);
      var I = CFG.ITEMS[item];
      open({ item: item, title: I.name, amount: I.price, sub: "Pay once, keep it on this phone.", grant: function (c) { grant(item, c); }, done: function (ok) { if (ok && cb) cb(true); } });
    });
  }
  function needExport(sec, cb) {
    ready.then(function () {
      if (owner) return cb(true);
      if (sec > CFG.EXPORT_MAX_SEC) { note("Max export length is 3 hours"); return; }
      var mins = Math.max(1, Math.ceil(sec / 60)), amt = exportPrice(sec), pend = get("mm-exp-pend", null), used = get("mm-exp-used", []);
      if (!pend || pend.mins < mins || used.indexOf(pend.order) > -1) { pend = { mins: mins, order: rid(6) }; put("mm-exp-pend", pend); }
      var item = "exp:" + pend.mins + ":" + pend.order;
      open({ item: item, order: pend.order, title: "Export " + fmtDur(sec) + " video", amount: exportPrice(pend.mins * 60), sub: "₹1,000 per hour, minimum ₹50. One export up to " + pend.mins + " min.",
        grant: function () { var u = get("mm-exp-used", []); u.push(pend.order); put("mm-exp-used", u.slice(-200)); LS.removeItem("mm-exp-pend"); },
        done: function (ok) { if (ok) cb(true); } });
    });
  }
  function ownerPanel() { ready.then(function () { open({ mode: "owner" }); }); }
  window.MMPay = { CFG: CFG, ready: ready, has: has, need: need, needExport: needExport, exportPrice: exportPrice, fmtDur: fmtDur, isOwner: function () { return owner; }, isTest: test, device: dev, ownerPanel: ownerPanel, onChange: function (f) { subs.push(f); }, verify: verify };
})();
