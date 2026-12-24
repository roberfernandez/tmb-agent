"""Jornada sencera a temps real: motor real, HTTP local real, avaries i finestra flotant real de Chromium.
La pestanya queda oculta i s'hi torna un moment cada tres minuts. No demostra res sobre iOS.
Ús, des de l'arrel: xvfb-run -a -s "-screen 0 1280x900x24" python3 miralin-corporatiu-iphone-web/proves/jornada.py 15"""
import asyncio, json, os, subprocess, sys, tempfile, time, urllib.request
from pathlib import Path
import websockets
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parents[2]; os.chdir(root); sys.path.insert(0, str(root / "scripts/ios-pilot"))
from analitza import analyse, engine, load, moves, outside, problems, still
MIN = int((sys.argv[1:] or ["15"])[0]); OUT = Path(f"ios-results/chromium-{MIN}"); OUT.mkdir(parents=True, exist_ok=True)
EV = (OUT / "events.jsonl").resolve()
with sync_playwright() as p: EXE = p.chromium.executable_path
def shot(name): subprocess.run(["import", "-window", "root", str(OUT / name)], check=True)

async def main():
    EV.write_text(""); server = subprocess.Popen(["node", "scripts/ios-pilot/server.mjs"], stdout=subprocess.PIPE, text=True, env={**os.environ, "ULL_EVENTS": str(EV)})
    url = server.stdout.readline().split("/#")[0].strip(); visual = []
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as d:
        chrome = subprocess.Popen([EXE, "--no-sandbox", "--no-first-run", "--remote-debugging-port=0", "--window-size=780,800", f"--user-data-dir={d}", url + f"/jornada?min={MIN}"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        try:
            f = Path(d) / "DevToolsActivePort"
            while not (f.exists() and f.read_text().strip()): await asyncio.sleep(.2)
            base = f"http://127.0.0.1:{f.read_text().split()[0]}"; await asyncio.sleep(4)
            tab = next(t for t in json.load(urllib.request.urlopen(base + "/json")) if "/engine" in t["url"])
            async with websockets.connect(tab["webSocketDebuggerUrl"], max_size=None) as ws:
                async def ask(what, gesture=False):
                    await ws.send(json.dumps({"id": 1, "method": "Runtime.evaluate", "params": {"userGesture": gesture, "expression": what, "returnByValue": True}}))
                    return json.loads(await ws.recv())["result"].get("result", {}).get("value")
                async def until(what, seconds):
                    end = time.time() + seconds
                    while time.time() < end:
                        if await ask(what): return
                        await asyncio.sleep(.3)
                    sys.exit("Sense resposta: " + what)
                await until("!!window.__tmbUll && __tmbUll.state().pipReady", 60)          # un toc abans d'hora només demana tornar-hi
                await ask("[...document.querySelectorAll('div')].find(x=>x.shadowRoot?.getElementById('go')).shadowRoot.getElementById('go').click()", True)
                await until("__tmbUll.state().pip", 15)
            start = time.time(); await asyncio.sleep(4)
            other = json.load(urllib.request.urlopen(urllib.request.Request(base + "/json/new?" + url + "/altra-app", method="PUT")))
            n = 0
            while time.time() - start < MIN * 60 + 90:
                n += 1
                if n % 3 == 0:                                    # torna un moment al motor i en surt un altre cop
                    urllib.request.urlopen(base + "/json/activate/" + tab["id"]); await asyncio.sleep(5); urllib.request.urlopen(base + "/json/activate/" + other["id"])
                await asyncio.sleep(3); live = [r for r in load(EV) if r["kind"] == "sample"][-1]
                shot(f"{n:02}-a.png"); await asyncio.sleep(3); shot(f"{n:02}-b.png")
                visual.append(dict(at=int(time.time() * 1000), minute=round((time.time() - start) / 60, 1), pip=live["pip"], on=live["on"], **(moves(OUT / f"{n:02}-a.png", OUT / f"{n:02}-b.png") or {})))
                await asyncio.sleep(max(0, start + n * 60 - time.time()))
        finally: chrome.terminate(); chrome.wait(); server.terminate()
    return report(visual)

def report(visual):
    rows = load(EV); e = engine(rows); bad = problems(e); a = analyse(rows)
    visual = [v for v in visual if not e["ended"] or v["at"] < e["ended"] - 5000]          # en acabar el servei la finestra es tanca sola
    frozen = still(visual, rows)
    if frozen: bad.append(f"imatge quieta en {len(frozen)} de {len(visual)} parelles de captures")
    if len(a["attempts"]) != 1 or a["attempts"][0]["openingMs"] is None: bad.append("la finestra no s'ha obert una sola vegada")
    elif a["attempts"][0]["end"] and a["attempts"][0]["end"] < (e["ended"] or rows[-1]["at"]) - 5000: bad.append("la finestra s'ha tancat abans d'acabar el servei")
    away = sum(b - x for x, b in outside(rows)) / 60000
    result = dict(minutes=MIN, windows=[{k: v for k, v in x.items() if k != "system"} for x in a["attempts"]], awayMinutes=round(away, 1), errors=a["errors"], engine=e, visual=visual, problems=bad)
    (OUT / "result.json").write_text(json.dumps(result, indent=2, ensure_ascii=False)); print(json.dumps({**result, "visual": len(visual)}, indent=1, ensure_ascii=False)); return bool(bad or a["errors"])
if __name__ == "__main__": sys.exit(asyncio.run(main()))
