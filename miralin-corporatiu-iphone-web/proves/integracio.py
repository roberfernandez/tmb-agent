"""Prova el script construït dins d'una pàgina amb la política de seguretat de TMB.
Ús: python3 proves/integracio.py [webkit|chromium]   (cal node construeix.mjs abans)
No demostra res sobre iOS: ni la finestra flotant ni el segon pla."""
import os, sys, json, subprocess, threading, time, urllib.parse, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
here = Path(__file__).parent; script = (here.parent / "sortida/el-meu-servei.user.js").read_text()
name = (sys.argv[1:] or ["webkit"])[0]; bad = 0
def check(ok, what, extra=""):
    global bad; bad += not ok; print(("OK   " if ok else "FALLA"), what, extra, flush=True)
class Sim:
    def __init__(self, mode):
        self.p = subprocess.Popen(["node", str(here / "simulador.cjs"), mode], stdout=subprocess.PIPE, text=True)
        self.port = int(self.p.stdout.readline()); self.seen = []
        threading.Thread(target=lambda: [self.seen.append(json.loads(l)) for l in self.p.stdout], daemon=True).start()
        self.url = f"http://127.0.0.1:{self.port}/miralin/routes/4/stops/417"
        self.data = json.load(urllib.request.urlopen(f"http://127.0.0.1:{self.port}/dades"))
    def link(self): return self.url + "#tmbagent?" + urllib.parse.urlencode({"mode": "service", **self.data, "alerts": "1", "margin": "5"})
STATE = "(()=>{const s=__tmbUll.state();return {on:s.on,reads:s.log?.reads,fails:s.log?.fails,longest:s.log?.longest,read:s.log?.longestRead,blocked:s.engine?.blocked,received:s.engine?.receivedAt,sound:s.sound,paused:s.soundPaused,alerts:s.alerts.length,log:s.log?.text(),error:document.querySelector('html>div:last-of-type').shadowRoot.getElementById('error').textContent}})()"
ROOT = "[...document.querySelectorAll('div')].find(x=>x.shadowRoot?.getElementById('go')).shadowRoot"
with sync_playwright() as p:
    args = {"args": ["--autoplay-policy=user-gesture-required"]} if name == "chromium" else {}
    br = getattr(p, name).launch(**args); print(name, br.version)
    def page(sim, hash=True, so=None, **kw):
        cx = br.new_context(http_credentials={"username": "prova", "password": "inventada"}, viewport={"width": 393, "height": 780}, device_scale_factor=2, **kw)
        pg = cx.new_page(); pg.errors = []; pg.on("pageerror", lambda e: pg.errors.append(str(e)))
        pg.requests = []; pg.on("request", lambda r: pg.requests.append(r.url)); pg.goto(sim.link() if hash else sim.url); pg.evaluate(script)
        if so: pg.evaluate(f"{ROOT}.getElementById('mode').value='{so}';{ROOT}.getElementById('mode').onchange()")
        return pg
    modes = ["ok", "401", "403+", "redirect+", "login+", "500", "json", "gran", "tall", "lent"]
    sims = {m: Sim(m) for m in modes}; pages = {}
    for m in modes: pages[m] = page(sims[m]); pages[m].wait_for_timeout(300); pages[m].click("#go")
    pages["ok"].wait_for_timeout(3000); pages["ok"].screenshot(path=f"/tmp/{name}-ok.png")
    pages["ok"].wait_for_timeout(42000); st = {m: pages[m].evaluate(STATE) for m in modes}
    s = st["ok"]; gaps = [round((b["at"] - a["at"]) / 1000, 1) for a, b in zip(sims["ok"].seen, sims["ok"].seen[1:])]
    check(s["on"] and s["reads"] >= 4 and s["fails"] == 0, "servei: lectures cada 10 s", f"{s['reads']} lectures, separació {gaps}")
    check(all(9.8 <= g <= 11.2 for g in gaps[1:]), "separació entre 10 i 11 s")
    check(all(x["method"] == "GET" for x in sims["ok"].seen), "només GET")
    check(all(u.startswith((sims["ok"].url[:22], "data:", "blob:")) for u in pages["ok"].requests), "cap petició fora del mateix domini")
    check(pages["ok"].evaluate(f"{ROOT}.getElementById('mode').value") == "pip", "per defecte, només finestra i sense so")
    check(s["longest"] < 2500, "pausa més llarga del motor", f"{s['longest']} ms")
    # Amb 401 el navegador mateix repeteix la petició amb la seva credencial; el motor en fa una.
    for m, n in (("401", 2), ("403+", 2), ("redirect+", 3), ("login+", 2)):
        check(st[m]["blocked"] and st[m]["fails"] == 1 and len(sims[m].seen) == n, f"{m}: s'atura i no insisteix", f"{len(sims[m].seen)} peticions · {st[m]['error']}")
    for m in ("500", "json", "gran", "tall"):
        check(not st[m]["blocked"] and st[m]["fails"] >= 4 and st[m]["on"], f"{m}: ho torna a provar", f"{st[m]['fails']} fallades · {st[m]['error']}")
    check(not st["lent"]["blocked"] and st["lent"]["fails"] >= 1 and "12 segons" in st["lent"]["error"], "lent: talla als 12 s i continua", f"{st['lent']['fails']} fallades")
    pg = pages["403+"]; pg.screenshot(path=f"/tmp/{name}-403.png"); n = len(sims["403+"].seen); pg.click("#retry"); pg.wait_for_timeout(2500)
    check(len(sims["403+"].seen) == n + 1, "«Ja he tornat a entrar» fa una sola consulta nova")
    pg = pages["ok"]; pg.click("#stop"); n = len(sims["ok"].seen); pg.wait_for_timeout(11500)
    check(len(sims["ok"].seen) == n and not pg.evaluate(STATE)["on"], "aturar talla les consultes")
    pg = page(sims["ok"], hash=False); pg.click("#manualBox summary"); pg.fill("#train", "405"); pg.select_option("#stopSel", "417"); pg.select_option("#via", "2"); pg.click("#manual"); pg.wait_for_timeout(1500)
    s = pg.evaluate(STATE); check(s["on"] and s["reads"] == 1, "seguiment manual"); pg.screenshot(path=f"/tmp/{name}-manual.png")
    pg.reload(); pg.evaluate(script); pg.wait_for_timeout(2500); s = pg.evaluate(STATE)
    check(s["on"] and s["reads"] >= 1 and "recarregat" in pg.evaluate(f"{ROOT}.getElementById('pipError').textContent") and pg.is_visible("#again") == (name == "chromium"), "recàrrega: les consultes es reprenen soles; amb finestra disponible, demana un toc"); pg.click("#stop")
    pg.reload(); pg.evaluate(script); pg.wait_for_timeout(1500); check(not pg.evaluate(STATE)["on"], "aturat a mà: una recàrrega no el torna a engegar")
    pg = page(sims["ok"], so="pip+so"); pg.click("#go"); pg.wait_for_timeout(3000); s = pg.evaluate(STATE)
    check(not s["paused"], "so opcional en marxa sota la política de TMB", "ruta " + s["sound"]); pg.click("#stop")
    # Pàgina d'instal·lació: el motor només hi escriu la seva versió.
    web = subprocess.Popen(["node", "scripts/ios-pilot/server.mjs"], cwd=here.parents[1], stdout=subprocess.PIPE, text=True, env={**os.environ, "ULL_EVENTS": "/tmp/integracio-events.jsonl"})
    base = web.stdout.readline().split("/#")[0].strip(); pg = br.new_page(); pg.route("**/probe.js", lambda r: r.abort()); pg.goto(base + "/#mode=manual&train=405&stop=417&via=2")
    title = lambda: pg.inner_text("#installTitle")
    check("una sola vegada" in title() and "&motor=" in pg.get_attribute("#openSafariEye", "href"), "instal·lació: sense motor, ofereix instal·lar-lo", title())
    pg.evaluate("document.documentElement.dataset.motorIphone='0.2.0';dispatchEvent(new Event('motor-iphone'))"); check("Actualitza" in title(), "instal·lació: motor antic, ofereix actualitzar", title())
    version = (here.parent / "VERSIO").read_text().strip(); pg.evaluate(f"document.documentElement.dataset.motorIphone='{version}';dispatchEvent(new Event('motor-iphone'))"); check("a punt" in title(), "instal·lació: motor actual", title()); web.terminate()
    pg = page(sims["ok"], hash=False); pg.evaluate("location.hash='#tmbagent?mode=service&date=x&schedule=y'"); pg.wait_for_timeout(1500)
    check(pg.evaluate(STATE)["error"] != "", "enllaç incorrecte rebutjat", pg.evaluate(STATE)["error"])
    pg = page(sims["ok"], hash=False); pg.screenshot(path=f"/tmp/{name}-inici.png"); pg.click("summary:has-text('Proves')"); pg.click("#demo"); n = len(sims["ok"].seen); pg.wait_for_timeout(120000)
    s = pg.evaluate(STATE); pg.screenshot(path=f"/tmp/{name}-demo.png"); check(s["reads"] >= 11 and len(sims["ok"].seen) == n, "demostració: 2 minuts sense tocar TMB", f"{s['reads']} lectures, {s['alerts']} avisos")
    check("avís" in s["log"], "demostració: arriba l'avís del tren"); print(s["log"])
    errs = [e for g in list(pages.values()) + [pg] for e in g.errors]; check(not errs, "cap error de JavaScript", str(errs[:3]))
    br.close()
for x in sims.values(): x.p.kill()
print("Fallades:", bad); sys.exit(1 if bad else 0)
