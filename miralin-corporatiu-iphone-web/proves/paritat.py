"""Compara el motor JavaScript amb les sortides del codi Java d'Android.
Ús: python3 proves/paritat.py <carpeta regles> <carpeta motor> [webkit|chromium]
Els guions i les sortides Java els genera miralin-corporatiu-ios/paritat-java."""
import sys, re, json, functools, threading, http.server
from pathlib import Path
from playwright.sync_api import sync_playwright
here = Path(__file__).parent
regles, motor = Path(sys.argv[1]), Path(sys.argv[2])
engines = sys.argv[3:] or ["webkit", "chromium"]

class H(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        p = {"/": None, "/motor.js": here.parent / "src/motor.js", "/p.js": here / "paritat.html.js"}.get(self.path, "x")
        if p == "x": p = (regles if self.path.startswith("/regles/") else motor) / Path(self.path).name
        body = b'<!doctype html><meta charset=utf-8><script src=/motor.js></script><script src=/p.js></script>' if p is None else p.read_bytes()
        self.send_response(200); self.send_header("Content-Type", "text/html" if p is None else "text/javascript; charset=utf-8" if p.suffix == ".js" else "text/plain; charset=utf-8")
        self.send_header("Content-Length", str(len(body))); self.end_headers(); self.wfile.write(body)
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
seeds = lambda d: sorted(int(re.search(r"\d+", f.name)[0]) for f in d.glob("java-*.tsv"))
bad = 0
with sync_playwright() as p:
    for name in engines:
        br = getattr(p, name).launch(); tot = {}
        for kind, folder in (("rules", regles), ("motor", motor)):
            for s in seeds(folder):
                pg = br.new_page(); pg.set_default_timeout(0); pg.goto(f"http://127.0.0.1:{srv.server_port}/")
                r = pg.evaluate(f"{kind}({s})"); pg.close()
                bad += r["bad"] + (not r["same"])
                for k in ("ops", "seconds", "reads", "alerts", "bad"):
                    if k in r: tot[kind + "." + k] = tot.get(kind + "." + k, 0) + r[k]
                if r["diff"]: print(json.dumps(r["diff"], ensure_ascii=False, indent=1)[:3000])
        print(name, br.version, json.dumps(tot), flush=True); br.close()
sys.exit(1 if bad else 0)
