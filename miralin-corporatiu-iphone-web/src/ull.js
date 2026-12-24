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
    function stop() { if (engine) { engine.stopTracking(); finish(); } }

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
