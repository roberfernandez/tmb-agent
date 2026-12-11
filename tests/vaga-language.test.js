import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { catalanOnlyVagaHtml } from "../src/vaga-language.js";

const fixture = `<!doctype html>
<html lang="es"><head><title>VAGA · Memoria obrera del Metro</title></head><body>
<h1 data-i18n="heroTitle">La huelga no sirve de nada.</h1>
<button id="langButton" aria-label="Cambiar idioma">ES / CA</button>
<nav aria-label="Navegación móvil"></nav><button aria-label="Cerrar / Tancar">×</button>
<h2 id="storyTitle">Historia</h2>
<script>
const copy = {
 es:{heroTitle:"La huelga no sirve de nada.",navStruggles:"Luchas"},
 ca:{
 heroTitle:"La vaga no serveix de res.",navStruggles:"Lluites",readMore:"Obrir fitxa"
 }
};
let lang="es", activeFilter="all";
const t=value=>Array.isArray(value)?value[lang==="es"?0:1]:value;
function renderEvents(){globalThis.rendered=t(["Huelgas","Vagues"]);}
function setLang(next){
 lang=next;document.documentElement.lang=next;
 document.querySelectorAll("[data-i18n]").forEach(el=>{el.textContent=copy[next][el.dataset.i18n]});
 document.getElementById("langButton").textContent=next==="es"?"ES / CA":"CA / ES";
 renderEvents();
}
setLang("es");
document.getElementById("langButton").addEventListener("click",()=>setLang(lang==="es"?"ca":"es"));
const refs=[["TMB · inventario histórico","https://example.test/es/source.pdf"]];
globalThis.api={setLang,t,refs};
</script></body></html>`;

test("Catalan is present before scripts run and the language selector is removed", () => {
 const result=catalanOnlyVagaHtml(fixture);
 assert.match(result,/<html lang="ca">/);
 assert.match(result,/<title>VAGA · Memòria obrera del Metro<\/title>/);
 assert.match(result,/<h1 data-i18n="heroTitle">La vaga no serveix de res\.<\/h1>/);
 assert.ok(!result.includes('id="langButton"'));
 assert.match(result,/aria-label="Navegació mòbil"/);
 assert.match(result,/aria-label="Tancar"/);
 assert.match(result,/<h2 id="storyTitle">Fitxa històrica<\/h2>/);
 assert.ok(result.includes('"TMB · inventari històric","https://example.test/es/source.pdf"'));
 assert.equal(catalanOnlyVagaHtml(result),result);
});

test("the translated page starts and remains Catalan without touching a removed control", () => {
 const result=catalanOnlyVagaHtml(fixture);
 const heading={dataset:{i18n:"heroTitle"},textContent:""};
 const document={documentElement:{lang:""},querySelectorAll:()=>[heading],getElementById:()=>{throw new Error("Removed control accessed");}};
 const context={document};
 const script=result.match(/<script>([\s\S]*?)<\/script>/)[1];
 vm.runInNewContext(script,context);
 assert.equal(document.documentElement.lang,"ca");
 assert.equal(heading.textContent,"La vaga no serveix de res.");
 assert.equal(context.rendered,"Vagues");
 assert.equal(context.api.t(["Castellano","Català"]),"Català");
 context.api.setLang("es");
 assert.equal(document.documentElement.lang,"ca");
 assert.equal(context.rendered,"Vagues");
});

test("unsupported private source is rejected with a Catalan message", () => {
 assert.throws(()=>catalanOnlyVagaHtml("<html lang='es'><body>Unknown version</body></html>"),/VAGA en català/);
 assert.throws(()=>catalanOnlyVagaHtml(null),/VAGA en català/);
});
