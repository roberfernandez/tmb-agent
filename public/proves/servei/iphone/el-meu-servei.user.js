// ==UserScript==
// @name        El meu servei · Ull per a iPhone
// @description Segueix el teu tren a la finestra flotant. Prova no validada.
// @version     0.4.1
// @match       https://aplicacions.tmb.cat/miralin/*
// @match       https://roberfernandez.github.io/tmb-agent/proves/servei/iphone/*
// @updateURL   https://roberfernandez.github.io/tmb-agent/proves/servei/iphone/el-meu-servei.meta.js
// @downloadURL https://roberfernandez.github.io/tmb-agent/proves/servei/iphone/el-meu-servei.user.js
// @inject-into content
// @run-at      document-end
// @noframes
// ==/UserScript==
(() => {
const VERSIO = '0.4.1';
const FONS = 'data:image/jpeg;base64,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';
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
    pendingTransferStart(row, now) {
      if (!this.oppositeTransfer(row)) return -1;
      const start = this.minute(this.segments[row].start);
      return start > now ? start : -1;
    }
    scheduledTransfer(row) {
      if (!this.oppositeTransfer(row)) return 'Trasllat segons servei';
      const leg = this.segments[row];
      return 'Trasllat a ' + stationName(leg.to) + ' · ' + clock(this.minute(leg.start)) + ' · segons servei';
    }
    scheduledRelay(row) {
      if (!this.oppositeTransfer(row)) return '';
      const drive = this.segments[row + 1];
      return 'Relleu ' + drive.train + ' · V' + drive.via + ' · ' + clock(this.minute(drive.start));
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
      const a = terminal(originStop) ? terminalDeparture(origin, id) : find(origin, id, via), b = find(dest, id, via);
      if (!a || !b) continue;
      const departure = departureMs(a.departure, now), passage = departureMs(b.departure, now);
      const sameTrain = id === relay;
      if (departure > now && passage > departure && passage < deadline
          && (sameTrain || deadline - passage >= 5 * 60000))
        out.push({ train: id, departure, passage, margin: deadline - passage, previousTrainGap: a.previousTrainGap, sameTrain });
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
    close() {
      this.settings.enabled = false;
      this.settings.sent = [];
      this.save(this.settings);
      this.cancelAll();
    }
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
  const marginSuffix = o => o.sameTrain ? '' : ` · Marge de ${Math.trunc(o.margin / 60000)} min`;
  const connectionLine = o => `\n${o.train} · ${clock(o.departure)} → ${clock(o.passage)}${marginSuffix(o)}`;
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
    stopTracking(closeAlerts = false) {
      this.stopped = true;
      this.nextPollAt = null;
      if (closeAlerts) this.alerts.close();
      else this.alerts.cancelAll();
    }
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
        const selectedLink = this.lastConnection(now);
        if (selectedLink) {
          forecast = notice('live-connection-' + snap.pickupRow, 'TREN · enllaç amb el ' + this.train, stationName(this.stop) + ' · Via ' + this.via + ' → ' + stationName(this.destination), clock(selectedLink.departure), 'Previsions de Miralín corporatiu' + future.map(connectionLine).join(''), true);
          eventAt = selectedLink.departure;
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
          txt = last ? 'Últim enllaç: ' + last.train : this.plan ? this.plan.scheduledTransfer(this.noticeRow) : 'Trasllat segons servei';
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
      if (!manual && K === KIND.connection && last) summary += marginSuffix(last);
      let details = summary;
      if (!manual && K === KIND.connection && !last && this.plan) {
        const relay = this.plan.scheduledRelay(this.noticeRow);
        if (relay) details += '\n' + relay;
      }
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
        const scheduled = !o && this.label === 'EST' && this.plan
          ? this.plan.pendingTransferStart(this.noticeRow, now) : -1;
        return Object.assign(e, {
          train: o ? o.train : '—',
          station: stationName(this.stop),
          track: String(this.via),
          target: o ? o.departure : scheduled > now ? scheduled : -1,
          countdown: o ? display(o.departure, now) : displayExact(scheduled, now),
          label: o ? 'EST' : this.label,
          clock: o ? '≈' + clock(o.departure) : scheduled > now ? 'Hor. ' + clock(scheduled) : '',
          headway: o ? headway(o.previousTrainGap) : '--'
        });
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


/* L'Ull per a Safari. S'executa dins de la pàgina del Miralín corporatiu, amb la
 * sessió que l'usuari ja hi ha obert. No veu, demana ni desa cap credencial.
 * Tot passa al telèfon: només fa GET a la mateixa pàgina de TMB. */
const Ull = (() => {
  'use strict';
  const PREFIX = '#tmbagent?', BASE = '/miralin/routes/4/stops/', W = 176, H = 68, SCALE = 4;
  const TIMEOUT = 12000, MAX = 1024 * 1024;
  const STALE = 25000;                          // dues consultes perdudes: avís vermell (no canvia cap regla del motor)
  const FPS = 8, OPEN_WAIT = 8000;              // WebKit cancel·la als 5 s una finestra que iOS no arriba a permetre
  const RESUME = 2 * 3600000;                   // seguiment manual: no es reprèn sol si fa més de dues hores
  const older = (a, b) => { const n = v => v.split('.').map(Number), x = n(a), y = n(b); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] < y[i]; return false; };
  const madrid = new Intl.DateTimeFormat('ca-ES', { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
  const clock = t => madrid.format(t);         // la mateixa hora que els trens, sigui quina sigui la zona del telèfon

  // ---------- Enllaç (mateixos paràmetres que miralincorp://watch) ----------
  function parseLink(hash) {
    if (!hash.startsWith(PREFIX)) return null;
    const q = new URLSearchParams(hash.slice(PREFIX.length)), flag = q.get('alerts') ?? q.get('enabled'), margin = q.get('margin');
    const options = { enabled: flag === '1' ? true : flag === '0' ? false : null, margin: /^\d{1,6}$/.test(margin || '') ? +margin : null };
    if (q.get('mode') === 'service') {
      const date = q.get('date') || '', schedule = q.get('schedule') || '';
      new Motor.Plan(date, schedule);           // llança PlanError si no és vàlid
      return { mode: 'service', date, schedule, options };
    }
    if (q.get('mode') === 'manual') return Object.assign(manual(q.get('train') || '', q.get('stop') || '', q.get('via') || ''), { options });
    throw Error('Mode de seguiment desconegut.');
  }
  function manual(train, stop, via) {
    if (!Motor.validTrain(train) || !Motor.validStop(stop)) throw Error('Tren o estació incorrectes.');
    if (!Motor.terminal(+stop) && !Motor.validVia(via)) throw Error('Cal seleccionar la via.');
    return { mode: 'manual', train, stop: +stop, via: Motor.terminal(+stop) ? 0 : +via };
  }

  // ---------- Client: mateixes regles que CorporateMiralinClient ----------
  class ClientError extends Error { constructor(message, blocks) { super(message); this.blocks = blocks; } }
  async function readBoard(stop) {
    const url = BASE + stop, signal = AbortSignal.timeout(TIMEOUT), common = { method: 'GET', credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'text/html' }, signal };
    let r;
    try { r = await fetch(url, { ...common, redirect: 'follow' }); }
    catch (e) {
      // Una redirecció cap a un altre domini i una xarxa caiguda donen el mateix error.
      let probe = null;
      if (!signal.aborted) try { probe = await fetch(url, { ...common, redirect: 'manual' }); } catch { /* sense xarxa */ }
      if (probe && probe.type === 'opaqueredirect') throw new ClientError('TMB redirigeix cap a un altre sistema d\'accés. Torna a entrar al Miralín.', true);
      throw new ClientError(signal.aborted ? 'TMB no ha respost en 12 segons.' : 'Sense connexió amb TMB.', false);
    }
    if (r.status === 401 || r.status === 403) throw new ClientError(`Accés rebutjat (HTTP ${r.status}). Torna a entrar al Miralín.`, true);
    if (r.status !== 200) throw new ClientError('Resposta del servidor: HTTP ' + r.status, false);
    const type = r.headers.get('content-type');
    if (type && !type.toLowerCase().includes('html')) throw new ClientError('La resposta no és HTML del Miralín corporatiu.', false);
    const parts = []; let size = 0;
    try {
      const reader = r.body.getReader();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if ((size += value.length) > MAX) { reader.cancel(); throw new ClientError('Resposta HTML massa gran.', false); }
        parts.push(value);
      }
    } catch (e) { throw e instanceof ClientError ? e : new ClientError('Connexió interrompuda.', false); }
    const all = new Uint8Array(size); let at = 0;
    for (const p of parts) { all.set(p, at); at += p.length; }
    const charset = (/charset\s*=\s*['"]?([a-z0-9_-]+)/i.exec(type || '') || [])[1];
    const latin = /^(iso-8859-1|latin1|windows-1252|cp1252)$/i.test(charset || '');
    try { return Motor.parseBoard(new TextDecoder(latin ? 'windows-1252' : 'utf-8').decode(all)); }
    catch (e) {
      if (e instanceof Motor.ParseError) throw new ClientError('TMB ha retornat una pàgina sense les taules del Miralín. Pot ser una pantalla d\'identificació.', true);
      throw e;
    }
  }

  // ---------- Registre: respon si iOS ha deixat treballar el motor ----------
  class RunLog {
    constructor(now) { Object.assign(this, { start: now, last: now, lastRead: 0, reads: 0, fails: 0, longest: 0, longestRead: 0, stalls: 0, previous: '', hiddenLongest: 0, hidden: 0, hiddenPaused: 0, hiddenReads: 0, wasHidden: false, entries: [] }); this.note(now, 'inici'); }
    note(now, text) { this.entries.push([now, text]); if (this.entries.length > 500) this.entries.shift(); }
    pulse(now, hidden) {
      const gap = Math.max(0, now - this.last);
      if (this.wasHidden) { this.hidden += gap; this.hiddenLongest = Math.max(this.hiddenLongest, gap); }
      if (gap > 5000) { if (this.wasHidden) this.hiddenPaused += gap; this.note(now, `pausa de ${Math.round(gap / 1000)} s` + (this.wasHidden ? ' fora de Safari' : '')); }
      this.longest = Math.max(this.longest, gap); this.wasHidden = hidden; this.last = now;
    }
    read(now, ok, why) {
      if (!ok) { this.fails++; this.note(now, 'consulta fallida: ' + why); return; }
      if (this.lastRead) this.longestRead = Math.max(this.longestRead, now - this.lastRead);
      this.lastRead = now; this.reads++; if (this.wasHidden) this.hiddenReads++;
    }
    text() {
      const s = ms => (ms / 1000).toFixed(1) + ' s', active = this.hidden ? Math.round(100 - 100 * this.hiddenPaused / this.hidden) + ' %' : '—';
      return `Motor ${VERSIO} · durada: ${s(this.last - this.start)} · lectures: ${this.reads} · fallades: ${this.fails}\n`
        + `Fora de Safari o bloquejat: ${s(this.hidden)} · actiu: ${active} · lectures: ${this.hiddenReads}\n`
        + `Pausa més llarga: ${s(this.longest)} · entre lectures: ${s(this.longestRead)}\n`
        + `Pausa més llarga fora de Safari: ${s(this.hiddenLongest)} · imatge aturada: ${this.stalls} vegades\n${navigator.userAgent}\n\n`
        + this.entries.map(([t, x]) => clock(t) + ' ' + x).join('\n')
        + (this.previous && '\n\n— Abans de la recàrrega —\n' + this.previous);
    }
  }

  // ---------- Dibuix: mateixes mides i colors que TrainEyeView ----------
  const GOLD = '#ffdf00', WHITE = '#fff', FACE = '"HelveticaNeue-CondensedBold","Helvetica Neue","Arial Narrow",sans-serif';
  const prime = v => v.replace(/''/g, '″').replace(/'/g, '′');
  function compact(station) {
    const n = station.toLowerCase();
    if (n.includes('maresme')) return 'Maresme · Fòrum';
    if (n.includes('ciutadella')) return 'Ciutadella';
    if (n.includes('guinardó') || n.includes('guinardo')) return 'Guinardó';
    if (n.includes('passeig de gràcia') || n.includes('passeig de gracia')) return 'Pg. Gràcia';
    if (n === 'trinitat nova') return 'Trinitat N.';
    return n === 'sense connexió' ? 'Desconn.' : station;
  }
  class Painter {
    constructor(canvas) { this.c = canvas.getContext('2d', { alpha: false }); this.back = new Image(); this.back.src = FONS; this.beat = false; }
    font(size, weight) { this.c.font = `${weight || 700} ${size}px ${FACE}`; }
    metric(t, x, y, size, max) {
      const c = this.c; this.font(size); c.textAlign = 'center'; c.textBaseline = 'middle';
      const w = c.measureText(t).width; if (w > max) this.font(size * max / w);
      c.fillText(t, x, y);
    }
    line(points, color, width, cap = 'round') { const c = this.c; c.strokeStyle = color; c.lineWidth = width; c.lineCap = cap; c.lineJoin = 'round'; c.beginPath(); points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); }
    begin(fill) { const c = this.c; c.setTransform(SCALE, 0, 0, SCALE, 0, 0); c.fillStyle = fill; c.fillRect(0, 0, W, H); }
    end() { // Un punt que canvia sempre: el vídeo necessita fotogrames nous.
      this.beat = !this.beat; this.c.fillStyle = this.beat ? '#111' : '#222'; this.c.fillRect(W - 1, H - 1, 1, 1);
    }
    message(title, text) { this.begin('#111'); this.c.fillStyle = GOLD; this.metric(title, W / 2, 24, 18, 160); this.c.fillStyle = WHITE; this.metric(text, W / 2, 46, 12, 160); this.end(); }
    alert(a) { this.begin(GOLD); this.c.fillStyle = '#000'; this.metric(a.title, W / 2, 18, 17, 166); this.metric(a.route, W / 2, 38, 13, 166); this.metric(a.body.split('\n')[0], W / 2, 55, 10, 166); this.end(); }
    eye(e, age, readAt) {
      const c = this.c, act = e.label, station = compact(e.station), hasTrain = !!e.train && e.train !== '—', waiting = !!e.waitingStop;
      this.begin('#000');
      if (this.back.complete && this.back.naturalWidth) c.drawImage(this.back, 0, 0, W, H);
      c.fillStyle = GOLD; c.textAlign = 'left'; c.textBaseline = 'middle'; this.font(13.5);
      const w = c.measureText(station).width; if (w > 69) this.font(Math.max(11, 13.5 * 69 / w));
      let label = station; while (label.length > 1 && c.measureText(label).width > 69) label = label.replace(/…$/, '').slice(0, -1) + '…';
      c.fillText(label, 14, 17);
      c.fillStyle = WHITE;
      if (!act || e.train) {
        c.strokeStyle = WHITE; c.lineWidth = 1.5; c.lineCap = 'round';
        for (const a of [208, 28]) { c.beginPath(); c.arc(90, 17, 4.2, a * Math.PI / 180, (a + 142) * Math.PI / 180); c.stroke(); }
        this.line([[94.2, 13.5], [94.2, 16.2], [91.5, 16.2]], WHITE, 1.5); this.line([[85.8, 20.5], [85.8, 17.8], [88.5, 17.8]], WHITE, 1.5);
        this.metric(age, 108, 17, 10, 18);
      }
      if (!act || e.track !== '—') this.metric('Via ' + e.track, 135, 17, 12.5, 30);
      // Sense la creu d'Android: la finestra flotant d'iOS ja hi posa la seva.
      this.line([[11.5, 26], [165, 26]], '#a0a0a0', 0.6, 'butt');
      for (const x of [61, 113]) this.line([[x, 29], [x, 50.5]], '#a0a0a0', 0.6, 'butt');
      c.fillStyle = GOLD;
      if (waiting) { this.metric('EST', 36.5, 32, 9, 45); this.metric(e.waitingStop, 36.5, 45, 18, 45); }
      else if (!act) this.metric(e.train, 36.5, 40.5, 27, 45);
      else if (hasTrain) { this.metric(act, 36.5, 32, 9, 45); this.metric(e.train, 36.5, 45, 21, 45); }
      else this.metric(act, 36.5, 40.5, 18, 45);
      c.fillStyle = WHITE;
      if (hasTrain && waiting) { this.metric('El meu tren', 87, 32, 8.5, 46); this.metric(e.train, 87, 45, 18, 46); }
      else if (hasTrain) {
        const d = e.exceedsMdm ? 1.4 : 0;
        this.line([[82.5, 33.3 + d], [87, 29.5 + d], [91.5, 33.3 + d]], WHITE, 1.9);
        if (d) this.line([[82.5, 29.8 + d], [87, 26 + d], [91.5, 29.8 + d]], WHITE, 1.9);
        this.metric(prime(e.headway), 87, 43.7, 17, 46);
        const laps = Math.min(2, e.laps); if (laps > 0) this.metric(`+${laps}×77′`, e.clock ? 87 : 139, 54, 8.5, 46);
      }
      this.metric(prime(e.countdown), 139, 40.5, 19.5, 46);
      if (e.clock) { c.fillStyle = '#000'; this.metric(e.clock, 131, 60.2, 10.5, 46); }
      // Una imatge congelada no pot envellir sola: l'hora de la lectura hi va sempre escrita.
      if (readAt && Date.now() - readAt > STALE) {
        c.fillStyle = '#c8102e'; c.fillRect(8, 53.5, 160, 13); c.fillStyle = WHITE; this.metric('DADES DE LES ' + clock(readAt), W / 2, 60.4, 10.5, 150);
      } else if (readAt) { c.fillStyle = '#000'; this.metric(clock(readAt), 50, 60.2, 9, 44); }
      this.end();
    }
  }

  // ---------- So: manté l'àudio actiu i fa sonar els avisos ----------
  const TONES = [[0, 880], [0.28, 1175], [0.56, 880], [0.84, 1175]];
  function wav(seconds, chime) {
    const rate = 16000, n = rate * seconds, b = new DataView(new ArrayBuffer(44 + n * 2)), s = (o, t) => [...t].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
    s(0, 'RIFF'); b.setUint32(4, 36 + n * 2, true); s(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, rate, true); b.setUint32(28, rate * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); s(36, 'data'); b.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) {
      const t = i / rate; let v = Math.sin(2 * Math.PI * 60 * t) * 0.0004;   // pràcticament inaudible
      if (chime) for (const [at, f] of TONES) if (t >= at && t < at + 0.22) v += Math.sin(2 * Math.PI * f * (t - at)) * 0.6 * Math.min(1, (t - at) * 80, (at + 0.22 - t) * 40);
      b.setInt16(44 + i * 2, Math.round(v * 32767), true);
    }
    return new Blob([b.buffer], { type: 'audio/wav' });
  }
  class Sound {
    constructor(note) {
      this.note = note; this.on = false; this.route = 'fitxer';
      this.el = document.createElement('audio'); this.el.setAttribute('playsinline', '');
      this.quiet = URL.createObjectURL(wav(10, false)); this.chime = URL.createObjectURL(wav(3, true));
      this.el.src = this.quiet; this.el.loop = true;
      // La política de TMB pot rebutjar el fitxer; ho sabem abans de tocar cap botó.
      this.el.addEventListener('error', () => { if (this.route === 'fitxer') this.useStream(); });
      this.el.addEventListener('ended', () => { if (this.route !== 'fitxer') return; if (this.on) this.set(this.quiet, true); else { this.el.loop = true; this.el.src = this.quiet; } });
      this.el.load();
    }
    useStream() {
      this.route = 'WebAudio'; this.note('so per WebAudio');
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.out = this.ctx.createMediaStreamDestination();
        const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.frequency.value = 60; g.gain.value = 0.0004; o.connect(g).connect(this.out); o.start();
        this.el.removeAttribute('src'); this.el.loop = false; this.el.srcObject = this.out.stream;
      } catch (e) { this.route = 'cap'; this.note('sense so: ' + e.message); }
      if (this.on) this.play();
    }
    set(src, loop) { this.el.loop = loop; this.el.src = src; this.play(); }
    /** Dins del toc de l'usuari i sense esperar res abans. */
    start() { this.on = true; if (this.ctx) this.ctx.resume(); this.play(); }
    play() { const p = this.el.play(); if (p) p.catch(e => { if (e.name !== 'AbortError' && this.failed !== e.name) { this.failed = e.name; this.note('so aturat: ' + e.name); } }); }
    keep() { if (!this.on) return; if (this.ctx && this.ctx.state !== 'running') this.ctx.resume(); if (this.el.paused && !this.el.ended) this.play(); }
    alert() {
      if (this.route === 'fitxer') return this.set(this.chime, false);
      if (!this.ctx) return;
      if (!this.on) { this.ctx.resume(); this.play(); setTimeout(() => this.rest(), 2000); }
      for (const [at, f] of TONES) { const o = this.ctx.createOscillator(), g = this.ctx.createGain(), t = this.ctx.currentTime + 0.05 + at; o.frequency.value = f; g.gain.value = 0.6; o.connect(g).connect(this.out); o.start(t); o.stop(t + 0.22); }
    }
    /** Només finestra: desbloqueja els avisos dins del toc, sense deixar cap so en marxa. */
    unlock() {
      if (this.ctx) { this.ctx.resume(); this.play(); setTimeout(() => this.rest(), 300); return; }
      const p = this.el.play(); if (p) p.then(() => this.rest(), e => this.note('avisos sense so: ' + e.name));
    }
    rest() { if (this.on) return; this.el.pause(); if (this.ctx) this.ctx.suspend(); }
    /** «playback» manté l'àudio en segon pla però pot aturar la música; «transient» només la baixa mentre sona l'avís. */
    type(kind) { try { if (navigator.audioSession) navigator.audioSession.type = kind; } catch { /* no admès */ } }
    stop() { this.on = false; this.el.pause(); this.type('auto'); }
  }

  // ---------- Finestra flotant ----------
  /* Tres estats, perquè WebKit posa webkitPresentationMode a «picture-in-picture» en DEMANAR la
   * finestra, abans que existeixi. Només enterpictureinpicture confirma que iOS l'ha oberta:
   *   tancada → demanada → oberta → tancada
   * Si iOS no la permet, WebKit la cancel·la al cap de 5 s i torna a «inline» sense cap error. */
  class Floating {
    constructor(video, canvas, changed, note) {
      Object.assign(this, { v: video, canvas, changed, note, state: 'tancada', wanted: false, tries: 0, askedAt: 0, openedAt: 0, lastPlay: 0, pauses: 0, frames: 0, byUs: false, last: '' });
      video.muted = true; video.playsInline = true; video.setAttribute('playsinline', ''); video.disableRemotePlayback = true;
      video.addEventListener('webkitpresentationmodechanged', () => { if (video.webkitPresentationMode === 'picture-in-picture') this.note('Safari accepta la petició de finestra'); else this.closed(); });
      video.addEventListener('enterpictureinpicture', e => this.opened(e.pictureInPictureWindow));
      video.addEventListener('leavepictureinpicture', () => this.closed());
      video.addEventListener('pause', () => { if (this.wanted && !this.byUs) { this.pauses++; if (this.pauses <= 5) this.note('el vídeo s\'ha posat en pausa'); this.keep(); } });
    }
    get active() { return this.state === 'oberta'; }
    /** El flux es crea quan el canvas ja té imatge: Safari pot perdre els fotogrames anteriors. */
    attach() {
      if (this.stream || !this.canvas.captureStream) return;
      this.stream = this.canvas.captureStream(FPS); this.v.srcObject = this.stream;
      const count = () => { this.frames++; this.v.requestVideoFrameCallback(count); };
      if (this.v.requestVideoFrameCallback) this.v.requestVideoFrameCallback(count);   // informatiu: en segon pla pot no avisar
    }
    /** Es mira en cada toc: abans del primer fotograma Safari respon que no la pot obrir. */
    obstacle() {
      const v = this.v;
      if (!this.canvas.captureStream || !v.webkitSetPresentationMode && !v.requestPictureInPicture || document.pictureInPictureEnabled === false) return 'dispositiu';
      if (v.readyState < 2 || !v.videoWidth) return 'preparant';
      return v.webkitSupportsPresentationMode && !v.webkitSupportsPresentationMode('picture-in-picture') ? 'video' : '';
    }
    get ready() { return !this.obstacle(); }
    /** Dins del toc: primer la finestra, després play(), sense cap await. El segon intent fa servir l'altra API. */
    open(failed) {
      this.wanted = true; const why = this.obstacle();
      if (why) { this.keep(); failed({ name: why, message: `readyState ${this.v.readyState}, amplada ${this.v.videoWidth}` }); if (why === 'dispositiu') { this.wanted = false; this.v.pause(); } return; }
      if (this.state !== 'tancada') return this.keep();
      const webkit = !!this.v.webkitSetPresentationMode && (this.tries++ % 2 === 0 || !this.v.requestPictureInPicture), asked = this.askedAt = Date.now();
      this.state = 'demanada'; this.byUs = false; this.pauses = 0;
      const no = e => { if (this.askedAt === asked && this.state === 'demanada') { this.state = 'tancada'; this.wanted = false; this.v.pause(); failed(e); } };
      try { if (webkit) this.v.webkitSetPresentationMode('picture-in-picture'); else this.v.requestPictureInPicture().catch(no); } catch (e) { return no(e); }
      this.keep(true);          // sempre play() dins del toc: WebKit pot dir paused=false sense haver-lo rebut
      setTimeout(() => {
        if (this.askedAt !== asked || this.state !== 'demanada') return;
        if (this.v.webkitPresentationMode === 'picture-in-picture') failed({ name: 'sense confirmar', message: 'mode picture-in-picture sense enterpictureinpicture' });
        else no({ name: 'sense resposta', message: 'Safari no ha canviat de mode' });
      }, OPEN_WAIT);
    }
    opened(win) {
      if (this.state === 'oberta') return;
      this.state = 'oberta'; this.openedAt = Date.now();
      this.last = `oberta en ${this.openedAt - this.askedAt} ms` + (win && win.width ? ` · ${win.width}×${win.height}` : '');
      this.note('finestra flotant ' + this.last); this.changed(true);
    }
    closed() {
      if (this.state === 'tancada') return;
      const was = this.state, now = Date.now(), v = this.v;
      this.state = 'tancada'; this.wanted = false;
      const why = this.byUs ? 'motor' : was === 'demanada' ? 'no permesa' : 'usuari o iOS';
      this.last = (was === 'demanada' ? `cancel·lada als ${now - this.askedAt} ms sense arribar a obrir-se` : `tancada als ${Math.round((now - this.openedAt) / 1000)} s`)
        + ` · causa: ${why} · pàgina ${document.visibilityState}, focus ${document.hasFocus() ? 'sí' : 'no'}, vídeo ${v.paused ? 'en pausa' : 'en marxa'}, pauses ${this.pauses}`;
      this.note('finestra flotant ' + this.last); if (!this.byUs) v.pause(); this.changed(false, why);
    }
    keep(force) {
      if (!this.wanted || !force && (!this.v.paused || Date.now() - this.lastPlay < 900)) return;
      this.lastPlay = Date.now(); const p = this.v.play(); if (p) p.catch(e => { if (e.name !== 'AbortError' && this.refused !== e.name) { this.refused = e.name; this.note('vídeo aturat: ' + e.name); } });
    }
    /** El vídeo pot quedar-se quiet sense cap esdeveniment «pause». Torna true en detectar-ho. */
    watch(now) {
      const t = this.v.currentTime;
      if (!this.active || t !== this.seenTime) { this.seenTime = t; this.seenAt = now; this.stuck = false; return false; }
      if (now - this.seenAt < 5000) return false;
      this.keep(true); this.seenAt = now;
      return this.stuck ? false : this.stuck = true;
    }
    close() {
      this.wanted = false; this.byUs = true;
      if (this.state !== 'tancada') try { if (this.v.webkitSetPresentationMode) this.v.webkitSetPresentationMode('inline'); else if (document.pictureInPictureElement) document.exitPictureInPicture().catch(() => {}); } catch { /* ja tancada */ }
      this.v.pause();
    }
  }

  /** Rellotge en un Worker: Safari frena els temporitzadors de les pàgines amagades. Si la política
   *  de TMB no el deixa crear, continua el temporitzador normal. */
  function ticker(ms, run, note) {
    let timer = setInterval(run, ms), worker = null, url = '';
    try {
      url = URL.createObjectURL(new Blob([`setInterval(()=>postMessage(0),${ms})`], { type: 'text/javascript' }));
      worker = new Worker(url);
      worker.onmessage = () => { if (timer) { clearInterval(timer); timer = null; note('rellotge: Worker'); } run(); };
      worker.onerror = () => { worker = null; if (!timer) timer = setInterval(run, ms); note('rellotge: temporitzador de la pàgina'); };
    } catch { note('rellotge: temporitzador de la pàgina'); }
    return () => { clearInterval(timer); if (worker) worker.terminate(); if (url) URL.revokeObjectURL(url); worker = null; timer = null; };
  }

  // ---------- Pantalla ----------
  const CSS = `:host{all:initial}*{box-sizing:border-box;font-family:-apple-system,system-ui,sans-serif}
.p{position:fixed;inset:0;z-index:2147483647;background:#f4f5f7;color:#15181c;overflow:auto;padding:max(18px,env(safe-area-inset-top)) 18px 40px;-webkit-text-size-adjust:100%}
.p.min{inset:auto 0 0 0;padding:10px 18px calc(10px + env(safe-area-inset-bottom));border-top:1px solid #c9ced6}.min .full{display:none}
main{max-width:520px;margin:auto;display:grid;gap:14px}h1{font-size:22px;margin:0}p{margin:0;font-size:16px;line-height:1.4;white-space:pre-line}
.eye{position:relative;width:100%;aspect-ratio:176/68;border-radius:14px;overflow:hidden;background:#000}.eye canvas,.eye video{position:absolute;inset:0;width:100%;height:100%}
button,select,input{font-size:17px;min-height:48px;border-radius:12px;border:1px solid #b6bdc8;background:#fff;color:#15181c;padding:0 14px;width:100%}button{font-weight:600}button.go{background:#c8102e;border-color:#c8102e;color:#fff}button:disabled{opacity:.45}
.row{display:flex;gap:10px}label{font-size:14px;display:grid;gap:4px;flex:1}.n{background:#fff3bf;border-radius:12px;padding:12px}.e{color:#a30d22;font-weight:600}details{font-size:15px}summary{padding:12px 0;font-weight:600}pre{font:12px/1.45 ui-monospace,monospace;white-space:pre-wrap;word-break:break-word;max-height:240px;overflow:auto;background:#fff;border-radius:10px;padding:10px;margin:10px 0 0}[hidden]{display:none!important}`;
  const HTML = `<div class="p"><main>
<div class="row full"><h1 style="flex:1">El meu servei</h1><button id="min" style="width:auto">Veure el Miralín</button></div>
<p id="what" class="full"></p><p id="update" class="n full" hidden></p><p id="notice" class="n" hidden></p><p id="error" class="e" role="alert" hidden></p><p id="pipError" class="e" hidden></p>
<div class="eye full"><video id="video" muted playsinline></video><canvas id="canvas" width="${W * SCALE}" height="${H * SCALE}"></canvas></div>
<p id="status" class="full" aria-live="off"></p>
<button id="go" class="go">Activa l'Ull</button><button id="again" hidden>Torna a mostrar la finestra</button><button id="retry" hidden>Ja he tornat a entrar</button><button id="stop" hidden>Atura el seguiment</button><button id="max" hidden>Obre El meu servei</button>
<details class="full" id="manualBox"><summary>Segueix un tren a mà</summary><div class="row"><label>Tren<input id="train" inputmode="numeric" maxlength="4" placeholder="406"></label><label>Estació<select id="stopSel"></select></label><label>Via<select id="via"><option>1</option><option>2</option></select></label></div><button id="manual" style="margin-top:10px">Segueix aquest tren</button></details>
<details class="full"><summary>Proves i registre</summary><label>Manera de funcionar<select id="mode"><option value="pip">Només finestra (recomanada)</option><option value="pip+so">Finestra i so silenciós (pot aturar la música)</option><option value="so">Només so</option></select></label>
<label style="display:flex;align-items:center;gap:10px;margin-top:10px"><input id="awake" type="checkbox" style="width:24px;min-height:24px;flex:none">No apaguis la pantalla mentre Safari és al davant (gasta més bateria)</label>
<button id="demo" style="margin-top:10px">Demostració amb dades inventades</button><button id="copy" style="margin-top:10px">Copia el registre</button><pre id="log">Encara no hi ha cap prova.</pre></details>
</main></div>`;

  function mount() {
    if (window.__tmbUll) return window.__tmbUll.show();
    const host = document.createElement('div'), root = host.attachShadow({ mode: 'open' }), $ = id => root.getElementById(id);
    const style = document.createElement('style'); style.textContent = CSS; root.innerHTML = HTML; root.prepend(style);
    document.documentElement.append(host);
    for (let s = 413; s <= 434; s++) { const o = document.createElement('option'); o.value = s; o.textContent = Motor.stationName(s); $('stopSel').append(o); }

    const painter = new Painter($('canvas'));
    let engine = null, world = null, log = null, job = null, halt = null, lastStep = 0, lastPaint = 0, warned = false, alertUntil = 0, shown = null, message = '', wake = null, unlocked = false, savedAt = 0, settings = Motor.newSettings();
    const pending = [], note = t => log ? log.note(Date.now(), t) : pending.push(t);
    const store = (k, v) => { try { if (v === undefined) return JSON.parse(sessionStorage.getItem('tmbagent.' + k)); if (v === null) sessionStorage.removeItem('tmbagent.' + k); else sessionStorage.setItem('tmbagent.' + k, JSON.stringify(v)); } catch { return null; } };
    const prefer = (k, v) => { try { if (v === undefined) return localStorage.getItem('tmbagent.' + k); localStorage.setItem('tmbagent.' + k, v); } catch { return null; } };
    const sound = new Sound(note), floating = new Floating($('video'), $('canvas'), (open, why) => {
      pipFail(open || why === 'motor' ? '' : why === 'no permesa' ? 'L\'iPhone no ha arribat a obrir la finestra flotant. Torna-ho a provar.' : 'La finestra flotant s\'ha tancat. El seguiment es pot aturar si surts de Safari.');
      render();
    }, note);
    const fail = e => { message = e ? e.message : ''; $('error').textContent = message; $('error').hidden = !message; };

    const pipFail = t => { $('pipError').textContent = t; $('pipError').hidden = !t; };
    const WHY = {
      dispositiu: 'Aquest dispositiu o navegador no admet la finestra flotant.',
      preparant: 'La imatge encara s\'està preparant. Toca «Torna a mostrar la finestra».',
      'sense confirmar': 'Safari encara no confirma la finestra. Si no la veus, atura el seguiment i torna-ho a provar.'
    };
    function openWindow() {
      pipFail('');
      floating.open(e => { note(`finestra no oberta: ${e.name} · ${e.message}`); pipFail(WHY[e.name] || 'Safari no ha obert la finestra flotant. Toca «Torna a mostrar la finestra».'); render(); });
    }

    // Avisos: so, finestra i pantalla. Safari no deixa enviar notificacions des d'aquí.
    const sink = {
      active: [],
      post(a, silent) {
        this.active = this.active.filter(x => x.tag !== a.tag).concat(a); shown = a;
        if (!silent) { alertUntil = Date.now() + 20000; sound.alert(); note('avís'); if (navigator.vibrate) navigator.vibrate(300); }
        return true;
      },
      cancel(tag) { this.active = this.active.filter(x => x.tag !== tag); if (shown && shown.tag === tag) { shown = null; alertUntil = 0; } }
    };

    function poll() {
      const e = engine, r = e && e.dequeuePoll(Date.now()); if (!r) return;
      const l = log, read = s => world ? Promise.resolve(Motor.parseBoard(world.html(s, Date.now()))) : readBoard(s);
      (async () => {
        let reply, why = '';
        try {
          const board = await read(r.stop), other = r.kind === Motor.KIND.connection ? await read(r.destination) : null;
          reply = { reading: Motor.interpret(r, board, other, Date.now()) };
        } catch (x) { why = x.message; reply = { failure: x.blocks ? 'accessDenied' : 'offline' }; }
        if (e !== engine || l !== log) return;
        if (reply.reading && !world) store('viu', Date.now());
        l.read(Date.now(), !!reply.reading, why); fail(why ? { message: why } : null);
        e.complete(r, reply, Date.now()); if (e.stopped) finish(); else render();
      })();
    }
    /** El criden el temporitzador i els rellotges de l'àudio i del vídeo. */
    function pulse() {
      if (!engine) return;
      const now = Date.now(); sound.keep(); floating.keep(); poll();
      if (now - lastStep >= 950) {
        lastStep = now; log.pulse(now, document.visibilityState === 'hidden' || !document.hasFocus() && floating.active);
        engine.tick(now); poll();
        if (floating.watch(now)) { log.stalls++; note('imatge aturada: torno a engegar el vídeo'); }
        if (now - savedAt > 30000) { savedAt = now; store('registre', log.text()); }
        if (engine.stopped) return finish();
        const old = !!engine.receivedAt && now - engine.receivedAt > STALE;
        if (old !== warned) { warned = old; note(old ? 'dades antigues: última lectura ' + clock(engine.receivedAt) : 'dades al dia'); }
        render();
      }
      const half = Math.floor(now / 500); if (half !== lastPaint) { lastPaint = half; paint(now); }
    }
    function paint(now) {
      if (!engine) return painter.message('El meu servei', 'Seguiment aturat');
      if (shown && now < alertUntil && Math.floor((alertUntil - now) / 2000) % 2) return painter.alert(shown);
      const age = engine.receivedAt ? Math.floor((now - engine.receivedAt) / 1000) : -1;
      painter.eye(engine.eye(now), age < 0 ? '—' : age < 60 ? age + 's' : Math.floor(age / 60) + 'm', engine.receivedAt);
    }
    function render() {
      const now = Date.now(), on = !!engine;
      $('go').hidden = on || !job; $('stop').hidden = !on; $('again').hidden = !on || floating.state !== 'tancada' || floating.obstacle() === 'dispositiu' || $('mode').value === 'so'; $('retry').hidden = !on || !engine.blocked;
      $('manualBox').hidden = on; $('mode').disabled = $('demo').disabled = on;
      if (on) {
        const s = engine.status(now); $('status').textContent = s.title + '\n' + s.details + '\n' + engine.connection;
        $('log').textContent = log.text();
        if ('mediaSession' in navigator && window.MediaMetadata) { const e = engine.eye(now), t = `${e.label ? e.label + ' ' : ''}${e.train} · ${prime(e.countdown)}`; if (t !== render.last) { render.last = t; navigator.mediaSession.metadata = new MediaMetadata({ title: shown && now < alertUntil ? shown.title : t, artist: s.summary, album: 'El meu servei' }); } }
      }
      $('notice').hidden = !shown; if (shown) $('notice').textContent = shown.title + '\n' + shown.route + '\n' + shown.body;
    }
    /** Safari només ho manté mentre és al davant; no evita el bloqueig des d'una altra app. */
    async function stayAwake() {
      if (!engine || !$('awake').checked || wake || !navigator.wakeLock || document.visibilityState !== 'visible') return;
      try { const w = wake = await navigator.wakeLock.request('screen'); w.addEventListener('release', () => { if (wake === w) wake = null; }); if (!engine) w.release(); } catch (e) { wake = null; note('pantalla: ' + e.name); }
    }
    /** `what` ha d'arribar aquí dins del mateix toc: iOS no obre la finestra si s'espera. */
    function start(what, resumed) {
      const now = Date.now(), mode = $('mode').value;
      try {
        fail(null); let plan = null; world = null;
        if (what.mode === 'demo') { const d = Motor.Synthetic.demo(now); world = d.world; plan = new Motor.Plan(d.date, d.schedule); }
        else if (what.mode === 'service') plan = new Motor.Plan(what.date, what.schedule);
        settings = Object.assign(Motor.newSettings(), what.mode === 'demo' ? { enabled: true } : store('avisos') || {});
        const alerts = new Motor.Alerts(settings, sink, s => { if (!world) store('avisos', s); });
        if (what.options) alerts.setOptions(what.options.enabled, what.options.margin);
        engine = new Motor.Engine(alerts);
        if (plan) engine.startService(plan, !world && Motor.Engine.needsPreview(plan, now), now); else engine.startManual(what.train, what.stop, what.via, null, now);
        if (engine.stopped) { engine = null; throw Error('Aquest servei ja ha acabat.'); }
      } catch (e) { engine = null; return fail(e); }
      log = new RunLog(now);
      sound.type(mode === 'pip' ? 'transient' : 'playback');
      // Després d'una recàrrega no hi ha toc: les consultes continuen i la finestra espera el botó.
      unlocked = !resumed;
      if (resumed) { log.previous = String(store('registre') || '').slice(0, 8000); note('represa després d\'una recàrrega'); pipFail('Safari ha recarregat la pàgina i la finestra s\'ha tancat. Les consultes continuen. ' + (mode === 'so' ? 'Atura i torna a activar el seguiment per recuperar el so.' : 'Toca «Torna a mostrar la finestra».')); }
      else { if (mode !== 'so') openWindow(); if (mode === 'pip') sound.unlock(); else sound.start(); }
      stayAwake();
      $('what').textContent = what.mode === 'demo' ? 'Demostració amb dades inventades. No consulta TMB.' : $('what').textContent;
      lastStep = 0; warned = false; note(`manera ${mode} · so ${sound.route} · finestra ${floating.obstacle() || 'preparada'} · imatges ${floating.frames}`); pending.splice(0).forEach(note);
      store('actiu', world ? null : { what, hash: location.hash }); store('viu', now);
      if ('mediaSession' in navigator) for (const [a, f] of [['play', () => { sound.keep(); floating.keep(); }], ['pause', () => { note('pausa des dels controls'); setTimeout(() => { sound.keep(); floating.keep(); }, 0); }], ['stop', stop]]) try { navigator.mediaSession.setActionHandler(a, f); } catch { /* no admès */ }
      halt = ticker(250, pulse, note); pulse();
    }
    function finish() { if (halt) halt(); halt = null; if (log) { note('final'); $('log').textContent = log.text(); store('registre', log.text()); } engine = null; if (wake) wake.release(); wake = null; world = null; sound.stop(); floating.close(); store('actiu', null); $('status').textContent = 'Seguiment aturat.'; render(); paint(Date.now()); }
    function stop() { if (engine) { engine.stopTracking(true); finish(); } }

    sound.el.addEventListener('timeupdate', pulse); $('video').addEventListener('timeupdate', pulse);
    for (const [t, e] of [[document, 'visibilitychange'], [window, 'pagehide'], [document, 'freeze'], [document, 'resume']]) t.addEventListener(e, () => note(e === 'visibilitychange' ? 'pàgina ' + (document.visibilityState === 'hidden' ? 'amagada' : 'visible') : e));
    // En tornar o recuperar la xarxa, consulta de seguida si ja toca.
    for (const [t, e] of [[document, 'visibilitychange'], [window, 'focus'], [window, 'online']]) t.addEventListener(e, () => { if (engine && document.visibilityState === 'visible') { pulse(); stayAwake(); } });
    $('go').onclick = () => start(job); $('demo').onclick = () => start({ mode: 'demo' }); $('stop').onclick = stop;
    $('manual').onclick = () => { try { start(manual($('train').value.trim(), $('stopSel').value, $('via').value)); } catch (e) { fail(e); } };
    $('again').onclick = () => { openWindow(); if (unlocked) return; unlocked = true; if ($('mode').value === 'pip') sound.unlock(); else sound.start(); }; $('retry').onclick = () => { fail(null); engine.retryAccess(Date.now()); pulse(); };
    $('copy').onclick = () => { const t = $('log').textContent; navigator.clipboard ? navigator.clipboard.writeText(t).then(() => { $('copy').textContent = 'Registre copiat'; }, () => {}) : 0; };
    const small = on => { root.querySelector('.p').classList.toggle('min', on); $('max').hidden = !on; };
    $('min').onclick = () => small(true); $('max').onclick = () => small(false);

    $('mode').value = ['pip', 'pip+so', 'so'].find(m => m === prefer('manera')) || 'pip'; $('mode').onchange = () => { prefer('manera', $('mode').value); render(); };
    $('awake').checked = prefer('pantalla') === '1'; $('awake').onchange = () => { prefer('pantalla', $('awake').checked ? '1' : '0'); if ($('awake').checked) stayAwake(); else if (wake) wake.release(); };

    function load() {
      const wanted = /[#&]motor=(\d+\.\d+\.\d+)(?:&|$)/.exec(location.hash.replace('?', '&'));
      $('update').hidden = !wanted || !older(VERSIO, wanted[1]);
      if (!$('update').hidden) $('update').textContent = `Tens el motor ${VERSIO} i ja hi ha el ${wanted[1]}. Pots continuar; actualitza'l després des d'El meu servei.`;
      try { job = parseLink(location.hash) || job; } catch (e) { fail(e); }
      $('what').textContent = !job ? 'Obre aquesta pantalla des de TMB Agent, segueix un tren a mà o prova la demostració.' : job.mode === 'service' ? 'Servei del ' + job.date.split('-').reverse().join('/') + ' carregat.' : `Tren ${job.train} · ${Motor.stationName(job.stop)}` + (job.via ? ' · Via ' + job.via : '');
      render();
    }
    addEventListener('hashchange', () => { if (!engine) load(); });
    const was = store('actiu'), lastLog = store('registre'), alive = store('viu') || 0; store('actiu', null);
    load(); if (lastLog) $('log').textContent = 'Registre de la sessió anterior\n\n' + lastLog;
    if (was && was.what && was.hash === location.hash && (was.what.mode === 'service' || Date.now() - alive < RESUME)) start(was.what, true);
    paint(Date.now()); requestAnimationFrame(() => floating.attach()); setTimeout(() => floating.attach(), 300);
    // En repòs també pinta: el vídeo ha de tenir imatge abans del toc.
    setInterval(() => { if (!engine) paint(Date.now()); }, 500);
    return window.__tmbUll = { show: () => small(false), state: () => ({ version: VERSIO, on: !!engine, polling: !!engine && engine.watchesTrain && !engine.blocked, received: engine ? engine.receivedAt : 0, stale: warned, alerting: !!shown && Date.now() < alertUntil, stalls: log ? log.stalls : 0, log, engine, sound: sound.route, soundPaused: sound.el.paused, pip: floating.active, pipState: floating.state, pipLast: floating.last, pipReady: floating.ready, frames: floating.frames, alerts: sink.active }), stop };
  }
  /** A la pàgina d'instal·lació d'El meu servei només diu quina versió hi ha. Res més. */
  function announce() {
    if (location.hostname !== 'roberfernandez.github.io' && !document.querySelector('meta[name="motor-iphone"]')) return false;
    document.documentElement.dataset.motorIphone = VERSIO; window.dispatchEvent(new Event('motor-iphone')); return true;
  }
  return { mount, announce, parseLink, readBoard, RunLog };
})();

if (!Ull.announce()) Ull.mount();
})();
