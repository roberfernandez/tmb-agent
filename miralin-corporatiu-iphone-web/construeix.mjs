// node construeix.mjs → sortida/: script per a Userscripts, marcador i pàgina local de prova.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { execFileSync } from 'node:child_process';
const here = dirname(fileURLToPath(import.meta.url)), out = join(here, 'sortida'), read = f => readFileSync(join(here, f), 'utf8');
mkdirSync(out, { recursive: true });
const version = read('VERSIO').trim();
const fons = `const FONS = 'data:image/jpeg;base64,${readFileSync(join(here, 'src/fons.jpg')).toString('base64')}';\n`;
const motor = read('src/motor.js').replace(/^if \(typeof module.*$/m, '');
const body = `(() => {\n${fons}${motor}\n${read('src/ull.js')}\nUll.mount();\n})();\n`;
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
writeFileSync(join(out, 'el-meu-servei.user.js'), header + body);
// Versió de prova: mateix codi, només s'activa a example.com.
writeFileSync(join(out, 'el-meu-servei-prova.user.js'), header.replace('Ull per a iPhone', 'PROVA').replace('https://aplicacions.tmb.cat/miralin/*', 'https://example.com/*') + body);
writeFileSync(join(out, 'prova.html'), `<!doctype html><html lang="ca"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>El meu servei · prova</title><body><script>${body.replace(/<\/script/g, '<\\/script')}</script></body></html>`);
try {
  const min = execFileSync('npx', ['--yes', 'esbuild@0.25.5', '--minify', '--target=safari17', '--charset=utf8'], { input: body, maxBuffer: 1e8 }).toString().trim();
  writeFileSync(join(out, 'marcador.txt'), 'javascript:' + encodeURIComponent(min));
} catch (e) { console.error('Marcador no generat (cal esbuild):', e.message.split('\n')[0]); }
