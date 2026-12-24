"""Comprova el laboratori a l'escriptori. Ús: python3 proves/laboratori.py [webkit|chromium]
La prova clau: amb __atura (cap lectura nova) el vídeo ha de passar a «DADES CADUCADES» amb JavaScript aturat."""
import http.server, sys, threading, functools
from pathlib import Path
from playwright.sync_api import sync_playwright
name=(sys.argv[1:] or ["chromium"])[0]; bad=0
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    def do_POST(self): self.send_response(200); self.end_headers()
    def end_headers(self):
        self.send_header("Content-Security-Policy","default-src 'self'; script-src 'self'; connect-src 'self'; img-src 'self' data: http:; style-src 'self' 'unsafe-inline'"); super().end_headers()
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(H,directory=str(Path(__file__).parent/"laboratori")))
threading.Thread(target=srv.serve_forever,daemon=True).start()
def check(ok,what,extra=""):
    global bad; bad+=not ok; print("OK   " if ok else "FALLA",what,extra,flush=True)
PIXEL="(()=>{const c=document.createElement('canvas');c.width=352;c.height=136;const x=c.getContext('2d');x.drawImage(__lab.v,0,0,352,136);return [...x.getImageData(8,8,1,1).data]})()"
with sync_playwright() as p:
    br=getattr(p,name).launch(); print(name,br.version)
    for font in ("canvas","fora","ombra","buffer"):
        pg=br.new_page(bypass_csp=name=="chromium" and font=="buffer")  # sense ManagedMediaSource cal blob:, que la política de TMB no permet
        pg.goto(f"http://127.0.0.1:{srv.server_port}/index.html?font={font}"); pg.wait_for_timeout(2500)
        ready=pg.evaluate("__lab.info()"); pg.click("#go"); pg.wait_for_timeout(12500); s=pg.evaluate("__lab.info()"); lines=pg.evaluate("__lab.lines")
        errs=[l for l in lines if " error " in l]
        check(ready["ready"]>=2 and s["time"]>8 and not s["paused"] and not errs,font,f"preparat abans del toc: {ready['ready']} · temps {s['time']} · fotogrames {s['frames']} · {errs[:2]}")
        if font=="buffer":
            print("    ",[l for l in lines if " buffer " in l][-1][:400])
            fresh=pg.evaluate(PIXEL); pg.evaluate("__atura=1; const u=Date.now()+32000; while(Date.now()<u);")  # JavaScript bloquejat 32 s
            pg.wait_for_timeout(100); first=pg.evaluate(PIXEL); pg.wait_for_timeout(1500); old=pg.evaluate(PIXEL); t=pg.evaluate("__lab.info()")
            # WebKit alimenta el vídeo des del mateix procés: aquí és un resultat experimental, no una garantia.
            ok=fresh[0]<60 and first[0]>150   # als 1,6 s JavaScript ja torna a funcionar: no compta
            if name=="webkit" and not ok: print("NOTA  caducitat autònoma no aconseguida a WebKit",first,old)
            else: check(ok,"la imatge caduca sola amb el JavaScript aturat 32 s",f"{fresh} → als 0,1 s {first} → als 1,6 s {old} · temps {t['time']}")
            pg.evaluate("__atura=0"); pg.wait_for_timeout(12000); back=pg.evaluate(PIXEL); check(back[0]<60,"torna a dades fresques en recuperar-se",str(back))
        pg.screenshot(path=f"/tmp/lab-{name}-{font}.png"); pg.close()
    br.close()
sys.exit(bad)
