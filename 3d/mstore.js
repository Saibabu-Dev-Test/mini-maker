/* Mini Maker 3D Studio - "My models" store (v63). IndexedDB database "mm-models" (separate from drafts):
   store "meta" (id -> { id, name, src, lib, thumb, h, rig, clips, tris, updated }) for the fast list,
   store "data" (id -> { objects (packed meshes), file }) for the heavy part. Big models never touch localStorage. */
var DBN = "mm-models", dbp = null;
function db() {
  if (dbp) return dbp;
  dbp = new Promise(function (ok, no) {
    try {
      var rq = indexedDB.open(DBN, 1), t = setTimeout(function () { no(new Error("idb timeout")); }, 5000);
      rq.onupgradeneeded = function () { var d = rq.result; if (!d.objectStoreNames.contains("meta")) d.createObjectStore("meta"); if (!d.objectStoreNames.contains("data")) d.createObjectStore("data"); };
      rq.onsuccess = function () { clearTimeout(t); ok(rq.result); };
      rq.onerror = rq.onblocked = function () { clearTimeout(t); no(rq.error || new Error("idb")); };
    } catch (e) { no(e); }
  });
  dbp.catch(function () { dbp = null; });
  return dbp;
}
function tx(stores, mode, fn) {
  return db().then(function (d) {
    return new Promise(function (ok, no) {
      var t = d.transaction(stores, mode), res; res = fn(t);
      t.oncomplete = function () { ok(res && res.result !== undefined && res.readyState ? res.result : res); };
      t.onerror = t.onabort = function () { no(t.error); };
    });
  });
}
function list() {
  return db().then(function (d) {
    return new Promise(function (ok, no) {
      var out = [], t = d.transaction("meta", "readonly"), c = t.objectStore("meta").openCursor();
      c.onsuccess = function () { var r = c.result; if (!r) return; out.push(r.value); r.continue(); };
      t.oncomplete = function () { out.sort(function (a, b) { return (b.updated || 0) - (a.updated || 0); }); ok(out); };
      t.onerror = function () { no(t.error); };
    });
  });
}
function get(id) {
  return db().then(function (d) {
    return new Promise(function (ok, no) {
      var t = d.transaction(["meta", "data"], "readonly"), a = t.objectStore("meta").get(id), b = t.objectStore("data").get(id);
      t.oncomplete = function () { ok(a.result ? Object.assign({}, a.result, b.result || {}) : null); };
      t.onerror = function () { no(t.error); };
    });
  });
}
function put(meta, data) {
  meta.updated = Date.now();
  return tx(["meta", "data"], "readwrite", function (t) { t.objectStore("meta").put(meta, meta.id); t.objectStore("data").put(data, meta.id); return meta; }).then(function () { try { window.dispatchEvent(new CustomEvent("mm-models")); } catch (e) {} return meta; });
}
function del(id) { return tx(["meta", "data"], "readwrite", function (t) { t.objectStore("meta").delete(id); t.objectStore("data").delete(id); }).then(function () { try { window.dispatchEvent(new CustomEvent("mm-models")); } catch (e) {} }); }
function rename(id, name) { return db().then(function (d) { return new Promise(function (ok, no) { var t = d.transaction("meta", "readwrite"), s = t.objectStore("meta"), r = s.get(id); r.onsuccess = function () { if (r.result) { r.result.name = name; s.put(r.result, id); } }; t.oncomplete = function () { ok(); }; t.onerror = function () { no(t.error); }; }); }); }
function nid() { return "u" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
export { list, get, put, del, rename, nid, db };
