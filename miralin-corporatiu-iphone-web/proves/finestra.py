"""Finestra flotant real a Chromium d'escriptori, sense les proteccions que hi afegeix Playwright:
la pestanya del motor queda realment oculta i Chromium hi aplica els seus límits normals.
Ús: xvfb-run -a python3 proves/finestra.py [segons]    (no demostra res sobre Safari d'iPhone)"""
import asyncio, http.server, json, subprocess, sys, tempfile, threading, urllib.request
from pathlib import Path
import websockets
from playwright.sync_api import sync_playwright
SECS = int(sys.argv[1]) if len(sys.argv) > 1 else 60
page = (Path(__file__).parent.parent / "sortida/prova.html").read_bytes()
class H(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        self.send_response(200); self.send_header("Content-Type", "text/html; charset=utf-8"); self.end_headers()
        self.wfile.write(page if self.path == "/" else b"<h1>una altra app</h1>")
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), H)
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f"http://127.0.0.1:{srv.server_port}/"
with sync_playwright() as p: EXE = p.chromium.executable_path
STATE = """(()=>{const s=__tmbUll.state();return JSON.stringify({vis:document.visibilityState,pip:s.pip,reads:s.log.reads,longest:s.log.longest,gap:s.log.longestRead})})()"""

async def run(mode):
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as d:
        proc = subprocess.Popen([EXE, "--no-sandbox", "--no-first-run", "--remote-debugging-port=0", f"--user-data-dir={d}", URL],
                                stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        try:
            f = Path(d) / "DevToolsActivePort"
            for _ in range(100):
                if f.exists() and f.read_text().strip(): break
                await asyncio.sleep(.2)
            base = f"http://127.0.0.1:{f.read_text().split()[0]}"
            await asyncio.sleep(2)
            tab = next(t for t in json.load(urllib.request.urlopen(base + "/json")) if t["url"] == URL)
            async with websockets.connect(tab["webSocketDebuggerUrl"], max_size=None) as ws:
                n = 0
                async def ev(js):
                    nonlocal n; n += 1
                    await ws.send(json.dumps({"id": n, "method": "Runtime.evaluate", "params": {"expression": js, "userGesture": True, "awaitPromise": True}}))
                    while True:
                        m = json.loads(await ws.recv())
                        if m.get("id") == n:
                            if "exceptionDetails" in m["result"]: raise RuntimeError(m["result"]["exceptionDetails"])
                            return m["result"]["result"].get("value")
                await ev(f"""(()=>{{const find=(r,s)=>r.querySelector(s)||[...r.querySelectorAll('*')].map(e=>e.shadowRoot&&find(e.shadowRoot,s)).find(Boolean);
                  const m=find(document,'#mode');m.value='{mode}';m.dispatchEvent(new Event('change',{{bubbles:true}}));find(document,'#demo').click()}})()""")
                await asyncio.sleep(4)
                before = json.loads(await ev(STATE))
                urllib.request.urlopen(urllib.request.Request(base + "/json/new?" + URL + "x", method="PUT"))
                await asyncio.sleep(SECS)
                return before, json.loads(await ev(STATE))
        finally:
            proc.terminate(); proc.wait()

bad = 0
for mode in ("pip+so", "pip", "so"):
    a, b = asyncio.run(run(mode))
    ok = b["pip"] == (mode != "so") and b["reads"] >= SECS // 11 and b["gap"] < 13000
    bad += not ok
    print("OK   " if ok else "FALLA", mode, "abans", a, "després", b, flush=True)
sys.exit(bad)
