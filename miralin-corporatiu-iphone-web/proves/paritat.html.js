/* S'executa DINS del navegador: necessita DOMParser. Mateix guió i mateix
 * format que paritat-java/Paritat.java i paritat-java/motor/ParitatMotor.java. */
const M = Motor, b = v => v ? '1' : '0';
const sel = s => !s ? 'nil' : [s.train, s.stop, s.via, b(s.driving), s.takeoverAt, s.kind, s.row, s.origin, s.destination, b(s.watchesTrain)].join('/');
const snap = s => !s ? 'nil' : [s.photoRow, s.pickupRow, b(s.waiting), b(s.driving), s.train, s.from, s.plannedStart, s.source, b(s.preview), sel(s.selection)].join('|');
const note = n => !n ? 'nil' : [n.key, n.title, n.route, n.time, n.body.replace(/\n/g, '\\n'), b(n.pickup)].join('|');
const train = t => !t ? 'nil' : [t.id, t.departure, t.previousTrainGap, t.station, t.track].join('|');
const track = t => `${t.number}${b(t.present)}${b(t.visible)}[${t.headers.join('¦')}]` + t.rows.map(r => `{${r.join('¦')}}`).join('');
const utf8 = s => new TextDecoder().decode(Uint8Array.from(atob(s), c => c.charCodeAt(0)));
class Missing extends Error {}
const need = v => { if (!v) throw new Missing(); return v; };
let plan, duty, board, other;
function rule(f) {
  const n = i => Number(f[i]);
  switch (f[0]) {
    case 'C': { const t = M.departureMs(f[1], n(2)); return [t, M.display(t, n(2)), M.displayExact(t, n(2)), M.clock(t)].join('|'); }
    case 'P': { const p = M.project(n(1), n(2), n(3)); return p.timeMs + '|' + p.laps; }
    case 'H': { board = null; const p = M.parseBoard(utf8(f[1])); board = p; return [p.mdm, p.footer, track(p.via1), track(p.via2)].join('#'); }
    case 'HO': other = null; other = M.parseBoard(utf8(f[1])); return 'ok';
    case 'F': return board ? [M.find(board, f[1]), M.find(board, f[1], 1), M.find(board, f[1], 2)].map(train).join('#') : 'nil#nil#nil';
    case 'M': return b(M.exceedsMdm(f[1], f[2]));
    case 'S': { plan = null; duty = null; const p = plan = new M.Plan(f[1], f[2]); return [p.webKey, p.identity, ...p.segments.map((s, i) => p.minute(s.start) + b(p.sameTrainTransfer(i)) + b(p.oppositeTransfer(i)))].join('|'); }
    case 'T': duty = null; duty = new M.Duty(need(plan), f[1] === '1'); return 'ok';
    case 'R': need(duty).resumeAt(n(1)); return 'ok';
    case 'A': return snap(need(duty).at(n(1))) + '#' + sel(need(plan).at(n(1))) + '#' + plan.viewerIndex(n(1));
    case 'O': return b(need(duty).observe(n(1), f[2], f[3], f[4], f[5] === '1', n(6)));
    case 'K': { const r = need(duty).selectRow(n(1), n(2)); return b(r) + b(duty.previewOnly); }
    case 'B': return b(need(duty).confirmBoarded(n(1), n(2)));
    case 'N': return need(plan).noticesAt(n(1), n(2)).map(x => note(x) + ';').join('');
    case 'L': {
      const s = (need(plan), need(duty)).at(n(1)), t = { id: f[5], departure: '', previousTrainGap: '', station: 'La Pau', track: 'Via 1' };
      const live = w => note(M.liveTrainNotice(plan, s, t, n(2), n(3), n(1), n(4), w));
      let x = live(true) + '#' + live(false) + '#' + b(M.inAlertWindow(n(3), n(1), n(4))) + b(M.shouldRearm(n(3), n(1), n(4))) + b(M.noticeExpired(n(3), n(1)));
      for (let i = 0; i < 6; i++) for (const k of ['transfer-', 'live-train-', 'live-connection-']) x += b(M.isRelevant(k + i, n(1), true, plan, s));
      return x;
    }
    case 'X': return M.connections(need(board), need(other), f[1], n(2), n(3), n(4), n(5)).map(o => [o.train, o.departure, o.passage, o.margin, o.previousTrainGap].join('/') + ';').join('');
    default: return '?';
  }
}
async function lines(url) { const t = await (await fetch(url)).text(); return t.split('\n').filter(l => l !== ''); }
async function rules(seed) {
  const script = await lines(`/regles/guio-${seed}.tsv`), java = await lines(`/regles/java-${seed}.tsv`), diff = [];
  let bad = 0;
  script.forEach((l, i) => {
    const f = l.split('\t');
    let r;
    try { r = rule(f); } catch (e) { r = e instanceof Missing ? 'NUL' : e instanceof M.ParseError || e instanceof M.PlanError ? 'ERR ' + e.message : 'EXC ' + e.stack; }
    if (f[0] + '\t' + r !== java[i]) { bad++; if (diff.length < 4) diff.push({ l: l.slice(0, 300), js: r.slice(0, 500), java: (java[i] || '').slice(0, 500) }); }
  });
  return { ops: script.length, same: script.length === java.length, bad, diff };
}
async function motor(seed) {
  const html = new Map(), boards = new Map(), rest = [], diff = [];
  for (const l of await lines(`/motor/guio-${seed}.tsv`)) { const f = l.split('\t'); if (f[0] === 'H') html.set(f[1], f[2]); else rest.push(f); }
  const java = await lines(`/motor/java-${seed}.tsv`);
  let k = 0, bad = 0, seconds = 0, reads = 0, alertsN = 0;
  for (let i = 0; i < rest.length;) {
    const d = rest[i++], actions = [], fetches = [];
    for (; i < rest.length && rest[i][0] !== 'D'; i++) (rest[i][0] === 'A' ? actions : fetches).push(rest[i]);
    const settings = Object.assign(M.newSettings(), { enabled: d[3] === '1', margin: +d[4] });
    const sink = { active: [], log: [], post(n, silent) { this.active = this.active.filter(x => x.tag !== n.tag); this.active.push(n); this.log.push((silent ? '~' : '!') + n.tag); if (!silent) alertsN++; return true; }, cancel(t) { this.active = this.active.filter(x => x.tag !== t); this.log.push('x' + t); } };
    let engine = null, alerts = null, a = 0, r = 0;
    const fresh = () => { if (!engine) { alerts = new M.Alerts(settings, sink); engine = new M.Engine(alerts); } };
    const fetchBoard = (stop, now) => {
      const f = fetches[r++];
      if (!f || +f[1] !== now || +f[2] !== stop) throw new Error(`CONSULTA DIVERGENT ${now} ${stop} ${f}`);
      reads++;
      if (f[3] === 'denied') throw 'accessDenied';
      if (f[3] === 'offline') throw 'offline';
      if (!boards.has(f[3])) boards.set(f[3], M.parseBoard(utf8(html.get(f[3]))));
      return boards.get(f[3]);
    };
    const poll = now => {
      const q = engine && engine.dequeuePoll(now);
      if (!q) return null;
      try { const x = fetchBoard(q.stop, now), y = q.kind === M.KIND.connection ? fetchBoard(q.destination, now) : null; return [q, { reading: M.interpret(q, x, y, now) }]; }
      catch (e) { if (typeof e !== 'string') throw e; return [q, { failure: e }]; }
    };
    for (let now = +d[1]; now <= +d[2]; now += 1000) {
      while (a < actions.length && +actions[a][1] === now) {
        const f = actions[a++];
        if (f[2] === 'service') { fresh(); engine.startService(new M.Plan(f[3], f[4]), f[5] === '1', now); }
        else if (f[2] === 'manual') { fresh(); engine.startManual(f[3], +f[4], +f[5], null, now); }
        else if (f[2] === 'row') { if (engine) engine.selectRow(+f[3], f[4], now); }
        else if (f[2] === 'stop') { if (engine) { engine.stopTracking(); engine = null; } }
        else if (f[2] === 'alerts') { settings.enabled = f[3] === '1'; settings.margin = +f[4]; if (engine) engine.updateAlerts(now); }
        else if (f[2] === 'dismiss') sink.active = [];
      }
      const first = poll(now);
      if (engine) { engine.tick(now); if (first) engine.complete(first[0], first[1], now); }
      for (let p; (p = poll(now));) engine.complete(p[0], p[1], now);
      if (engine && engine.stopped) engine = null;
      let text = 'aturat';
      if (engine) {
        const s = engine.status(now), y = engine.eye(now), u = engine.snapshot(now);
        text = [engine.mode, s.title, s.summary, s.details, y.train, y.station, y.track, y.countdown, y.label, y.clock, y.headway, y.exceedsMdm, y.laps, y.waitingStop, u ? [u.photoRow, u.pickupRow, u.waiting, u.preview, u.source].join() : ''].join('¦');
      }
      const shown = sink.active.map(n => [n.tag, n.title, n.route, n.body, n.passageAt].join('¦')).sort().join('‖');
      const line = (now + '\t' + text + '\t' + shown + '\t' + sink.log.join()).replace(/\n/g, '\\n');
      sink.log = [];
      if (line !== java[k]) { bad++; if (diff.length < 3) diff.push({ js: line, java: java[k] }); }
      k++; seconds++;
    }
    if (r !== fetches.length) throw new Error('Consultes de més');
  }
  return { seconds, reads, alerts: alertsN, same: k === java.length, bad, diff };
}
