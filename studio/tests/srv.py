# v112: the test web server (python http.server + test controls). Used by run.py.
#   GET /__ctl?empty=a,b&q=1&swtag=x  → serve those repo paths as EMPTY 200 answers (right content type, Content-Length 0,
#       like GitHub Pages did for the v111 deploy); q=1 (default) also for ?query requests (Pages ignores the query),
#       q=0 only for plain requests; swtag=x serves sw.js with its cache name + x (a "new release" for the upgrade test)
#   /__cdn/… and /__gm/… = lib/mediapipe/… (stand-ins for jsDelivr / Google's model storage)
import http.server, socketserver, sys, os, urllib.parse, mimetypes
mimetypes.add_type("text/javascript", ".mjs")
ST = {"empty": set(), "q": True, "swtag": ""}
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def end_headers(self):
        self.send_header("Cache-Control", "no-cache"); super().end_headers()
    def _route(self):
        u = urllib.parse.urlsplit(self.path); p = u.path.lstrip("/")
        for a in ("__cdn/", "__gm/"):
            if p.startswith(a): p = "lib/mediapipe/" + p[len(a):]
        return u, p
    def _empty(self, u, p):
        if self.path.split("?")[0].lstrip("/") not in ST["empty"]: return False
        if u.query and not ST["q"]: return False
        t = mimetypes.guess_type(p)[0] or "application/octet-stream"
        self.send_response(200); self.send_header("Content-Type", t); self.send_header("Content-Length", "0"); self.end_headers(); return True
    def _sw(self, u, p):
        if p != "sw.js" or not ST["swtag"]: return False
        b = open("sw.js", "rb").read().replace(b"const C='mm-v", b"const C='mm-" + ST["swtag"].encode() + b"-v", 1)
        self.send_response(200); self.send_header("Content-Type", "text/javascript"); self.send_header("Content-Length", str(len(b))); self.end_headers()
        if self.command == "GET": self.wfile.write(b)
        return True
    def do_HEAD(self):
        u, p = self._route()
        if self._empty(u, p) or self._sw(u, p): return
        self.path = "/" + p + ("?" + u.query if u.query else ""); return super().do_HEAD()
    def do_GET(self):
        u, p = self._route()
        if p == "__ctl":
            q = urllib.parse.parse_qs(u.query, keep_blank_values=True)
            if "empty" in q: ST["empty"] = set(x for x in q["empty"][0].split(",") if x)
            if "q" in q: ST["q"] = q["q"][0] == "1"
            if "swtag" in q: ST["swtag"] = q["swtag"][0]
            b = b"ok"; self.send_response(200); self.send_header("Content-Type", "text/plain"); self.send_header("Content-Length", "2"); self.end_headers(); self.wfile.write(b); return
        if self._empty(u, p) or self._sw(u, p): return
        if self._range(p): return
        self.path = "/" + p + ("?" + u.query if u.query else ""); return super().do_GET()
    # v127.3: byte ranges for media (the guide video seeks like on GitHub Pages: 206 Partial Content)
    def _range(self, p):
        rg = self.headers.get("Range")
        if not rg or not rg.startswith("bytes=") or not os.path.isfile(p): return False
        size = os.path.getsize(p); a, _, b = rg[6:].split(",")[0].partition("-")
        try:
            if a == "": s0 = max(0, size - int(b)); e0 = size - 1
            else: s0 = int(a); e0 = min(size - 1, int(b)) if b else size - 1
        except ValueError: return False
        if s0 >= size or s0 > e0:
            self.send_response(416); self.send_header("Content-Range", "bytes */%d" % size); self.send_header("Content-Length", "0"); self.end_headers(); return True
        n = e0 - s0 + 1
        self.send_response(206); self.send_header("Content-Type", mimetypes.guess_type(p)[0] or "application/octet-stream")
        self.send_header("Accept-Ranges", "bytes"); self.send_header("Content-Range", "bytes %d-%d/%d" % (s0, e0, size)); self.send_header("Content-Length", str(n)); self.end_headers()
        try:
            with open(p, "rb") as f:
                f.seek(s0); left = n
                while left > 0:
                    c = f.read(min(65536, left))
                    if not c: break
                    self.wfile.write(c); left -= len(c)
        except (BrokenPipeError, ConnectionResetError): pass
        return True
class S(socketserver.ThreadingMixIn, http.server.HTTPServer): daemon_threads = True; allow_reuse_address = True
S(("", int(sys.argv[1]) if len(sys.argv) > 1 else 8766), H).serve_forever()
