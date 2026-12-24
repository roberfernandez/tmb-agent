/* Motor d'El meu servei en JavaScript. Port de miralin-corporatiu-ios
 * (ServeiMotorCore), que al seu torn és un port del motor Android. Cap regla
 * nova: el temps, la xarxa i la pantalla arriben sempre com a paràmetre.
 * Única dependència del navegador: DOMParser, a parseBoard(). */
'use strict';
const Motor = (() => {
  // ---------- Equivalències amb Java ----------
  const trim = s => s.replace(/^[\u0000-\u0020]+|[\u0000-\u0020]+$/g, '');
  const two = n => (n < 10 ? '0' : '') + n;
  const fdiv = (a, b) => Math.floor(a / b);
  const hashHex = s => { let h = 0; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return (h >>> 0).toString(16); };
  const int32 = s => { if (!/^[+-]?[0-9]+$/.test(s)) return null; const n = Number(s); return n >= -2147483648 && n <= 2147483647 ? n : null; };

  // ---------- Hora civil de Barcelona ----------
  const zone = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
  const offsets = new Map();
  function offsetAt(s) {
    const slot = fdiv(s, 900); // els canvis d'hora cauen sempre en quarts
    let o = offsets.get(slot);
    if (o === undefined) {
      const at = slot * 900, p = {};
      for (const x of zone.formatToParts(new Date(at * 1000))) p[x.type] = Number(x.value);
      o = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) / 1000 - at;
      if (offsets.size > 5000) offsets.clear();
      offsets.set(slot, o);
    }
    return o;
  }
  function localOf(ms) { const s = fdiv(ms, 1000), offset = offsetAt(s), l = s + offset, days = fdiv(l, 86400); return { days, seconds: l - days * 86400, offset }; }
  function epochSeconds(days, seconds, preferred) {
    const wall = days * 86400 + seconds;
    const valid = [offsetAt(wall - 86400), offsetAt(wall + 86400)].filter(o => offsetAt(wall - o) === o);
    if (preferred != null && valid.includes(preferred)) return wall - preferred;
    return wall - (valid.length ? valid[0] : offsetAt(wall - 86400));
  }
  function daysOf(iso) {
    if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(iso)) return null;
    const [y, m, d] = iso.split('-').map(Number), t = new Date(0);
    t.setUTCFullYear(y, m - 1, d);
    return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? t.getTime() / 86400000 : null;
  }
  const isoOf = days => new Date(days * 86400000).toISOString().slice(0, 10);

  // ---------- OfficialDepartureCountdown ----------
  function departureMs(scheduled, now) {
    if (scheduled == null) return -1;
    const t = trim(scheduled);
    if (!/^[0-9]{2}:[0-9]{2}$/.test(t)) return -1;
    let [h, m] = t.split(':').map(Number);
    if (h === 24 && m === 0) h = 0;
    if (h > 23 || m > 59) return -1;
    const l = localOf(now);
    let target = epochSeconds(l.days, h * 3600 + m * 60, l.offset);
    const ahead = () => fdiv(target * 1000 - now, 1000);
    if (ahead() < -60) {
      if (fdiv(l.seconds, 3600) < 16 || h >= 12) return -1;
      const d = localOf(target * 1000);
      target = epochSeconds(d.days + 1, d.seconds, d.offset);
    }
    return ahead() <= 8 * 3600 ? target * 1000 : -1;
  }
  const clock = ms => { if (ms < 0) return ''; const s = localOf(ms).seconds; return two(fdiv(s, 3600)) + ':' + two(fdiv(s % 3600, 60)); };
  function countdown(target, now, limit, prefix) {
    if (target < 0) return '--';
    const r = Math.max(0, Math.trunc((target - now + 999) / 1000));
    if (r > limit) return '--';
    return r >= 3600 ? `${prefix}${fdiv(r, 3600)}h${two(fdiv(r % 3600, 60))}` : `${prefix}${fdiv(r, 60)}'${two(r % 60)}''`;
  }
  const displayExact = (t, now) => countdown(t, now, 48 * 3600, '');
  const display = (t, now) => countdown(t, now, 8 * 3600, '~');

  // ---------- CorporateProjection ----------
  const LAP = 77 * 60000;
  function project(official, now, takeover) {
    if (official < 0) return { timeMs: -1, laps: 0 };
    if (takeover <= 0) return { timeMs: official, laps: 0 };
    let timeMs = -1, distance = Infinity, laps = 0;
    const nearest = Math.max(0, Math.floor((takeover - official) / LAP + 0.5));
    const first = Math.max(0, Math.trunc((now - 60000 - official + LAP - 1) / LAP));
    const center = Math.min(2147483646, Math.max(nearest, first));
    for (let n = Math.max(0, center - 1); n <= center + 1; n++) {
      const c = official + n * LAP, d = Math.abs(c - takeover);
      if (c >= now - 60000 && d < distance) { distance = d; timeMs = c; laps = n; }
    }
    return { timeMs, laps };
  }

  // ---------- CorporateBoardParser ----------
  class ParseError extends Error {}
  const BLOCK = new Set('html head body frameset script noscript style meta link title frame noframes section nav aside hgroup header footer p h1 h2 h3 h4 h5 h6 ul ol pre div blockquote hr address figure figcaption form fieldset ins del dl dt dd li table caption thead tfoot tbody colgroup col tr th td video audio canvas details menu plaintext template article main svg math center dir applet marquee listing summary br'.split(' '));
  /** Com Element.text() de jsoup: espais normalitzats i separació entre blocs. */
  function text(root, skip) {
    let out = '';
    const space = () => { if (out && !out.endsWith(' ')) out += ' '; };
    (function walk(n) {
      for (let c = n.firstChild; c; c = c.nextSibling) {
        if (c.nodeType === 3 || c.nodeType === 4) {
          const v = c.data.replace(/[ \t\n\f\r\u00a0]+/g, ' ');
          out += out === '' || out.endsWith(' ') ? v.replace(/^ /, '') : v;
        } else if (c.nodeType === 1) {
          const tag = c.localName;
          if (tag === 'script' || tag === 'style' || tag === 'template' || (skip && skip(c))) continue;
          const block = BLOCK.has(tag);
          if (block) space();
          walk(c);
          if (block && c.nextSibling && c.nextSibling.nodeType === 3) space();
        }
      }
    })(root);
    return out.trim();
  }
  const noise = e => e.classList.contains('ui-column-title') || e.classList.contains('ui-helper-hidden') || (e.getAttribute('aria-hidden') || '').trim().toLowerCase() === 'true';
  const cleanText = e => trim(text(e, noise).replace(/[ \t\n\u000b\f\r]+/g, ' ')).slice(0, 220);
  const emptyTrack = number => ({ number, present: false, visible: true, headers: [], rows: [] });
  function parseTrack(doc, id, number) {
    const root = doc.getElementById(id) || doc.getElementById(id + '_data');
    if (!root) return emptyTrack(number);
    let visible = true;
    for (let a = root; a; a = a.parentElement) {
      const style = (a.getAttribute('style') || '').replace(/\s/g, '').toLowerCase();
      if (a.hasAttribute('hidden') || a.classList.contains('ui-helper-hidden') || a.getAttribute('aria-hidden') === 'true' || style.includes('display:none')) { visible = false; break; }
    }
    let table = root.localName === 'table' ? root : root.querySelector('table');
    if (!table) {
      if (root.localName !== 'tbody') throw new ParseError(`L'estructura de la taula de la via ${number} ha canviat.`);
      table = root.parentElement;
    }
    if (!table) throw new ParseError(`Taula de la via ${number} no disponible.`);
    const head = table.querySelector('thead'), body = table.querySelector('tbody');
    const headers = head ? [...head.querySelectorAll('th')].map(th => cleanText(th) || ' ') : [];
    if (!body) throw new ParseError(`La taula de la via ${number} no conté files de dades.`);
    const rows = [];
    for (const tr of body.querySelectorAll('tr')) {
      let empty = tr.classList.contains('ui-datatable-empty-message');
      const cells = [];
      for (const td of tr.children) if (td.localName === 'td') {
        if (td.classList.contains('ui-datatable-empty-message')) empty = true;
        cells.push(cleanText(td));
      }
      if (empty) continue;
      if (cells.some(c => c !== '')) rows.push(cells);
      if (rows.length > 150) throw new ParseError(`Taula de la via ${number} massa gran.`);
    }
    return { number, present: true, visible, headers, rows };
  }
  function readMdm(doc, all) {
    const m = /\bMDM\s*:?\s*([0-9]{1,3}:[0-5][0-9])(?![:0-9])/i.exec(all);
    if (m) return m[1];
    for (const cell of doc.querySelectorAll('th, td')) {
      const table = cell.closest('table');
      if (!table || !/^MDM\s*:?$/i.test(text(cell))) continue;
      const row = cell.parentElement, index = [...row.children].indexOf(cell);
      for (const tr of table.querySelectorAll('tr')) {
        if (tr === row || tr.children.length <= index) continue;
        const v = text(tr.children[index]);
        if (tr.closest('table') === table && /^[0-9]{1,3}:[0-5][0-9]$/.test(v)) return v;
      }
    }
    return '';
  }
  function parseBoard(html) {
    if (html == null || !trim(html)) throw new ParseError('Resposta HTML buida.');
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const via1 = parseTrack(doc, 'indexForm:tableArrivals1', 1), via2 = parseTrack(doc, 'indexForm:tableArrivals2', 2);
    if (!via1.present && !via2.present) throw new ParseError("No s'han trobat les taules del Miralín corporatiu. Pot haver canviat la pàgina o la sessió.");
    const all = text(doc.documentElement);
    const footer = [/\b(?:DESCONNECTADA|CONNECTADA)\b/i, /[Ll](?:[Ii]|í)[Nn][Ii][Aa]\s+(?:[Oo][Kk]|[Kk][Oo])/, /Trens\s*:\s*[0-9]+/i, /Ind\.?\s*Reg\.?\s*:\s*[0-9]+/i]
      .map(r => (r.exec(all) || [''])[0]).join('|');
    return { via1, via2, mdm: readMdm(doc, all), footer };
  }
  function intervalSeconds(v) { const t = v == null ? '' : trim(v); if (!/^[0-9]{1,3}:[0-5][0-9]$/.test(t)) return -1; const p = t.split(':').map(Number); return p[0] * 60 + p[1]; }
  function exceedsMdm(headway, mdm) { const limit = intervalSeconds(mdm); return limit > 0 && intervalSeconds(headway) > limit; }

  // ---------- CorporateTrainSelection ----------
  const canonicalId = id => /^[MP]4[0-9]{2}$/.test(id) ? id.slice(1) : /^[MP][0-9]{2}$/.test(id) ? '4' + id.slice(1) : id;
  function onTrack(track, sought) {
    if (!track.present) return null;
    const canonical = canonicalId(sought);
    let alias = null;
    for (const c of track.rows) {
      if (c.length < 4) continue;
      const id = trim(c[0]).toUpperCase();
      if (canonicalId(id) !== canonical) continue;
      const t = { id, departure: c[1], previousTrainGap: c[2], station: c[3], track: c.length > 4 && trim(c[4]) ? trim(c[4]) : 'Via ' + track.number };
      if (id === sought) return t;
      alias = alias || t;
    }
    return alias;
  }
  function find(board, id, via) {
    const s = trim(id).toUpperCase();
    if (!s) return null;
    if (via === undefined) return onTrack(board.via1, s) || onTrack(board.via2, s);
    return via === 1 ? onTrack(board.via1, s) : via === 2 ? onTrack(board.via2, s) : null;
  }

  // ---------- CorporateServicePlan ----------
  const FIRST = 413, LAST = 434;
  const NAMES = ['La Pau', 'Besòs', 'Besòs Mar', 'El Maresme · Fòrum', 'Selva de Mar', 'Poblenou', 'Llacuna', 'Bogatell', 'Ciutadella · Vila Olímpica', 'Barceloneta', 'Jaume I', 'Urquinaona', 'Passeig de Gràcia', 'Girona', 'Verdaguer', 'Joanic', 'Alfons X', 'Guinardó · Hospital de Sant Pau', 'Maragall', 'Llucmajor', 'Via Júlia', 'Trinitat Nova'];
  const KIND = { idle: 0, pickup: 1, driving: 2, transfer: 3, transferPickup: 4, connection: 5 };
  const validTrain = v => /^4[0-9]{2}$/.test(v);
  const validStop = v => validTrain(v) && +v >= FIRST && +v <= LAST;
  const validVia = v => v === '1' || v === '2';
  const terminal = s => s === FIRST || s === LAST;
  const stationName = c => validStop(String(c)) ? NAMES[+c - FIRST] : String(c);
  const directionVia = (a, b) => !validStop(a) || !validStop(b) || a === b ? 0 : +b > +a ? 1 : 2;
  const selection = o => Object.assign(o, { watchesTrain: o.kind !== KIND.idle && o.kind !== KIND.transfer });
  class PlanError extends Error {}

  class Plan {
    constructor(date, schedule) {
      if (schedule.length > 16000) throw new PlanError('Data o horari del servei no vàlids.');
      const days = daysOf(date);
      if (days === null) throw new PlanError('Data del servei incorrecta.');
      this.date = date;
      this.dayStart = epochSeconds(days, 0, null) * 1000;
      this.segments = [];
      for (const entry of schedule.split(';')) {
        const p = entry.split(',');
        if (p.length !== 8) continue;
        const start = int32(p[0]), end = int32(p[1]);
        if (start === null || end === null) continue;
        const [, , type, from, to, train, via, out] = p;
        if (!(start >= 0 && end > start && end <= 2879 && ['CON', 'EST', 'TRA'].includes(type) && validStop(from) && validStop(to))) continue;
        if (type === 'CON' && !(validTrain(train) && validVia(via) && (validVia(out) || out === 'RET'))) continue;
        this.segments.push({ start, end, type, from, to, train, via, out, driving: type === 'CON', raw: [start, end, type, from, to, train, via, out].join() });
      }
      if (!this.segments.some(s => s.driving)) throw new PlanError("L'horari no conté cap tram de conducció vàlid.");
      this.webKey = hashHex(date + '|' + this.segments.map(s => s.raw).join(';'));
      this.identity = hashHex([date, ...this.segments.map(s => s.raw)].join('|'));
    }
    minute(m) { return this.dayStart + m * 60000; }
    sameTrainTransfer(i) {
      const t = this.segments[i], d = this.segments[i + 1];
      return !!t && !!d && t.type === 'TRA' && d.driving && t.end === d.start && t.to === d.from && (terminal(+d.from) || String(directionVia(t.from, t.to)) === d.via);
    }
    oppositeTransfer(i) {
      const t = this.segments[i], d = this.segments[i + 1];
      if (!t || !d) return false;
      const via = directionVia(t.from, t.to);
      return t.type === 'TRA' && d.driving && t.to === d.from && t.end === d.start && via !== 0 && !terminal(+d.from) && String(via) !== d.via;
    }
    noticesAt(now, margin) {
      const out = [];
      this.segments.forEach((r, i) => {
        if (r.type !== 'TRA' || this.oppositeTransfer(i) || this.sameTrainTransfer(i) || !inAlertWindow(this.minute(r.start), now, margin)) return;
        const from = stationName(r.from), via = directionVia(r.from, r.to), time = two(fdiv(r.start, 60) % 24) + ':' + two(r.start % 60);
        out.push(notice('transfer-' + i, 'TRASLLAT', via === 0 ? from : from + ' → ' + stationName(r.to), time, 'Surt a les ' + time + (via === 0 ? '' : ' · Via ' + via) + ' · segons servei', false));
      });
      return out;
    }
    viewerIndex(now) {
      let next = -1;
      for (let i = 0; i < this.segments.length; i++) {
        const s = this.minute(this.segments[i].start);
        if (s <= now && now < this.minute(this.segments[i].end)) return i;
        if (next === -1 && s > now) next = i;
      }
      return next;
    }
    selectionFor(i, driving) {
      const c = this.segments[i];
      if (!c || !c.driving) return null;
      const stop = +(driving ? c.to : c.from);
      return selection({ train: c.train, stop, via: terminal(stop) ? 0 : +(driving && validVia(c.out) ? c.out : c.via), driving, takeoverAt: this.minute(driving ? c.end : c.start), kind: driving ? KIND.driving : KIND.pickup, row: i, origin: +c.from, destination: +c.to });
    }
    transferSelection(i) { const r = this.segments[i]; return selection({ train: '', stop: +r.from, via: directionVia(r.from, r.to), driving: false, takeoverAt: this.minute(r.start), kind: KIND.transfer, row: i, origin: +r.from, destination: +r.to }); }
    idleSelection(i, stop, at) { return selection({ train: '', stop, via: 0, driving: false, takeoverAt: at, kind: KIND.idle, row: i, origin: stop, destination: +this.segments[i].to }); }
    at(now) {
      let active = -1, next = -1, nextStart = Infinity, end = -Infinity;
      this.segments.forEach((r, i) => {
        if (!r.driving) return;
        const s = this.minute(r.start), f = this.minute(r.end);
        end = Math.max(end, f);
        if (s <= now && now < f) active = i; else if (s > now && s < nextStart) { next = i; nextStart = s; }
      });
      return now >= end ? null : active >= 0 ? this.selectionFor(active, true) : next >= 0 ? this.selectionFor(next, false) : null;
    }
  }

  // ---------- ConnectionOptions ----------
  function terminalDeparture(board, id) {
    const a = board.via1.visible ? find(board, id, 1) : null, b = board.via2.visible ? find(board, id, 2) : null;
    return !a ? b : !b || a.departure === b.departure ? a : null;
  }
  function connections(origin, dest, relay, originStop, via, plannedRelay, now) {
    const handover = find(dest, relay, 3 - via);
    if (!handover) return [];
    const deadline = departureMs(handover.departure, now);
    if (deadline <= now || project(deadline, now, plannedRelay).laps !== 0) return [];
    const platform = via === 1 ? dest.via1 : dest.via2, out = [], seen = new Set();
    if (!platform.present || !platform.visible) return [];
    for (const c of platform.rows) {
      if (c.length < 4) continue;
      const id = canonicalId(trim(c[0]).toUpperCase());
      if (!validTrain(id) || seen.has(id)) continue;
      seen.add(id);
      if (id === relay) continue;
      const a = terminal(originStop) ? terminalDeparture(origin, id) : find(origin, id, via), b = find(dest, id, via);
      if (!a || !b) continue;
      const departure = departureMs(a.departure, now), passage = departureMs(b.departure, now);
      if (departure > now && passage > departure && passage < deadline) out.push({ train: id, departure, passage, margin: deadline - passage, previousTrainGap: a.previousTrainGap });
    }
    return out.sort((x, y) => x.departure - y.departure);
  }

  // ---------- ServiceAlertPolicy ----------
  const FRESH = 60000;
  const marginMs = m => Math.max(1, Math.min(120, m)) * 60000;
  function inAlertWindow(event, now, margin) { const left = event - now, m = marginMs(margin); return left <= m && left >= m - 10000; }
  const shouldRearm = (event, now, margin) => event - now > marginMs(margin) + 10000;
  const noticeExpired = (passage, now) => passage <= 0 || now >= passage + 60000;
  const notice = (key, title, route, time, details, pickup) => ({ key, title, route, time, body: route + '\n' + details, pickup });
  function liveTrainNotice(plan, s, live, receivedAt, departureAt, now, margin, requireWindow = true) {
    if (!s || !live || !s.waiting || s.driving || s.preview || s.source === 'transfer-aboard') return null;
    const kind = s.selection.kind;
    if ((kind !== KIND.pickup && kind !== KIND.transferPickup) || departureAt < plan.minute(plan.segments[0].start) || receivedAt <= 0 || now - receivedAt > FRESH || departureAt <= 0) return null;
    const p = project(departureAt, now, s.selection.takeoverAt);
    if (p.timeMs !== departureAt || p.laps !== 0 || (requireWindow && !inAlertWindow(departureAt, now, margin)) || noticeExpired(departureAt, now)) return null;
    const d = plan.segments[s.pickupRow];
    if (!d || !d.driving || d.train !== s.train || canonicalId(live.id) !== canonicalId(s.train)) return null;
    const origin = stationName(d.from), time = clock(departureAt);
    const route = kind === KIND.transferPickup ? stationName(s.selection.origin) + ' → ' + origin : origin + (s.selection.via > 0 ? ' · Via ' + s.selection.via : '');
    return notice('live-train-' + s.pickupRow, 'TREN ' + s.train, route, time, 'Previsió de Miralín corporatiu ' + time, true);
  }
  function isRelevant(key, now, enabled, plan, s) {
    if (!enabled || !plan || !s || s.driving) return false;
    const m = /^(transfer-|live-train-|live-connection-)(.*)$/s.exec(key);
    if (!m) return false;
    const n = int32(m[2]), r = n === null ? -1 : n;
    if (m[1] === 'transfer-') return !!plan.segments[r] && plan.segments[r].type === 'TRA' && now < plan.minute(plan.segments[r].end) && s.selection.kind === KIND.transfer && s.selection.row === r;
    return s.waiting && s.pickupRow === r && (m[1] !== 'live-train-' || s.source !== 'transfer-aboard');
  }

  // ---------- CorporateDutyTracker ----------
  const GRACE = 90 * 60000;
  const normal = t => t.normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g, '');
  const sameStation = (a, b) => { const n = normal(a); return n !== '' && n === normal(b); };
  const sameTrack = (reported, expected) => { const t = trim(reported.toLowerCase()); return t === expected || (/^via[ \t\n\u000b\f\r]*([12])$/.exec(t) || [])[1] === expected; };

  class Duty {
    constructor(plan, previewOnly = false) {
      this.plan = plan; this.rows = plan.segments; this.previewOnly = previewOnly;
      const n = this.rows.length;
      this.boarded = Array(n).fill(false); this.skipped = Array(n).fill(false); this.arrived = Array(n).fill(false); this.evidence = Array(n).fill(null);
      this.linked = -1; this.riding = false; this.approachAt = -1; this.pendingDriving = -1; this.pendingRow = -1; this.selectedRow = -1; this.selectedAt = -1;
      this.reset();
    }
    reset() { this.seenRow = -1; this.consecutive = 0; this.lastSeenAt = -1; }
    start(i) { return this.plan.minute(this.rows[i].start); }
    end(i) { return this.plan.minute(this.rows[i].end); }
    selectRow(now, index) {
      const row = this.rows[index];
      if (!Number.isInteger(index) || !row) return false;
      if (now < this.start(0) - GRACE || now > this.end(this.rows.length - 1) + GRACE || (row.driving && now < this.start(index) - 30 * 60000)) this.previewOnly = true;
      for (let i = 0; i < index; i++) if (this.rows[i].driving && !this.boarded[i]) this.skipped[i] = true;
      this.pendingRow = -1; this.pendingDriving = -1;
      if (row.driving) { this.boarded[index] = true; this.arrived[index] = false; this.evidence[index] = 'manual'; }
      this.linked = -1; this.approachAt = -1; this.riding = false;
      if (this.plan.sameTrainTransfer(index)) { this.linked = index; this.riding = true; }
      this.selectedRow = index; this.selectedAt = now;
      this.reset();
      return true;
    }
    confirmed(i) { return this.evidence[i] === 'corporate' || this.evidence[i] === 'manual'; }
    manualActive(now) {
      const k = this.selectedRow;
      if (k < 0) return false;
      const c = this.rows[k];
      if (c.driving) return !this.arrived[k];
      if (c.type === 'TRA') {
        const f = this.end(k);
        if (this.selectedAt >= f || now < f) return true;
        this.selectedRow = -1;
        return false;
      }
      for (let i = k + 1; i < this.rows.length; i++) if (this.rows[i].driving && this.confirmed(i)) { this.selectedRow = -1; return false; }
      for (let i = k + 1; i < this.rows.length; i++) if (this.start(i) > this.selectedAt && now >= this.start(i) && (!this.rows[i].driving || this.confirmed(i))) { this.selectedRow = -1; return false; }
      return true;
    }
    resumeAt(now) {
      if (this.previewOnly) return;
      for (let i = 0; i < this.rows.length; i++) {
        if (now < this.start(i)) return;
        if (now >= this.end(i)) continue;
        if (this.rows[i].driving) { this.boarded[i] = true; this.evidence[i] = 'schedule-resume'; this.pendingDriving = i; }
        else if (this.plan.sameTrainTransfer(i)) { this.linked = i; this.riding = true; }
        return;
      }
    }
    at(now) {
      const rows = this.rows;
      let con = -1, tra = -1, est = -1, next = -1, last = -1, nextStart = Infinity;
      for (let i = 0; i < rows.length; i++) {
        const s = this.start(i);
        if (s <= now && now < this.end(i)) { if (rows[i].type === 'CON') con = i; else if (rows[i].type === 'TRA') tra = i; else est = i; }
        if (s > now && s < nextStart) { next = i; nextStart = s; }
        if (rows[i].driving && s <= now) last = i;
      }
      const sel = this.selectedRow;
      if (now >= this.end(rows.length - 1) + GRACE && !this.previewOnly && !(sel >= 0 && rows[sel].driving && !this.arrived[sel])) return null;
      if (!this.previewOnly && (this.pendingDriving < 0 || this.arrived[this.pendingDriving]) && (sel < 0 || !rows[sel].driving)) {
        let c = tra;
        if (est >= 0 && c < 0) c = est + 1;
        if (c < 0 && con >= 0) c = con - 1;
        if (this.linked < 0 && this.plan.sameTrainTransfer(c) && !this.boarded[c + 1] && !this.skipped[c + 1] && (sel < 0 || sel === c || sel === c - 1)) this.linked = c;
        if (this.linked >= 0 && !this.boarded[this.linked + 1] && !this.manualActive(now)) return this.linkedSnapshot(this.linked, -1);
      }
      if (this.manualActive(now)) {
        const k = this.selectedRow, c = rows[k];
        if (c.driving) return this.drivingSnapshot(now, k);
        if (c.type === 'TRA') return this.transferSnapshot(now, k, k);
        const f = this.nextOperational(k);
        if (f >= 0) return rows[f].driving ? this.drivingSnapshot(now, f) : this.transferSnapshot(now, f, k);
        return this.idleSnapshot(now, k, +c.from, this.end(k), 'manual-station');
      }
      let focus = tra < 0 || (con >= 0 && this.boarded[con]) ? con : -1;
      const pr = this.pendingRow, pd = this.pendingDriving;
      if (tra < 0 && pr >= 0 && !this.boarded[pr] && !this.skipped[pr]) focus = pr;
      if (pd >= 0 && !this.arrived[pd]) focus = pd;
      if (focus >= 0) return this.arrived[focus] ? this.idleSnapshot(now, focus, +rows[focus].to, this.end(focus), 'driving-arrived') : this.drivingSnapshot(now, focus);
      if (pd >= 0 && this.arrived[pd] && now < this.end(pd)) return this.idleSnapshot(now, pd, +rows[pd].to, this.end(pd), 'driving-arrived');
      if (tra >= 0) { this.pendingRow = -1; return this.transferSnapshot(now, tra, tra); }
      if (est >= 0) {
        const f = this.nextOperational(est);
        if (f >= 0) return rows[f].driving ? this.pickupSnapshot(now, f) : this.transferSnapshot(now, f, est);
        return this.idleSnapshot(now, est, +rows[est].from, this.end(est), 'station');
      }
      if (next >= 0) return rows[next].driving ? this.pickupSnapshot(now, next) : rows[next].type === 'TRA' ? this.transferSnapshot(now, next, next) : this.idleSnapshot(now, next, +rows[next].from, this.start(next), 'next-activity');
      if (pr >= 0 && !this.boarded[pr] && !this.skipped[pr] && now < this.end(pr) + GRACE) return this.pickupSnapshot(now, pr);
      if (this.previewOnly && last >= 0) return this.pickupSnapshot(now, last);
      return null;
    }
    nextOperational(after) { for (let i = after + 1; i < this.rows.length; i++) if (this.rows[i].type !== 'EST') return i; return -1; }
    waitingRow(drive) {
      for (let i = drive - 1; i >= 0; i--) { if (this.rows[i].type === 'EST' && this.rows[i].from === this.rows[drive].from) return i; if (this.rows[i].driving) break; }
      return Math.max(0, drive - 1);
    }
    drivingSnapshot(now, i) {
      const r = this.rows[i], driving = this.boarded[i] && !this.arrived[i];
      if (!driving && !this.skipped[i] && !this.boarded[i]) this.pendingRow = i; else if (this.pendingRow === i || driving) this.pendingRow = -1;
      if (driving) this.pendingDriving = i;
      const manual = this.manualActive(now);
      return { photoRow: manual ? this.selectedRow : driving ? i : this.waitingRow(i), pickupRow: i, waiting: !driving, driving, train: r.train, from: r.from, plannedStart: this.start(i), source: this.previewOnly ? 'preview' : manual ? 'manual-row' : driving ? this.evidence[i] || '' : 'waiting', preview: this.previewOnly, selection: this.plan.selectionFor(i, driving) };
    }
    pickupSnapshot(now, i) {
      if (!this.boarded[i] && !this.skipped[i]) this.pendingRow = i; else if (this.pendingRow === i) this.pendingRow = -1;
      const r = this.rows[i];
      return { photoRow: this.manualActive(now) ? this.selectedRow : this.waitingRow(i), pickupRow: i, waiting: true, driving: false, train: r.train, from: r.from, plannedStart: this.start(i), source: this.previewOnly ? 'preview' : 'waiting', preview: this.previewOnly, selection: this.plan.selectionFor(i, false) };
    }
    linkedSnapshot(i, explicit) {
      if (this.linked !== i) { this.linked = i; this.riding = false; this.approachAt = -1; }
      const leg = this.rows[i], drive = this.rows[i + 1], origin = +leg.from;
      const photo = explicit >= 0 ? explicit : !this.riding && i > 0 && this.rows[i - 1].type === 'EST' ? i - 1 : i;
      const target = this.riding ? this.plan.selectionFor(i + 1, false)
        : selection({ train: drive.train, stop: origin, via: terminal(origin) ? 0 : directionVia(leg.from, leg.to), driving: false, takeoverAt: this.start(i), kind: KIND.transferPickup, row: i, origin, destination: +leg.to });
      return { photoRow: photo, pickupRow: i + 1, waiting: true, driving: false, train: drive.train, from: drive.from, plannedStart: target.takeoverAt, source: this.riding ? 'transfer-aboard' : 'transfer-wait', preview: false, selection: target };
    }
    transferSnapshot(now, i, activity) {
      let s = this.plan.transferSelection(i);
      const manual = this.manualActive(now);
      if (!this.previewOnly && this.plan.sameTrainTransfer(i) && !this.boarded[i + 1] && !this.skipped[i + 1]) return this.linkedSnapshot(i, manual ? this.selectedRow : -1);
      if (this.plan.oppositeTransfer(i)) s = selection({ train: this.rows[i + 1].train, stop: s.origin, via: s.via, driving: false, takeoverAt: this.start(i + 1), kind: KIND.connection, row: i, origin: s.origin, destination: s.destination });
      return { photoRow: manual ? this.selectedRow : activity, pickupRow: i, waiting: true, driving: false, train: '', from: this.rows[i].from, plannedStart: s.takeoverAt, source: manual ? 'manual-row' : 'transfer', preview: this.previewOnly, selection: s };
    }
    idleSnapshot(now, row, stop, at, source) {
      return { photoRow: this.manualActive(now) ? this.selectedRow : row, pickupRow: row, waiting: false, driving: false, train: '', from: String(stop), plannedStart: at, source, preview: this.previewOnly, selection: this.plan.idleSelection(row, stop, at) };
    }
    observe(now, train, location, track, unambiguous, departureAt = -1) {
      const s = this.at(now);
      if (this.previewOnly || !s || !unambiguous || s.train !== train) { this.reset(); return false; }
      const i = s.pickupRow, r = this.rows[i];
      if (s.selection.kind === KIND.transferPickup) return this.observeTransfer(now, s.selection, location, track, departureAt);
      let ok = false;
      if (s.waiting) ok = now >= this.start(0) && (this.riding || now >= s.plannedStart - 20 * 60000) && sameStation(location, stationName(r.from)) && (terminal(+r.from) || sameTrack(track, r.via));
      else if (s.driving) ok = now >= this.end(i) - LAP / 2 && sameStation(location, stationName(r.to)) && (terminal(+r.to) || sameTrack(track, validVia(r.out) ? r.out : r.via));
      if (!ok) { this.reset(); return false; }
      const gap = now - this.lastSeenAt;
      this.consecutive = this.seenRow === i && this.lastSeenAt >= 0 && gap >= 7000 && gap <= 45000 ? this.consecutive + 1 : 1;
      this.seenRow = i; this.lastSeenAt = now;
      if (this.consecutive < 2 && !(s.waiting && this.riding && this.linked === i - 1 && !terminal(+r.from))) return false;
      if (s.waiting) {
        this.boarded[i] = true; this.linked = -1; this.approachAt = -1; this.riding = false; this.evidence[i] = 'corporate';
        if (this.selectedRow >= 0 && this.selectedRow < i) this.selectedRow = -1;
        this.pendingDriving = i;
      } else {
        this.arrived[i] = true;
        if (this.selectedRow === i) this.selectedRow = -1;
        if (this.pendingDriving === i) this.pendingDriving = -1;
      }
      this.reset();
      return true;
    }
    observeTransfer(now, t, location, track, departureAt) {
      const direction = t.destination > t.origin ? 1 : -1, index = NAMES.findIndex(n => sameStation(location, n));
      if (index < 0) return false;
      const stop = FIRST + index;
      if (!(stop === t.origin && terminal(stop)) && !sameTrack(track, direction > 0 ? '1' : '2')) return false;
      const offset = (stop - t.origin) * direction;
      const board = () => { this.riding = true; this.selectedRow = -1; this.reset(); return true; };
      if (offset === 0 && now >= this.start(0) && project(now, now, t.takeoverAt).laps === 0) return board();
      if (offset <= 0) {
        const p = project(departureAt, now, t.takeoverAt);
        this.approachAt = offset >= -1 && p.timeMs >= 0 && p.laps === 0 && Math.abs(p.timeMs - now) <= 4 * 60000 ? now : -1;
        return false;
      }
      if (this.approachAt < 0 || now - this.approachAt > 4 * 60000 || (t.destination - stop) * direction < 0) return false;
      return board();
    }
    confirmBoarded(now, row) {
      const s = this.at(now);
      if (!s || s.pickupRow !== row || now < s.plannedStart - 30 * 60000 || !this.rows[row].driving || s.selection.kind === KIND.transferPickup) return false;
      this.linked = -1; this.riding = false; this.approachAt = -1; this.boarded[row] = true; this.evidence[row] = 'manual';
      if (this.selectedRow >= 0 && this.selectedRow < row) this.selectedRow = -1;
      this.reset();
      return true;
    }
  }

  // ---------- ServiceAlerts ----------
  const newSettings = () => ({ enabled: false, margin: 5, planIdentity: '', sent: [] });
  const tagOf = (identity, key) => 'service-' + identity + '-' + key;
  class Alerts {
    /** sink: { active: [], post(avis, silenciós) -> bool, cancel(tag) } */
    constructor(settings, sink, save = () => {}) { this.settings = settings; this.sink = sink; this.save = save; this.wasEnabled = false; this.configured = ''; }
    setOptions(enabled, margin) {
      if (enabled != null) this.settings.enabled = enabled;
      if (margin != null) this.settings.margin = Math.max(1, Math.min(120, margin));
      this.save(this.settings);
    }
    configure(plan) {
      const key = plan ? plan.identity : '', s = this.settings;
      if (key !== this.configured) { this.configured = key; if (key !== s.planIdentity) { s.planIdentity = key; s.sent = []; } }
      if (this.wasEnabled && !s.enabled) s.sent = [];
      this.wasEnabled = s.enabled;
      this.save(s);
    }
    cancelAll() { for (const a of [...this.sink.active]) this.sink.cancel(a.tag); }
    cleanup(now, plan, snapshot) {
      if (snapshot && snapshot.driving) return this.cancelAll();
      for (const a of [...this.sink.active]) {
        const prefix = plan ? tagOf(plan.identity, '') : null, key = prefix && a.tag.startsWith(prefix) ? a.tag.slice(prefix.length) : null;
        if (key === null || (key.startsWith('live-') && noticeExpired(a.passageAt, now)) || !isRelevant(key, now, this.settings.enabled, plan, snapshot)) this.sink.cancel(a.tag);
      }
    }
    active(n, plan, passageAt) { return { tag: tagOf(plan.identity, n.key), title: n.title + ' · ' + n.time, route: n.route, body: n.body, passageAt, pickup: n.pickup }; }
    refresh(n, eventAt, now, plan, snapshot) {
      const s = this.settings;
      if (s.sent.includes(n.key) && shouldRearm(eventAt, now, s.margin)) { s.sent = s.sent.filter(k => k !== n.key); this.save(s); }
      const a = this.active(n, plan, eventAt), shown = this.sink.active.find(x => x.tag === a.tag);
      if (shown && (shown.passageAt !== eventAt || shown.body !== n.body) && isRelevant(n.key, now, s.enabled, plan, snapshot)) this.sink.post(a, true);
    }
    sendOnce(n, passageAt, plan) {
      if (this.settings.sent.includes(n.key)) return;
      const a = this.active(n, plan, passageAt);
      if (n.key.startsWith('live-')) this.sink.cancel(a.tag);
      if (this.sink.post(a, false)) { this.settings.sent.push(n.key); this.save(this.settings); }
    }
  }

  // ---------- ServeiEngine ----------
  const REFRESH = 10000;
  function headway(o) { const v = trim(o); if (!v) return '--'; const m = /^([0-9]{1,3}):([0-9]{2})$/.exec(v); return m ? `${+m[1]}'${m[2]}''` : v; }
  const connectionLine = o => `\n${o.train} · ${clock(o.departure)} → ${clock(o.passage)} · marge ${Math.trunc(o.margin / 60000)} min`;
  const trackNumber = t => trim(t.toLowerCase().startsWith('via') ? t.slice(3) : t);
  function interpret(r, board, other, now) {
    const out = { found: null, departure: null, options: [], mdm: board.mdm };
    if (r.kind === KIND.connection) { if (other) out.options = connections(board, other, r.train, r.stop, r.via, r.plannedRelay, now); return out; }
    let d;
    if (r.via === 0) { const a = find(board, r.train, 1), b = find(board, r.train, 2); d = !a ? b : !b ? a : null; } else d = find(board, r.train, r.via);
    if (!d && r.via === 0 && r.kind === KIND.driving) d = find(board, r.train, r.stop === FIRST ? 2 : 1);
    out.departure = d; out.found = d;
    if (!d && (r.via === 0 || r.kind === KIND.transferPickup || r.kind === KIND.driving)) out.found = find(board, r.train);
    return out;
  }

  class Engine {
    constructor(alerts) {
      Object.assign(this, { alerts, mode: 'manual', plan: null, stopped: false, blocked: false, previewOnly: false, receivedAt: 0, connection: 'Connectant al Miralín corporatiu…', nextPollAt: null, generation: 0, duty: null, viewer: null, manualRow: -1, train: '406', stop: 413, via: 1, takeoverAt: -1, departureAt: -1, kind: KIND.idle, destination: 0, noticeRow: -1, options: [], label: '', mdm: '', last: null, exceeds: false, busy: false });
    }
    get watchesTrain() { return this.kind !== KIND.idle && this.kind !== KIND.transfer; }
    static needsPreview(plan, now) { return new Duty(plan).at(now) === null; }
    startService(plan, preview, now) {
      const reuse = this.duty && this.plan && this.plan.identity === plan.identity && this.previewOnly === preview;
      this.plan = plan; this.previewOnly = preview; this.kind = KIND.idle;
      if (!reuse) { this.duty = new Duty(plan, preview); this.duty.resumeAt(now); }
      this.manualRow = -1; this.viewer = plan; this.mode = 'service';
      if (this.apply(now, false)) this.begin(now);
    }
    startManual(train, stop, via, viewer, now) {
      Object.assign(this, { mode: 'manual', kind: KIND.driving, plan: null, duty: null, previewOnly: false, manualRow: -1, takeoverAt: -1, viewer: viewer || null });
      if (validTrain(train)) this.train = train;
      if (validStop(String(stop))) this.stop = stop;
      if (via === 1 || via === 2) this.via = via;
      if (terminal(this.stop)) this.via = 0;
      this.begin(now);
    }
    begin(now) { this.alerts.configure(this.plan); this.cleanup(now); this.resetReading(); this.blocked = false; this.generation++; this.nextPollAt = this.watchesTrain ? now : null; }
    stopTracking() { this.stopped = true; this.nextPollAt = null; this.alerts.cancelAll(); }
    updateAlerts(now) { this.alerts.configure(this.plan); this.cleanup(now); }
    retryAccess(now) { if (this.blocked) { this.blocked = false; this.nextPollAt = this.watchesTrain ? now : null; } }
    selectRow(row, planKey, now) {
      if (this.mode === 'service' && this.duty) {
        if (planKey != null && planKey !== (this.plan && this.plan.webKey)) return false;
        if (!this.duty.selectRow(now, row)) return false;
        this.previewOnly = this.duty.previewOnly;
        this.apply(now, true);
        this.cleanup(now);
        return true;
      }
      if (this.mode !== 'manual' || !this.viewer || !this.viewer.segments[row]) return false;
      this.manualRow = row;
      return true;
    }
    snapshot(now) { return this.mode === 'service' && this.duty ? this.duty.at(now) : null; }
    viewerRow(now) { if (this.mode === 'manual') return this.manualRow; const s = this.snapshot(now); return s ? s.photoRow : -1; }
    tick(now) {
      if (this.stopped) return;
      if (this.mode === 'service') this.apply(now, true);
      if (!this.stopped) this.tickAlerts(now);
    }
    dequeuePoll(now) {
      if (this.nextPollAt === null || now < this.nextPollAt || this.stopped || this.blocked || this.busy) return null;
      this.nextPollAt = null;
      if (!this.watchesTrain) return null;
      this.busy = true;
      return { train: this.train, stop: this.stop, via: this.via, kind: this.kind, destination: this.destination, plannedRelay: this.takeoverAt, generation: this.generation };
    }
    /** reply: { reading } o { failure: 'accessDenied' | 'offline' } */
    complete(request, reply, now) {
      this.busy = false;
      if (this.stopped) return;
      if (request.generation !== this.generation) { this.nextPollAt = now; return; }
      if (reply.reading) {
        const r = reply.reading;
        this.receivedAt = now; this.options = r.options; this.last = r.found; this.mdm = r.mdm;
        this.exceeds = r.found ? exceedsMdm(r.found.previousTrainGap, r.mdm) : false;
        this.departureAt = r.departure ? departureMs(r.departure.departure, now) : -1;
        this.connection = !r.found ? 'Tren no localitzat a la taula consultada' : !r.departure ? 'No consta SORTIDA per aquesta via' : 'Lectura oficial rebuda';
        if (request.kind !== KIND.connection && this.mode === 'service' && this.duty) {
          const driving = request.kind === KIND.driving;
          let sure = driving && request.via !== 0 ? !!r.found : !!r.departure;
          if (request.kind === KIND.transferPickup) sure = !!r.found;
          if (driving && project(this.departureAt, now, this.takeoverAt).laps > 0) sure = false;
          if (this.duty.observe(now, request.train, r.found ? r.found.station : '', r.found ? r.found.track : '', sure, this.departureAt)) this.apply(now, true);
        }
      } else {
        const denied = reply.failure === 'accessDenied';
        this.connection = denied ? "Accés no disponible · obre l'aplicació" : 'Sense connexió · dades anteriors';
        if (denied) this.blocked = true;
      }
      if (!this.stopped) this.nextPollAt = !this.blocked && this.watchesTrain ? now + REFRESH : null;
    }
    resetReading() { this.last = null; this.receivedAt = 0; this.departureAt = -1; }
    apply(now, refresh) {
      if (!this.plan || this.mode !== 'service') return true;
      const snap = this.duty ? this.duty.at(now) : null;
      if (!snap) { this.stopTracking(); return false; }
      const s = snap.selection;
      if (this.kind === KIND.connection && s.kind === KIND.pickup && s.train === this.train && s.stop === this.destination && s.takeoverAt === this.takeoverAt && this.lastConnection(now)) return true;
      const type = this.plan.segments[snap.photoRow].type;
      this.label = snap.driving ? '' : type === 'CON' ? 'EST' : type;
      if (s.kind === KIND.transferPickup) this.label = 'EST';
      this.noticeRow = s.row;
      const changed = s.train !== this.train || s.stop !== this.stop || s.via !== this.via || s.takeoverAt !== this.takeoverAt || s.kind !== this.kind || s.destination !== this.destination;
      this.takeoverAt = s.takeoverAt;
      if (!changed) return true;
      Object.assign(this, { train: s.train, stop: s.stop, via: s.via, destination: s.destination, options: [], kind: s.kind });
      this.generation++;
      this.resetReading();
      this.connection = this.watchesTrain ? "Canvi d'activitat · consultant TMB…" : 'Esperant el proper moviment del servei…';
      if (refresh && s.watchesTrain && !this.busy && !this.blocked) this.nextPollAt = now;
      return true;
    }
    cleanup(now) { this.alerts.cleanup(now, this.plan, this.snapshot(now)); }
    tickAlerts(now) {
      const plan = this.plan, snap = this.snapshot(now);
      if (this.previewOnly || !this.alerts.settings.enabled || !plan || !snap || snap.driving) return this.cleanup(now);
      const margin = this.alerts.settings.margin, notices = plan.noticesAt(now, margin);
      let forecast = liveTrainNotice(plan, snap, this.last, this.receivedAt, this.departureAt, now, margin, false), eventAt = this.departureAt;
      if (snap.waiting && this.kind === KIND.connection && snap.selection.kind === KIND.connection && this.receivedAt > 0 && now - this.receivedAt <= FRESH) {
        const future = this.options.filter(o => o.departure > now);
        if (future.length) {
          forecast = notice('live-connection-' + snap.pickupRow, 'TREN · enllaç amb el ' + this.train, stationName(this.stop) + ' · Via ' + this.via + ' → ' + stationName(this.destination), clock(future[0].departure), 'Previsions de Miralín corporatiu' + future.map(connectionLine).join(''), true);
          eventAt = future[0].departure;
        }
      }
      if (forecast) { this.alerts.refresh(forecast, eventAt, now, plan, snap); if (inAlertWindow(eventAt, now, margin)) notices.push(forecast); }
      this.cleanup(now);
      for (const n of notices) if (isRelevant(n.key, now, true, plan, snap)) this.alerts.sendOnce(n, n.key.startsWith('live-') ? eventAt : -1, plan);
    }
    lastConnection(now) { const o = this.options[this.options.length - 1]; return o && now - this.receivedAt <= FRESH && o.departure > now ? o : null; }

    status(now) {
      const manual = this.mode === 'manual', fresh = this.receivedAt > 0 && now - this.receivedAt <= FRESH, K = this.kind, station = stationName(this.stop);
      const position = fresh && this.last ? this.last.station + ' · ' + this.last.track : '';
      let title = this.train + (position ? ' · ' + position : ''), txt = manual ? station : 'Fi a ' + station;
      let time = fresh ? (manual ? this.departureAt : project(this.departureAt, now, this.takeoverAt).timeMs) : -1, scheduled = false;
      let gap = fresh && this.last ? this.last.previousTrainGap : '';
      const last = this.lastConnection(now);
      if (!manual && K !== KIND.driving) {
        title = this.label + ' · ' + station + (this.via > 0 ? ' · V' + this.via : '');
        if (K === KIND.connection) {
          txt = last ? 'Últim enllaç: ' + last.train : 'Sense enllaç confirmat';
          time = last ? last.departure : -1; gap = last ? last.previousTrainGap : '';
          if (last) title = this.label + ' · ' + station + ' → ' + stationName(this.destination);
        } else if (this.label === 'TRA' && this.watchesTrain) { title = 'TRA · ' + this.train + ' → ' + station; txt = 'Relleu'; }
        else if (this.watchesTrain) txt = this.train;
        else {
          scheduled = true; time = this.takeoverAt; txt = K === KIND.transfer ? 'Trasllat' : 'Fi';
          if (this.label === 'TRA' && this.plan && this.noticeRow >= 0) { const leg = this.plan.segments[this.noticeRow]; title = 'TRA · ' + station + ' → ' + stationName(leg.to); time = this.plan.minute(leg.end); txt = 'Fi previst'; }
        }
      }
      if (!manual && K === KIND.driving && time < 0) { scheduled = true; time = this.takeoverAt; }
      let summary = txt;
      if (time >= 0) summary += (scheduled ? ' ' : ' ≈') + clock(time) + (scheduled ? ' · segons servei' : ` · en ${Math.max(0, Math.trunc((time - now + 59999) / 60000))} min`);
      else if (this.watchesTrain && K !== KIND.connection) summary += ' · pendent de previsió';
      let details = summary;
      if (!manual && K === KIND.connection && last) { details += '\nRelleu ' + this.train + ' · V' + (3 - this.via); for (const o of this.options) if (o.departure > now) details += connectionLine(o); }
      if (position && !title.includes(position)) details += '\nAra a ' + position;
      if (gap) details += '\n' + ((manual || K === KIND.driving) && this.exceeds ? '2 galons' : '1 galó') + ' · Interval ' + headway(gap);
      if (fresh && this.mdm) details += ' · MDM ' + headway(this.mdm);
      return { title, summary, details };
    }

    eye(now) {
      const e = { train: '', station: '', track: '', countdown: '', label: '', clock: '', headway: '', waitingStop: '', exceedsMdm: false, laps: 0, target: -1 }, K = this.kind;
      if (K === KIND.connection) {
        const o = this.lastConnection(now);
        return Object.assign(e, { train: o ? o.train : '—', station: stationName(this.stop), track: String(this.via), target: o ? o.departure : -1, countdown: o ? display(o.departure, now) : '--', label: o ? 'EST' : this.label, clock: o ? '≈' + clock(o.departure) : '', headway: o ? headway(o.previousTrainGap) : '--' });
      }
      const scheduled = !this.watchesTrain, transfer = K === KIND.transfer, service = this.mode === 'service', driving = service && K === KIND.driving;
      e.train = this.train;
      e.station = this.last ? this.last.station : scheduled ? stationName(this.stop) : this.receivedAt === 0 ? 'Connectant…' : 'Sense dades';
      e.track = this.last ? trackNumber(this.last.track) : transfer && this.via !== 0 ? String(this.via) : '—';
      if (this.blocked && !scheduled) e.station = 'Desconn.';
      if (K === KIND.transferPickup) { e.station = stationName(this.stop); e.track = String(this.via); }
      const waiting = service && this.label === 'EST' && K !== KIND.driving;
      if (waiting) { const s = this.snapshot(now), row = s && this.plan && this.plan.segments[s.photoRow]; e.waitingStop = row ? row.from : String(this.stop); }
      const p = service ? project(this.departureAt, now, this.takeoverAt) : { timeMs: this.departureAt, laps: 0 };
      const fresh = this.receivedAt > 0 && Math.trunc(Math.max(0, now - this.receivedAt) / 1000) <= 60;
      e.countdown = scheduled ? displayExact(this.takeoverAt, now) : fresh ? display(p.timeMs, now) : '--';
      const known = e.countdown !== '--', approx = '≈' + clock(p.timeMs);
      if (known) e.target = scheduled ? this.takeoverAt : p.timeMs;
      e.headway = this.last ? headway(this.last.previousTrainGap) : '--';
      e.exceedsMdm = (driving || !service) && fresh && !!this.last && this.exceeds;
      if (waiting && fresh && p.timeMs > now && known) e.clock = approx;
      else if (K === KIND.transferPickup) { if (known) e.clock = approx; }
      else if (transfer) e.clock = clock(this.takeoverAt);
      else if (K === KIND.driving) { if (known) e.clock = approx; else if (driving && this.takeoverAt > 0) e.clock = 'Hor. ' + clock(this.takeoverAt); }
      e.laps = fresh && !scheduled ? p.laps : 0;
      e.label = service ? this.label : '';
      return e;
    }
  }

  // ---------- Miralín sintètic (demostració, cap dada real) ----------
  const HOP = 100000, DWELL = 210000;
  class Synthetic {
    constructor() { this.trains = []; this.mdm = '06:06'; }
    static offset(stop, via) { const i = stop - FIRST; return via === 1 ? i * HOP : 21 * HOP + DWELL + (21 - i) * HOP; }
    place(id, stop, via, at, incidents = []) { this.trains = this.trains.filter(t => t.id !== id); this.trains.push({ id, phase: at - Synthetic.offset(stop, via), incidents }); }
    static delay(t, now) { return t.incidents.reduce((a, x) => a + Math.max(0, Math.min(now - x.from, x.delayMs)), 0); }
    static position(t, now) { const x = (now - Synthetic.delay(t, now) - t.phase) % LAP; return x < 0 ? x + LAP : x; }
    static location(p) {
      const one = 21 * HOP;
      if (p <= one) return [FIRST + fdiv(p, HOP), 1];
      if (p < one + DWELL) return [LAST, 2];
      const back = p - one - DWELL;
      return back < one ? [LAST - fdiv(back, HOP), 2] : [FIRST, 1];
    }
    html(stop, now) {
      const table = via => {
        const closed = (stop === LAST && via === 1) || (stop === FIRST && via === 2);
        let previous = null;
        const rows = closed ? '' : this.trains.map(t => {
          let wait = (Synthetic.offset(stop, via) - Synthetic.position(t, now)) % LAP;
          if (wait < 0) wait += LAP;
          return { t, at: now + wait };
        }).sort((a, b) => a.at - b.at || (a.t.id < b.t.id ? -1 : 1)).map(({ t, at }) => {
          const gap = previous === null ? 366 : fdiv(Math.max(0, at - previous), 1000);
          previous = at;
          const [s, v] = Synthetic.location(Synthetic.position(t, now));
          return '<tr>' + [t.id, clock(at), two(fdiv(gap, 60)) + ':' + two(gap % 60), stationName(s), 'Via ' + v].map(c => `<td><span class='ui-column-title'>·</span>${c}</td>`).join('') + '</tr>';
        }).join('');
        return `<div id='indexForm:tableArrivals${via}'><table><thead><tr><th>PROP.TREN</th><th>SORTIDA</th><th>INTERVAL</th><th>ESTACIÓ</th><th>VIA</th></tr></thead><tbody id='indexForm:tableArrivals${via}_data'>${rows || "<tr class='ui-datatable-empty-message'><td colspan='5'>Cap registre</td></tr>"}</tbody></table></div>`;
      };
      return `<html><body>${table(1)}${table(2)}<div>MDM: <span>${this.mdm}</span></div><footer>CONNECTADA Línia OK Trens: ${this.trains.length}</footer></body></html>`;
    }
    /** Espera curta a Selva de Mar, conducció i final a La Pau. */
    static demo(now) {
      const l = localOf(now), start = fdiv(l.seconds, 60) + 7, w = new Synthetic(), pickup = epochSeconds(l.days, 0, null) * 1000 + start * 60000;
      for (let i = 0; i < 12; i++) if (i !== 4) w.place('4' + two(i + 1), 417, 2, pickup + (i - 4) * LAP / 12);
      w.place('405', 417, 2, pickup, [{ from: now + 90000, delayMs: 60000 }]);
      const end = start + 7;
      return { world: w, date: isoOf(l.days), schedule: `${Math.max(0, start - 20)},${start},EST,417,417,,,;${start},${end},CON,417,413,405,2,RET;${end},${end + 20},EST,413,413,,,` };
    }
  }

  return { KIND, trim, hashHex, clock, departureMs, display, displayExact, project, ParseError, PlanError, parseBoard, exceedsMdm, find, canonicalId, Plan, Duty, connections, inAlertWindow, shouldRearm, noticeExpired, liveTrainNotice, isRelevant, Alerts, newSettings, Engine, interpret, stationName, validTrain, validStop, validVia, terminal, Synthetic, LAP };
})();
if (typeof module !== 'undefined') module.exports = Motor;
