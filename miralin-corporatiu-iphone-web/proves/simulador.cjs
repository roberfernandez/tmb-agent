// Miralín simulat amb dades inventades i les capçaleres de seguretat reals de TMB (vistes el 23-12-2026 sense identificar-se).
// node proves/simulador.cjs <mode>  (amb «+», la primera consulta va bé) → escriu el port i, per cada petició del motor, una línia JSON.
const http = require('http'), fs = require('fs'), path = require('path');
const Motor = new Function(fs.readFileSync(path.join(__dirname, '../src/motor.js'), 'utf8').replace(/^if \(typeof module.*$/m, '') + '\nreturn Motor;')();
const mode = process.argv[2] || 'ok', d = Motor.Synthetic.demo(Date.now()), AUTH = 'Basic ' + Buffer.from('prova:inventada').toString('base64');
const CSP = "default-src 'self'; script-src 'self'; connect-src 'self'; img-src 'self' data: http:; style-src 'self' 'unsafe-inline'";
let n = 0;
http.createServer((q, r) => {
  const h = { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': CSP, 'X-Frame-Options': 'SAMEORIGIN' };
  const send = (s, body, extra) => { r.writeHead(s, { ...h, ...extra }); r.end(body); };
  if (q.url === '/dades') return send(200, JSON.stringify({ date: d.date, schedule: d.schedule }));
  if (q.headers.authorization !== AUTH) return send(401, 'No autoritzat', { 'WWW-Authenticate': 'Basic realm="aplicacions.tmb.cat"' });
  const m = /^\/miralin\/routes\/4\/stops\/(\d{3})$/.exec(q.url); if (!m) return send(404, '');
  const motor = q.headers.accept === 'text/html';     // la navegació normal envia més tipus
  if (motor) { n++; console.log(JSON.stringify({ at: Date.now(), method: q.method, stop: +m[1] })); }
  if (motor && !(mode.endsWith('+') && n === 1)) switch (mode.replace(/\+$/, '')) {
    case '401': return send(401, '', { 'WWW-Authenticate': 'Basic realm="x"' });
    case '403': return send(403, '');
    case 'redirect': return send(302, '', { Location: 'https://login.example.org/?ticket=x' });
    case 'login': return send(200, '<html><body><form>Identifica\'t</form></body></html>');
    case '500': return send(500, '');
    case 'json': return send(200, '{}', { 'Content-Type': 'application/json' });
    case 'gran': return send(200, 'x'.repeat(1100000));
    case 'tall': return q.socket.destroy();
    case 'lent': return void setTimeout(() => send(200, d.world.html(+m[1], Date.now())), 13500);
  }
  send(200, d.world.html(+m[1], Date.now()));
}).listen(0, '127.0.0.1', function () { console.log(this.address().port); });
