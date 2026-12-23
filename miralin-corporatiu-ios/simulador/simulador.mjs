// Miralín corporatiu SIMULAT, només per a proves. Cap dada ni credencial real.
// Ús: node simulador/simulador.mjs [port]. L'usuari tria el comportament.
import { createServer } from 'node:http';
const port = Number(process.argv[2] ?? 8413), hits = {};
const row = (id, t, g, st, v) => `<tr><td>${id}</td><td>${t}</td><td>${g}</td><td>${st}</td><td>${v}</td></tr>`;
const table = (n, rows) => `<div id="indexForm:tableArrivals${n}"><table><thead><tr><th>PROP.TREN</th><th>SORTIDA</th><th>INTERVAL</th><th>ESTACIÓ</th><th>VIA</th></tr></thead><tbody>${rows}</tbody></table></div>`;
const page = `<!doctype html><html><meta charset="utf-8"><body>${table(1, row('406', '10:20', '05:10', 'Besòs', 'Via 1'))}${table(2, row('413', '10:24', '06:07', 'Poblenou', 'Via 2'))}<div>MDM: 06:06</div></body></html>`;
createServer((q, r) => {
  const [, section, name] = q.url.split('/');
  const html = (code, body, h = {}) => { r.writeHead(code, { 'Content-Type': 'text/html; charset=UTF-8', ...h }); r.end(body); };
  if (section === '_hits') { r.writeHead(200, { 'Content-Type': 'application/json' }); r.end(JSON.stringify(hits[name] ?? [])); delete hits[name]; return; }
  const auth = q.headers.authorization ?? '';
  // «localhost» fa d'altre origen: si hi arriba res, s'ha filtrat.
  if ((q.headers.host ?? '').startsWith('localhost')) { (hits._extern ??= []).push(auth); return html(200, page); }
  const user = Buffer.from(auth.replace('Basic ', ''), 'base64').toString().split(':')[0];
  (hits[user] ??= []).push(q.headers.cookie ?? '');
  switch (user) {
    case 'demo': return html(200, page);
    case 'sso': return html(302, '', { Location: `http://localhost:${port}/sso?tiquet=secret` });
    case 'intern': return q.url.endsWith('/final') ? html(200, page) : html(302, '', { Location: q.url + '/final' });
    case 'bucle': return html(302, '', { Location: q.url });
    case 'login': return html(200, '<html><h1>Inicia sessió</h1></html>');
    case 'json': r.writeHead(200, { 'Content-Type': 'application/json' }); return r.end('{}');
    case 'gran': return html(200, page + ' '.repeat(3 << 20));
    case 'caigut': return html(503, 'fora de servei');
    case 'galeta': return html(200, page, { 'Set-Cookie': 'JSESSIONID=abc; Path=/' });
    default: return html(401, 'denegat', { 'WWW-Authenticate': 'Basic realm="simulat"' });
  }
}).listen(port, () => console.log(`simulador al port ${port}`));
