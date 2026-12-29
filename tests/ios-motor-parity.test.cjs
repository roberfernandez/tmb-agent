'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const sourcePath = path.resolve(__dirname, '../public/proves/servei/iphone/el-meu-servei.user.js');
const source = fs.readFileSync(sourcePath, 'utf8');
const marker = "/* L'Ull per a Safari.";
const boundary = source.indexOf(marker);
assert.notEqual(boundary, -1, 'Motor boundary exists in the userscript');
const isolatedMotor = source.slice(0, boundary) + '\nglobalThis.__TMB_MOTOR_TEST__ = Motor;\n})();';
const sandbox = {};
vm.runInNewContext(isolatedMotor, sandbox, { timeout: 5000 });
const Motor = sandbox.__TMB_MOTOR_TEST__;

function track(number, pairs = []) {
  return {
    number, present: true, visible: true, headers: [],
    rows: pairs.map(([id, departure, gap = '05:00', station = 'Besòs']) =>
      [id, departure, gap, station, 'Via ' + number])
  };
}
function board(via1, via2) { return { via1, via2, mdm: '06:06', footer: '' }; }
function connectionBoards(handover = '22:54') {
  return {
    origin: board(track(1), track(2, [
      ['408', '22:29', '05:36'], ['409', '22:33', '04:00']
    ])),
    destination: board(track(1, [['408', handover, '05:00']]), track(2, [
      ['408', '22:46', '05:00'], ['409', '22:50', '05:00']
    ]))
  };
}

test('A09: same train is accepted without the five-minute change margin', () => {
  const now = Date.parse('2026-12-28T20:54:00Z');
  const planned = now + 76 * 60000;
  const { origin, destination } = connectionBoards('22:50');
  const options = Motor.connections(origin, destination, '408', 423, 2, planned, now);
  assert.equal(options.length, 1);
  assert.equal(options[0].train, '408');
  assert.equal(options[0].sameTrain, true);
  assert.equal(options[0].margin, 4 * 60000);
});

test('A09: changing trains requires at least five minutes, including the exact boundary', () => {
  const now = Date.parse('2026-12-28T20:54:00Z');
  const planned = now + 76 * 60000;
  let { origin, destination } = connectionBoards('22:54');
  let options = Motor.connections(origin, destination, '408', 423, 2, planned, now);
  assert.deepEqual(Array.from(options, x => x.train), ['408']);
  assert.equal(options[0].sameTrain, true);
  assert.equal(options[0].margin, 8 * 60000);

  destination.via1.rows[0][1] = '22:55';
  options = Motor.connections(origin, destination, '408', 423, 2, planned, now);
  assert.deepEqual(Array.from(options, x => x.train), ['408', '409']);
  assert.equal(options[1].sameTrain, false);
  assert.equal(options[1].margin, 5 * 60000);

  destination.via1.rows[0][1] = '22:51';
  options = Motor.connections(origin, destination, '408', 423, 2, planned, now);
  assert.deepEqual(Array.from(options, x => x.train), ['408']);
  assert.equal(options[0].margin, 5 * 60000);

  destination.via1.rows[0][1] = '22:46';
  assert.equal(Motor.connections(origin, destination, '408', 423, 2, planned, now).length, 0);
});

test('A09: same-train option hides margin; a different train displays it', () => {
  const now = Date.parse('2026-12-28T20:54:00Z');
  const alerts = new Motor.Alerts(Motor.newSettings(), { active: [], post: () => true, cancel: () => {} });
  const engine = new Motor.Engine(alerts);
  Object.assign(engine, {
    mode: 'service', kind: Motor.KIND.connection, label: 'EST', train: '408',
    stop: 423, via: 2, destination: 414, receivedAt: now
  });
  engine.options = [{
    train: '408', departure: now + 10 * 60000, passage: now + 20 * 60000,
    margin: 4 * 60000, previousTrainGap: '05:36', sameTrain: true
  }];
  assert.doesNotMatch(engine.status(now).details, /Marge de/);

  engine.options = [{
    train: '409', departure: now + 10 * 60000, passage: now + 20 * 60000,
    margin: 5 * 60000, previousTrainGap: '05:36', sameTrain: false
  }];
  assert.match(engine.status(now).details, /Marge de 5 min/);
});

test('EST: without a live connection, shows the printed transfer time and relay', () => {
  const date = '2026-12-28';
  const schedule = '1196,1360,EST,423,423,,,;1360,1390,TRA,423,414,,,;1390,1485,CON,414,413,408,1,RET';
  const plan = new Motor.Plan(date, schedule);
  const now = plan.minute(1259);
  const expected = plan.minute(1360);
  assert.equal(plan.pendingTransferStart(1, now), expected);
  assert.equal(plan.scheduledTransfer(1), 'Trasllat a Besòs · 22:40 · segons servei');
  assert.equal(plan.scheduledRelay(1), 'Relleu 408 · V1 · 23:10');
  assert.equal(plan.pendingTransferStart(1, plan.minute(1361)), -1);

  const alerts = new Motor.Alerts(Motor.newSettings(), { active: [], post: () => true, cancel: () => {} });
  const engine = new Motor.Engine(alerts);
  engine.startService(plan, false, now);
  const status = engine.status(now);
  assert.match(status.details, /Trasllat a Besòs · 22:40 · segons servei/);
  assert.match(status.details, /Relleu 408 · V1 · 23:10/);
  const eye = engine.eye(now);
  assert.equal(eye.clock, 'Hor. 22:40');
  assert.equal(eye.countdown, Motor.displayExact(expected, now));
});

test('explicit stop closes alerts and clears their emission history', () => {
  const settings = { enabled: true, margin: 5, planIdentity: 'plan', sent: ['live-connection-1'] };
  const sink = {
    active: [{ tag: 'service-plan-live-connection-1' }],
    post: () => true,
    cancel(tag) { this.active = this.active.filter(item => item.tag !== tag); }
  };
  let saved = 0;
  const alerts = new Motor.Alerts(settings, sink, () => { saved++; });
  const engine = new Motor.Engine(alerts);
  engine.stopTracking(true);
  assert.equal(engine.stopped, true);
  assert.equal(settings.enabled, false);
  assert.equal(settings.sent.length, 0);
  assert.equal(sink.active.length, 0);
  assert.equal(saved, 1);
});

test('installer, update metadata and miniapp pin the 0.4.1 candidate', () => {
  const root = path.resolve(__dirname, '..');
  const installer = fs.readFileSync(path.join(root, 'public/proves/servei/iphone/ull.html'), 'utf8');
  const miniapp = fs.readFileSync(path.join(root, 'public/proves/servei/index.html'), 'utf8');
  const link = fs.readFileSync(path.join(root, 'public/proves/servei/iphone/ull-link.js'), 'utf8');
  const metadata = fs.readFileSync(path.join(root, 'public/proves/servei/iphone/el-meu-servei.meta.js'), 'utf8');
  assert.ok(installer.includes('motor-iphone" content="0.4.1"'));
  assert.ok(installer.includes('9e1e3db08f569f0988de4646efdeeaa002c5782d/public/proves/servei/iphone/'));
  assert.ok(installer.includes("el('motor').href=source+'el-meu-servei.user.js'"));
  assert.ok(installer.includes('v=ull041'));
  const start = installer.indexOf('<script type="module">');
  const end = installer.indexOf('</script>', start);
  assert.ok(start >= 0 && end > start, 'installer module script exists');
  const moduleSource = installer.slice(start + '<script type="module">'.length, end);
  const withoutImports = moduleSource.split(String.fromCharCode(10)).filter(line => !line.trim().startsWith('import ')).join(String.fromCharCode(10));
  assert.doesNotThrow(() => new Function(withoutImports), 'installer module script parses');
  assert.ok(miniapp.includes('Instal·la l’Ull 0.4.1'));
  assert.ok(miniapp.includes('launcher-access.js?v=ull041'));
  assert.ok(link.includes('motor=0.4.1'));
  assert.ok(metadata.includes('@version      0.4.1'));
});
