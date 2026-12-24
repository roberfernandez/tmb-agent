"""Estats de la finestra flotant amb un Safari simulat: reprodueix l'ordre d'esdeveniments de WebKit.
Ús: python3 proves/estats.py [webkit|chromium]. Prova la lògica del motor, no iOS."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
name=(sys.argv[1:] or ["webkit"])[0]; page=(Path(__file__).parent.parent/"sortida/prova.html").as_uri(); bad=0
def check(ok,what,extra=""):
    global bad; bad+=not ok; print("OK   " if ok else "FALLA",what,extra,flush=True)
FAKE="""(([enabled,opens])=>{const P=HTMLVideoElement.prototype;window.calls=[];window.opens=opens;
 Object.defineProperty(document,'pictureInPictureEnabled',{get:()=>enabled,configurable:true});
 const mode=new WeakMap(),fire=(v,n)=>v.dispatchEvent(new Event(n));
 Object.defineProperty(P,'webkitPresentationMode',{get(){return mode.get(this)||'inline'},configurable:true});
 P.webkitSupportsPresentationMode=()=>enabled;
 P.webkitSetPresentationMode=function(m){calls.push('webkit:'+m);if((mode.get(this)||'inline')===m)return;mode.set(this,m);setTimeout(()=>{fire(this,'webkitpresentationmodechanged');
   if(m==='inline')return setTimeout(()=>fire(this,'leavepictureinpicture'),50);
   if(window.opens)setTimeout(()=>fire(this,'enterpictureinpicture'),300);
   else setTimeout(()=>{if(mode.get(this)===m)this.webkitSetPresentationMode('inline')},5000)},10)};
 P.requestPictureInPicture=function(){calls.push('standard');return window.opens?(mode.set(this,'picture-in-picture'),setTimeout(()=>fire(this,'enterpictureinpicture'),200),Promise.resolve({})):Promise.reject(new DOMException('no','NotAllowedError'))};
 const play=P.play;P.play=function(){calls.push('play');return play.call(this)};
})"""
S="(()=>{const s=__tmbUll.state(),r=[...document.querySelectorAll('div')].find(x=>x.shadowRoot).shadowRoot;return {on:s.on,pip:s.pip,state:s.pipState,last:s.pipLast,error:r.getElementById('pipError').textContent,again:!r.getElementById('again').hidden,calls:[...calls],paused:r.getElementById('video').paused,reads:s.log?.reads}})()"
with sync_playwright() as p:
    br=getattr(p,name).launch(); print(name,br.version)
    def start(enabled,opens):
        pg=br.new_page(viewport={"width":393,"height":780}); pg.errors=[]; pg.on("pageerror",lambda e:pg.errors.append(str(e)))
        pg.add_init_script(f"{FAKE}([{str(enabled).lower()},{str(opens).lower()}])"); pg.goto(page); pg.wait_for_timeout(700)
        pg.click("summary:has-text('Proves')"); pg.click("#demo"); pg.wait_for_timeout(900); return pg
    pg=start(False,False); s=pg.evaluate(S)
    check(s["on"] and not s["calls"][0:1]==["webkit:picture-in-picture"] and "no admet" in s["error"] and not s["again"],"simulador d'iPhone: no demana cap finestra falsa i ho explica",str(s["calls"]))
    pg=start(True,False); s=pg.evaluate(S)
    check(s["calls"][:2]==["webkit:picture-in-picture","play"],"dins del toc: primer finestra, després vídeo",str(s["calls"][:3]))
    check(s["state"]=="demanada" and not s["pip"],"mode picture-in-picture sense confirmació no és finestra oberta")
    pg.wait_for_timeout(5200); s=pg.evaluate(S); n=len([c for c in s["calls"] if "picture" in c or c=="standard"])
    check(s["state"]=="tancada" and "no permesa" in s["last"] and s["again"] and s["on"],"cancel·lació dels 5 s identificada; el seguiment continua",s["last"])
    pg.wait_for_timeout(3000); check(len([c for c in pg.evaluate("calls") if "picture" in c or c=="standard"])==n,"no reobre res sense un toc")
    pg.evaluate("opens=true"); pg.click("#again"); pg.wait_for_timeout(800); s=pg.evaluate(S)
    check("standard" in s["calls"] and s["pip"] and not s["error"],"segon intent amb l'altra API i confirmat",s["last"])
    pg=start(True,True); s=pg.evaluate(S); check(s["pip"] and not s["again"],"obertura confirmada",s["last"])
    pg.evaluate("[...document.querySelectorAll('div')].find(x=>x.shadowRoot).shadowRoot.getElementById('video').pause()"); pg.wait_for_timeout(1600); s=pg.evaluate(S); check(not s["paused"] and s["pip"],"si iOS posa el vídeo en pausa, el reprèn")
    pg.evaluate("[...document.querySelectorAll('div')].find(x=>x.shadowRoot).shadowRoot.getElementById('video').webkitSetPresentationMode('inline')"); pg.wait_for_timeout(300); s=pg.evaluate(S)
    check("usuari o iOS" in s["last"] and s["again"] and s["on"] and s["error"],"tancament extern avisat",s["last"])
    pg.click("#again"); pg.wait_for_timeout(800); pg.click("#stop"); pg.wait_for_timeout(300); s=pg.evaluate(S); check("causa: motor" in s["last"] and not s["on"],"tancament del motor diferenciat",s["last"])
    check(not pg.errors,"cap error de JavaScript",str(pg.errors)); br.close()
sys.exit(bad)
