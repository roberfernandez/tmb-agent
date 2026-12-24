"""Desde la raíz del repositorio. Solo datos inventados y HTTP local.

  python3 scripts/ios-pilot/run.py --smoke           rutas locales (Linux o Mac)
  python3 scripts/ios-pilot/run.py                   matriz completa (macOS con Xcode)
  python3 scripts/ios-pilot/run.py --only motor-15   jornada sintética completa, a tiempo real
  python3 scripts/ios-pilot/run.py --only llargs     todas las pruebas largas (unas 3 horas)

El iPhone simulado no admite PiP: allí solo se validan la lógica, las consultas y el aviso.
PiP se prueba en el iPad simulado. Nada de esto valida un iPhone real."""
import argparse, json, os, re, signal, subprocess as sp, sys, time
from pathlib import Path
from urllib.request import urlopen, Request
sys.path.insert(0, str(Path(__file__).parent))
from analitza import analyse, engine, load, moves, outside, problems, still

OUT = Path('ios-results'); OUT.mkdir(exist_ok=True)
FOLDER = Path('scripts/ios-pilot')
AWAY = 'com.apple.Preferences'
# font, api, so: laboratorio. leave: segundos hasta salir de Safari. query: consultas de XCUITest.
# Cada caso cambia una sola variable respecto a «canvas».
CASES = [
    dict(name='mp4', font='mp4', why='control: vídeo convencional'),
    dict(name='canvas', font='canvas', why='referencia: captureStream sin consultas de XCUITest'),
    dict(name='canvas-consultes', font='canvas', query='2,12,22', why='¿cierra la ventana XCUITest?'),
    dict(name='canvas-surt-ja', font='canvas', leave=1, why='salir de Safari nada más abrir'),
    dict(name='canvas-dins', font='canvas', leave=None, why='permanecer en Safari'),
    dict(name='canvas-estandard', font='canvas', api='estandard', why='API estándar'),
    dict(name='canvas-audio', font='canvas', so='audio', why='pista de audio silenciosa'),
    dict(name='canvas-fora', font='fora', why='canvas fuera del documento'),
    dict(name='canvas-ombra', font='ombra', why='Shadow DOM'),
    dict(name='buffer', font='buffer', why='H.264 local con caducidad'),
]
# Pruebas largas. min: jornada sintética con el motor real y HTTP local; canvis: segundos entre aplicaciones.
LONG = [
    dict(name='motor-canvis', min=12, canvis=12, why='motor real cambiando de aplicación cada 12 s'),
    dict(name='motor-15', min=15, why='motor real, jornada de 15 min con averías'),
    dict(name='motor-30', min=30, why='motor real, jornada de 30 min con averías'),
    dict(name='motor-60', min=60, why='motor real, jornada de 60 min con averías'),
    dict(name='canvas-llarg', font='canvas', away=900, why='Canvas durante 15 min'),
    dict(name='buffer-llarg', font='buffer', away=900, why='H.264 local durante 15 min'),
]
APPS = [AWAY, 'com.apple.mobileslideshow', 'com.apple.DocumentsApp', 'com.apple.mobilecal', 'com.apple.mobilesafari']
PREDICATE = ('eventMessage CONTAINS[c] "pictureinpicture" OR eventMessage CONTAINS[c] "picture in picture" OR '
             'process CONTAINS[c] "pip" OR subsystem CONTAINS[c] "avkit" OR subsystem CONTAINS[c] "pegasus" OR '
             '(subsystem == "com.apple.WebKit" AND (category == "Fullscreen" OR category == "Media" OR '
             'category == "ProcessSuspension" OR category == "MediaSession"))')

def simctl(*args, timeout=180):
    return sp.check_output(['xcrun', 'simctl', *args], text=True, timeout=timeout).strip()

def wait_for(path, kind, seconds):
    end = time.time() + seconds
    while time.time() < end:
        for r in load(path) if path.exists() else []:
            if r['kind'] == 'error': raise RuntimeError(r)
            if r['kind'] == kind: return r['at']
        time.sleep(.2)
    raise RuntimeError('Sin evento: ' + kind)

class Server:
    def __init__(self, events):
        events.parent.mkdir(parents=True, exist_ok=True); events.write_text('')
        self.p = sp.Popen(['node', str(FOLDER / 'server.mjs')], stdout=sp.PIPE, text=True, env={**os.environ, 'ULL_EVENTS': str(events.resolve())})
        self.url = self.p.stdout.readline().strip()
        if not self.url.startswith('http://127.0.0.1:'): raise RuntimeError('Local fixture failed to start')
        self.base = self.url.split('/#')[0]
    def __enter__(self): return self
    def __exit__(self, *_): self.p.terminate(); self.p.wait()

def smoke():
    events = OUT / 'smoke' / 'events.jsonl'
    with Server(events) as s:
        for path, marker in [('/', 'installEye'), ('/engine', 'probe.js'), ('/el-meu-servei.user.js', 'Ull.mount()'),
                             ('/miralin/routes/4/stops/417', 'tableArrivals'), ('/lab/?font=canvas', 'lab.js'),
                             ('/lab/lab.js', 'captureStream'), ('/lab/fmp4.js', 'moof')]:
            with urlopen(s.base + path, timeout=5) as r:
                assert marker in r.read().decode(), path
                assert path == '/' or 'unsafe-inline' not in r.headers['Content-Security-Policy'].split('script-src')[1].split(';')[0], path
        urlopen(Request(s.base + '/event', data=b'{"kind":"smoke"}'), timeout=5).close()
        assert [r['kind'] for r in load(events)] == ['request', 'smoke']
    print('Local fixtures OK')

def device(kind):
    found = [(tuple(map(int, key.split('iOS-')[1].split('-'))), d['name'], d['udid'])
             for key, items in json.loads(simctl('list', 'devices', 'available', '-j'))['devices'].items() if '.iOS-' in key
             for d in items if d['name'].startswith(kind)]
    if not found: raise RuntimeError('No hay simulador de ' + kind)
    version, name, udid = max(found)
    print('==', name, version, flush=True)
    simctl('bootstatus', udid, '-b', timeout=420)
    return dict(name=name, ios='.'.join(map(str, version)), udid=udid)

def build(udid=None):
    base = ['xcodebuild', '-project', str(FOLDER / 'UllProbe.xcodeproj'), '-scheme', 'Probe', '-derivedDataPath', 'ios-derived', '-parallel-testing-enabled', 'NO']
    if not udid:
        sp.run(['xcodegen', 'generate'], cwd=FOLDER, check=True)
        return sp.run(base + ['-destination', 'generic/platform=iOS Simulator', 'build-for-testing'], check=True, timeout=600)
    return base + ['-destination', 'platform=iOS Simulator,id=' + udid]

def scenario(dev, name, path, button, leave=20, away=45, back=10, query='', every=0, canvis=0, plan=False):
    """Toque con XCUITest; el resto (salir, capturas, volver) se hace desde el Mac, sin tocar Safari."""
    udid, folder = dev['udid'], OUT / name
    events = folder / 'events.jsonl'
    hold = (leave or 0) + away + back
    marks = {}
    print('Caso:',name,flush=True)
    shots=[]; visual=[]; switched=[]
    def launch(app):
        # Una aplicación ausente o lenta no debe anular una hora de prueba.
        try: simctl('launch', udid, app, timeout=60); switched.append([int(time.time() * 1000), app])
        except (sp.CalledProcessError, sp.TimeoutExpired) as e: print('No abre', app, str(e)[:120], flush=True)
    def picture(tag):
        file = folder / (tag + '.png')
        try: sp.run(['xcrun', 'simctl', 'io', udid, 'screenshot', str(file)], timeout=30, stdout=sp.DEVNULL, stderr=sp.DEVNULL)
        except sp.TimeoutExpired: pass
        return file
    def long_run(end):
        """Fuera de Safari: parejas de capturas (¿se mueve la imagen?) y, si toca, cambios de aplicación."""
        next_pair, next_app, n, i = time.time() + 10, time.time() + canvis, 0, 0
        while time.time() < end - 8:
            if canvis and time.time() >= next_app:
                i += 1; launch(APPS[i % len(APPS)]); next_app = time.time() + canvis
            if time.time() >= next_pair:
                n += 1; at = int(time.time() * 1000)
                a = picture(f'fora-{n:02}-a'); time.sleep(3); b = picture(f'fora-{n:02}-b')
                visual.append(dict(at=at, **((moves(a, b) if a.exists() and b.exists() else None) or dict(changed=None))))
                next_pair = time.time() + every
            time.sleep(.5)
    with Server(events) as s, (folder / 'system.log').open('w') as syslog, (folder / 'xcuitest.log').open('w') as xc:
        stream = sp.Popen(['xcrun', 'simctl', 'spawn', udid, 'log', 'stream', '--style', 'compact', '--level', 'default' if every else 'debug', '--predicate', PREDICATE], stdout=syslog, stderr=sp.STDOUT)
        test = None
        sp.run(['xcrun', 'simctl', 'terminate', udid, 'com.apple.mobilesafari'], stderr=sp.DEVNULL)   # cap finestra del cas anterior
        try:
            with sp.Popen(['xcrun','simctl','openurl',udid,s.base+path]) as opener:
                try: wait_for(events, 'ready' if path.startswith('/lab') else 'sample', 300)
                finally:
                    if opener.poll() is None: opener.terminate()
            time.sleep(3)
            if plan:
                ends = next(r['end'] for r in reversed(load(events)) if r['kind'] == 'jornada')
                hold = (ends - time.time() * 1000) / 1000 + back + 40                # XCUITest cuenta desde el toque, algo posterior
            env = {**os.environ, 'TEST_RUNNER_ULL_BUTTON': button, 'TEST_RUNNER_ULL_EVENTS': str(events.resolve()),
                   'TEST_RUNNER_ULL_HOLD': str(hold), 'TEST_RUNNER_ULL_QUERY': query}
            test = sp.Popen(build(udid) + ['test-without-building', '-resultBundlePath', str(folder / 'Safari.xcresult')], stdout=xc, stderr=sp.STDOUT, env=env)
            tap = wait_for(events, 'tap', 240)
            if every:                                                              # sin ventana no tiene sentido gastar una hora
                limit = time.time() + 20
                while not any(r.get('stage', '').endswith('enterpictureinpicture') for r in load(events)):
                    if time.time() > limit: raise RuntimeError('La ventana no se abrió tras el toque')
                    time.sleep(.5)
            if plan: away = max(60, (ends - tap) / 1000 - (leave or 0) + 20)     # hasta después del final previsto, para ver que acaba solo
            def at(seconds, tag):
                time.sleep(max(0, tap / 1000 + seconds - time.time()))
                if tag: shots.append(sp.Popen(['xcrun','simctl','io',udid,'screenshot',str(folder/(tag+'.png'))]))
            if leave is None:
                for t in (3, 8, 20, away): at(t, f'safari-{t}s')
            else:
                if leave > 8:
                    for t in (3, 8): at(t, f'safari-{t}s')
                at(leave, ''); marks['away'] = int(time.time() * 1000)
                simctl('launch', udid, AWAY)
                if every: long_run(tap / 1000 + leave + away)
                else:
                    for t in (3, 15, away - 3): at(leave + t, f'fora-{t}s')
                at(leave + away, ''); marks['back'] = int(time.time() * 1000)
                simctl('launch', udid, 'com.apple.mobilesafari')
                at(leave + away + 5, 'tornada')
            code = test.wait(timeout=240)
        finally:
            if test and test.poll() is None: test.kill()
            for shot in shots:
                try: shot.wait(timeout=3)
                except sp.TimeoutExpired: shot.kill(); shot.wait()
            stream.send_signal(signal.SIGINT)
            try: stream.wait(timeout=10)
            except sp.TimeoutExpired: stream.kill(); stream.wait()
    rows = load(events)
    result = dict(case=name, device=dev['name'], ios=dev['ios'], leave=leave, query=query, xcuitest=code, marks=marks,
                  **analyse(rows, (folder / 'system.log').read_text(errors='replace').splitlines()))
    result['visual'], result['switched'] = visual, switched
    if marks:
        # «Fuera» lo dice Safari (pierde el foco), no la orden de abrir otra aplicación: tarda varios segundos.
        spans = [[max(a, marks['away']), b] for a, b in outside(rows) if b > marks['away']]
        first, last = (spans[0][0], spans[-1][1]) if spans else (marks['away'], marks['back'])
        if plan:
            e = result['engine'] = engine(rows); last = min(last, e['ended'] or last); bad = problems(e)
        inside = [r for r in rows if first < r['at'] < last]
        asks = [first, *[r['at'] for r in inside if r['kind'] in ('request', 'lectura')], last]
        samples = [r for r in inside if r['kind'] == 'sample' and r.get('time') is not None]
        freeze = moved = 0
        for p, q in zip(samples, samples[1:]):              # tiempo de vídeo sin avanzar entre muestras
            if q['time'] > p['time'] + .05: moved = 0
            else: moved += (q['at'] - p['at']) / 1000; freeze = max(freeze, moved)
        result['outside'] = dict(seconds=round(sum(b - a for a, b in spans) / 1000), reads=len(asks) - 2, maxGap=round(max(b - a for a, b in zip(asks, asks[1:])) / 1000, 2),
                                 hidden=any(r.get('hidden') for r in inside), videoAdvanced=len(samples) > 1 and samples[-1]['time'] > samples[0]['time'], longestFreeze=round(freeze, 1))
        if plan: result['outside']['maxGap'] = e['maxGap']      # en un traslado sin tren el motor no debe consultar
        # Lo único que importa a los compañeros: ventana confirmada, abierta fuera de Safari y con lecturas.
        openings = [a for a in result['attempts'] if a['openingMs'] is not None]
        kept = any(a['start'] < last and (a['end'] is None or a['end'] >= last - (4000 if plan else 1500)) for a in openings)
        result['stableOutside'] = bool(spans) and kept and result['outside']['maxGap'] <= (24 if plan else 15)
        if every:
            if not plan: bad = []
            if not spans: bad.append('Safari nunca perdió el foco')
            if not kept: bad.append('la ventana no siguió abierta hasta el final')
            seen = [v for v in visual if first < v['at'] < last - 5000 and v['changed'] is not None]
            if not seen: bad.append('sin capturas comparables')
            quiet = still(seen, rows)
            if quiet: bad.append(f'imagen quieta en {len(quiet)} de {len(seen)} parejas de capturas')
            if freeze > 6: bad.append(f'vídeo parado {freeze:.0f} s')
            result['problems'] = bad
    fg = [r['at'] for r in rows if r['kind'] == 'request' and r['at'] < marks.get('away', 1e18)]
    result['foregroundGaps'] = [round((b - a) / 1000, 1) for a, b in zip(fg, fg[1:])]
    (folder / 'result.json').write_text(json.dumps(result, indent=2, ensure_ascii=False))
    print(name, '→', result['verdict'], result.get('outside', ''), flush=True)
    return result

def guarded(*args, **kw):
    try: return scenario(*args, **kw)
    except Exception as e:
        print('ERROR', args[1], e, flush=True); return dict(case=args[1], verdict='error-arnes', message=str(e)[:500])

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--smoke', action='store_true'); ap.add_argument('--only', default=''); ap.add_argument('--minutes', type=float, default=3)
    a = ap.parse_args()
    if a.smoke: return smoke()
    only = set(filter(None, a.only.split(',')))
    unknown=only-{'labs','llargs','ipad','iphone'}-{c['name'] for c in CASES+LONG}
    if unknown: sys.exit('Unknown: '+str(unknown))
    build(); results = []; bad = []
    fragment = '#tmbagent?mode=manual&train=405&stop=417&via=2'
    if not only or 'iphone' in only:
        r = guarded(device('iPhone'), 'iphone-motor', '/engine' + fragment, 'Activa', leave=35, away=60); results.append(r)
        # En iPhone simulado se exige lógica correcta, nunca PiP.
        ok = r['verdict'] == 'no-compatible' and not r['attempts'] and not r['errors'] and len(r['foregroundGaps']) >= 2 and all(8 <= g <= 15 for g in r['foregroundGaps'])
        if not ok: bad.append('iphone-motor: consultas o aviso de compatibilidad')
    cases = [c for c in CASES if not only or 'labs' in only or c['name'] in only]
    long = [c for c in LONG if 'llargs' in only or c['name'] in only]
    if cases or long or 'ipad' in only:
        pad = device('iPad')
        for c in cases:
            path = f"/lab/?font={c['font']}&api={c.get('api', 'webkit')}&so={c.get('so', 'mut')}&cas={c['name']}"
            results.append({**guarded(pad, c['name'], path, 'Obre la finestra', leave=c.get('leave', 20), query=c.get('query', '')), 'why': c['why']})
            (OUT/'resultats.json').write_text(json.dumps(results,indent=2,ensure_ascii=False))
        for c in long:
            if 'min' in c:
                r = guarded(pad, c['name'], f"/jornada?min={c['min']}", 'Activa', leave=5, every=30 if c.get('canvis') else 60, canvis=c.get('canvis', 0), plan=True)
            else: r = guarded(pad, c['name'], f"/lab/?font={c['font']}&api=webkit&so=mut&cas={c['name']}", 'Obre la finestra', leave=5, away=c['away'], every=60)
            results.append({**r, 'why': c['why']}); bad += [c['name'] + ': ' + x for x in r.get('problems', [])]
            (OUT/'resultats.json').write_text(json.dumps(results,indent=2,ensure_ascii=False))
        if not only or 'ipad' in only:
            r = guarded(pad, 'ipad-motor', '/engine' + fragment, 'Activa', leave=5, away=a.minutes * 60); results.append(r)
            if r['verdict'] == 'error-arnes': bad.append('ipad-motor: el arnés no terminó')
            elif r['compatible'] and not r['stableOutside']: bad.append('ipad-motor: ventana o consultas no estables')
    (OUT / 'resultats.json').write_text(json.dumps(results, indent=2, ensure_ascii=False))
    table = ['### Safari · simuladores', '', '| Caso | Dispositivo | Resultado | Duración | Fuera de Safari | Qué comprueba |', '|---|---|---|---|---|---|']
    for r in results:
        last = (r.get('attempts') or [{}])[-1]
        table.append(f"| {r['case']} | {r.get('device', '')} {r.get('ios', '')} | {r['verdict']} | {last.get('seconds', '')} s | {json.dumps(r.get('outside', ''), ensure_ascii=False)} | {r.get('why', 'motor real')} |")
    for r in results:
        if 'problems' in r: table += ['', f"**{r['case']}**: " + ('; '.join(r['problems']) or 'cumple todas las condiciones') + '. ' + json.dumps(r.get('engine', {}), ensure_ascii=False)]
    table += ['', 'PiP no es valorable donde el resultado es «no-compatible». Ningún resultado de simulador valida un iPhone real.']
    text = '\n'.join(table); print(text)
    if os.getenv('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'], 'a') as f: print(text, file=f)
    if any(r['verdict']=='error-arnes' for r in results): bad.append('Hay casos incompletos')
    if bad: sys.exit('\n'.join(bad))

main()
