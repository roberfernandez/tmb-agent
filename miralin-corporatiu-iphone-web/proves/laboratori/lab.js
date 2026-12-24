/* Laboratori: una variable cada vegada, amb dades inventades. Paràmetres: ?font=&api=&so=&cas= */
(async () => {
  const $ = id => document.getElementById(id), q = new URLSearchParams(location.search), W = 352, H = 136, FRESH = +q.get('caduca') || 25;
  for (const id of ['font', 'api', 'so']) {
    if (q.has(id)) $(id).value = q.get(id);
    $(id).onchange = () => { const n = new URLSearchParams({ font: $('font').value, api: $('api').value, so: $('so').value }); location.search = n; };
  }
  const font = $('font').value, api = $('api').value, so = $('so').value, cas = q.get('cas') || [font, api, so].join('-'), session = Math.random().toString(36).slice(2, 10);
  const lines = [], t0 = performance.now(), clock = t => new Date(t).toTimeString().slice(0, 8);
  let v, asked = 0, entered = 0, frames = 0, remote = location.hostname === '127.0.0.1', worst = 0, lastTick = Date.now();
  const info = () => v ? { mode: v.webkitPresentationMode || (document.pictureInPictureElement ? 'standard-pip' : 'inline'), ready: v.readyState, width: v.videoWidth, paused: v.paused, time: +v.currentTime.toFixed(2), enabled: document.pictureInPictureEnabled, supports: v.webkitSupportsPresentationMode ? v.webkitSupportsPresentationMode('picture-in-picture') : null, hidden: document.hidden, focus: document.hasFocus(), frames, entered: !!entered, buffered: v.buffered.length ? +(v.buffered.end(v.buffered.length - 1) - v.currentTime).toFixed(1) : null } : {};
  function log(kind, extra = {}) {
    const row = { kind, cas, session, client: Date.now(), ms: Math.round(performance.now() - t0), ...info(), ...extra };
    lines.push(clock(row.client) + ' ' + kind + ' ' + JSON.stringify({ ...row, kind: undefined, cas: undefined, session: undefined, client: undefined }));
    if (lines.length > 1500) lines.splice(50, 1); $('log').textContent = lines.slice(-14).join('\n');
    if (remote) fetch('/event', { method: 'POST', body: JSON.stringify(row) }).then(r => r.text()).catch(() => {});
  }
  addEventListener('error', e => log('error', { message: e.message })); addEventListener('unhandledrejection', e => log('error', { message: String(e.reason) }));

  let readAt = Date.now(), beat = 0;
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H; const c = canvas.getContext('2d');
  /** Dibuixa com es veurà en l'instant `now`; serveix per al present i per preparar el futur. */
  function draw(now) {
    const age = Math.max(0, Math.floor((now - readAt) / 1000)), old = age >= FRESH;
    c.fillStyle = old ? '#c8102e' : '#000'; c.fillRect(0, 0, W, H); c.textAlign = 'center'; c.fillStyle = old ? '#fff' : '#fd0';
    c.font = '700 30px sans-serif'; c.fillText(old ? 'DADES CADUCADES' : 'Tren 405 · ' + age + 's', W / 2, 46, W - 20);
    c.fillStyle = '#fff'; c.font = '700 40px sans-serif'; c.fillText('lectura ' + clock(readAt), W / 2, 106, W - 20);
    c.fillStyle = ++beat % 2 ? '#111' : '#333'; c.fillRect(W - 4, H - 4, 4, 4);
  }

  /* Vídeo fabricat al telèfon: cada lectura prepara els 25 s següents i una cua «DADES CADUCADES».
   * Hipòtesi per provar: si iOS atura la pàgina però no el vídeo, la imatge caduca sola. */
  async function buffered(video) {
    const MS = window.ManagedMediaSource || window.MediaSource; if (!MS || !window.VideoEncoder) throw Error('Sense WebCodecs o MediaSource');
    const pick = async (...list) => { for (const x of list) { const o = { codec: x, width: W, height: H, bitrate: 300000, framerate: 2, latencyMode: 'realtime', ...(x[0] === 'a' ? { avc: { format: 'avc' } } : {}) }; try { if (MS.isTypeSupported(`video/mp4; codecs="${x}"`) && (await VideoEncoder.isConfigSupported(o)).supported) return o; } catch { /* el següent */ } } throw Error('Cap còdec admès'); };
    const conf = await pick(...(q.get('codec') ? [q.get('codec')] : ['avc1.42001f', 'avc1.42e01e', 'vp09.00.10.08']));
    const ms = new MS(); video.disableRemotePlayback = true;
    try { video.srcObject = ms; } catch { video.src = URL.createObjectURL(ms); }
    await new Promise((ok, no) => { ms.addEventListener('sourceopen', ok, { once: true }); setTimeout(() => no(Error('MediaSource no s\'obre')), 8000); });
    const sb = ms.addSourceBuffer(`video/mp4; codecs="${conf.codec}"`); let out = [], desc = null, seq = 0, started = false, busy = false, wanted = false;
    const done = fn => new Promise((ok, no) => { sb.addEventListener('updateend', ok, { once: true }); sb.addEventListener('error', () => no(Error('SourceBuffer')), { once: true }); fn(); });
    const enc = new VideoEncoder({ output: (k, m) => { const data = new Uint8Array(k.byteLength); k.copyTo(data); out.push(data); if (m?.decoderConfig?.description) desc = m.decoderConfig.description.slice ? m.decoderConfig.description.slice(0) : m.decoderConfig.description; }, error: e => log('error', { message: 'codificador: ' + e.message }) });
    enc.configure(conf);
    return async function refresh() {
      if (busy) { wanted = true; return; } busy = true;
      try {
        const began = performance.now(), now = Date.now(), plan = [];
        for (let i = 0; i < FRESH; i++) plan.push([now + i * 1000, 1000]);
        for (let i = 0; i < 20; i++) plan.push([now + (FRESH + i) * 1000, 1000]);
        out = []; let ts = 0;
        for (const [at, duration] of plan) { draw(at); const f = new VideoFrame(canvas, { timestamp: ts * 1000, duration: duration * 1000 }); enc.encode(f, { keyFrame: true }); f.close(); ts += duration; }
        await enc.flush(); if (out.length !== plan.length) throw Error('fotogrames ' + out.length);
        if (!started) { await done(() => sb.appendBuffer(FMP4.init({ width: W, height: H, codec: conf.codec, config: desc }))); }
        const start = started ? Math.ceil(video.currentTime * 1000) + 300 : 0;
        if (started) await done(() => sb.remove(start / 1000, Infinity));
        const bytes = FMP4.fragment(++seq, start, out.map((data, i) => ({ data, duration: plan[i][1] })));
        await done(() => sb.appendBuffer(bytes)); started = true;
        log('buffer', { codec: conf.codec, bytes: bytes.length, cost: Math.round(performance.now() - began), managed: !!window.ManagedMediaSource });
      } finally { busy = false; if (wanted) { wanted = false; refresh(); } }
    };
  }
  /** Pista d'àudio silenciosa: només canvia aquesta variable. */
  function audioTrack() { const x = new AudioContext(), d = x.createMediaStreamDestination(), g = x.createGain(), o = x.createOscillator(); g.gain.value = 0; o.connect(g).connect(d); o.start(); return [x, d.stream.getAudioTracks()[0]]; }

  v = document.createElement('video'); v.muted = so === 'mut'; v.playsInline = true; v.setAttribute('playsinline', ''); v.disableRemotePlayback = true;
  let host = $('stage'), refresh = null, ctx = null;
  if (font === 'ombra') { host = host.appendChild(document.createElement('div')).attachShadow({ mode: 'open' }); host.innerHTML = '<style>*{position:absolute;inset:0;width:100%;height:100%}</style>'; }
  host.append(v); if (font === 'canvas' || font === 'ombra') host.append(canvas);
  for (const n of ['loadedmetadata', 'canplay', 'playing', 'pause', 'waiting', 'stalled', 'ended', 'error', 'enterpictureinpicture', 'leavepictureinpicture', 'webkitpresentationmodechanged']) v.addEventListener(n, () => {
    if (n === 'enterpictureinpicture') entered = Date.now();
    log('video', { stage: n, sinceAsk: asked ? Date.now() - asked : null, sinceEnter: entered ? Date.now() - entered : null, message: v.error?.message });
    if (n === 'leavepictureinpicture') entered = 0; show();
  });
  if (v.requestVideoFrameCallback) { const f = () => { frames++; v.requestVideoFrameCallback(f); }; v.requestVideoFrameCallback(f); }
  function show() { const o = info(); $('state').textContent = entered ? 'Finestra OBERTA' : /picture/.test(o.mode) ? 'Demanada; iOS encara no confirma' : o.enabled === false ? 'Aquest dispositiu diu que no admet finestra flotant' : o.ready >= 2 ? 'Preparat' : 'Preparant…'; }

  try {
    draw(Date.now());
    if (font === 'mp4') { v.loop = true; v.preload = 'auto'; v.src = window.__control || 'control.mp4'; v.load(); }
    else if (font === 'buffer') { refresh = await buffered(v); await refresh(); }
    else { const s = canvas.captureStream(8); if (so === 'audio') { let t; [ctx, t] = audioTrack(); s.addTrack(t); } v.srcObject = s; draw(Date.now()); }
  } catch (e) { log('error', { message: String(e) }); }
  function tick() {
    const now = Date.now(); worst = Math.max(worst, now - lastTick); lastTick = now;
    if (now - readAt >= 10000 && !window.__atura) { readAt = now; log('lectura'); if (refresh) refresh().catch(e => log('error', { message: String(e) })); }
    if (!refresh && font !== 'mp4') draw(now);
  }
  let timer = setInterval(tick, 500);
  try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),500)'], { type: 'text/javascript' }))); w.onmessage = () => { clearInterval(timer); tick(); }; w.onerror = () => log('worker', { message: 'bloquejat' }); } catch { log('worker', { message: 'no disponible' }); }
  setInterval(() => { log('sample', { worst }); worst = 0; show(); }, 2000);
  for (const [t, n] of [[document, 'visibilitychange'], [window, 'focus'], [window, 'blur'], [window, 'pagehide'], [window, 'pageshow'], [document, 'freeze'], [document, 'resume']]) t.addEventListener(n, () => log('page', { stage: n }));

  $('go').onclick = e => {
    asked = Date.now(); log('tap', { trusted: e.isTrusted, gesture: navigator.userActivation?.isActive }); if (ctx) ctx.resume();
    const no = x => log('refused', { message: String(x) });
    try { if (api === 'webkit' && v.webkitSetPresentationMode) v.webkitSetPresentationMode('picture-in-picture'); else v.requestPictureInPicture().then(() => log('resolved'), no); } catch (x) { no(x); }
    v.play().catch(x => log('play', { message: String(x) }));
  };
  $('stop').onclick = () => { log('stop'); if (v.webkitSetPresentationMode) v.webkitSetPresentationMode('inline'); else if (document.pictureInPictureElement) document.exitPictureInPicture(); };
  $('copy').onclick = async () => { const t = navigator.userAgent + '\n' + lines.join('\n'); try { await navigator.clipboard.writeText(t); $('copy').textContent = 'Copiat'; } catch { $('log').textContent = t; } };
  window.__lab = { info, lines, v, canvas }; log('ready'); show();
})();
