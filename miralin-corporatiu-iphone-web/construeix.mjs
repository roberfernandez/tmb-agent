// node construeix.mjs → sortida/: script per a Userscripts, marcador i pàgina local de prova.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { execFileSync } from 'node:child_process';
const here = dirname(fileURLToPath(import.meta.url)), out = join(here, 'sortida'), read = f => readFileSync(join(here, f), 'utf8');
mkdirSync(out, { recursive: true });
const version = read('VERSIO').trim();
const fons = `const VERSIO = '${version}';\nconst FONS = 'data:image/jpeg;base64,${readFileSync(join(here, 'src/fons.jpg')).toString('base64')}';\n`;
const motor = read('src/motor.js').replace(/^if \(typeof module.*$/m, '');
const body = `(() => {\n${fons}${motor}\n${read('src/ull.js')}\nif (!Ull.announce()) Ull.mount();\n})();\n`;
const WEB = 'https://roberfernandez.github.io/tmb-agent/proves/servei/iphone/';
const header = `// ==UserScript==
// @name        El meu servei · Ull per a iPhone
// @description Segueix el teu tren a la finestra flotant. Prova no validada.
// @version     ${version}
// @match       https://aplicacions.tmb.cat/miralin/*
// @inject-into content
// @run-at      document-end
// @noframes
// ==/UserScript==
`;
// Només el de producció s'anuncia a El meu servei i s'actualitza des d'allà.
const oficial = header.replace('miralin/*\n', `miralin/*\n// @match       ${WEB}*\n// @updateURL   ${WEB}el-meu-servei.meta.js\n// @downloadURL ${WEB}el-meu-servei.user.js\n`), web = join(here, '../public/proves/servei/iphone');
for (const d of [out, web]) { writeFileSync(join(d, 'el-meu-servei.user.js'), oficial + body); writeFileSync(join(d, 'el-meu-servei.meta.js'), oficial); }
// Versió de prova: mateix codi, només s'activa a example.com.
writeFileSync(join(out, 'el-meu-servei-prova.user.js'), header.replace('Ull per a iPhone', 'PROVA').replace('https://aplicacions.tmb.cat/miralin/*', 'https://example.com/*') + body);
writeFileSync(join(out, 'prova.html'), `<!doctype html><html lang="ca"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>El meu servei · prova</title><body><script>${body.replace(/<\/script/g, '<\\/script')}</script></body></html>`);
// Laboratori: una pàgina que només compara maneres de fer la finestra, a example.org i sense xarxa.
const lab = f => readFileSync(join(here, 'proves/laboratori', f)), html = lab('index.html').toString(), pick = (a, b) => html.slice(html.indexOf(a) + a.length, html.indexOf(b));
writeFileSync(join(out, 'laboratori-iphone.user.js'), header.replace('Ull per a iPhone', 'LABORATORI').replace('Segueix el teu tren a la finestra flotant.', 'Compara maneres d\'obrir la finestra flotant amb dades inventades.').replace('https://aplicacions.tmb.cat/miralin/*', 'https://example.org/*')
  + `(() => {\ndocument.title = 'Laboratori';\ndocument.head.innerHTML = ${JSON.stringify('<meta name="viewport" content="width=device-width,initial-scale=1"><style>' + pick('<style>', '</style>') + '</style>')};\ndocument.body.innerHTML = ${JSON.stringify(pick('<body>', '<script src'))};\nwindow.__control = URL.createObjectURL(new Blob([Uint8Array.from(atob('${lab('control.mp4').toString('base64')}'), x => x.charCodeAt(0))], { type: 'video/mp4' }));\n${lab('fmp4.js')}\n${lab('lab.js')}\n})();\n`);
try {
  const min = execFileSync('npx', ['--yes', 'esbuild@0.25.5', '--minify', '--target=safari17', '--charset=utf8'], { input: body, maxBuffer: 1e8 }).toString().trim();
  writeFileSync(join(out, 'marcador.txt'), 'javascript:' + encodeURIComponent(min));
} catch (e) { console.error('Marcador no generat (cal esbuild):', e.message.split('\n')[0]); }
