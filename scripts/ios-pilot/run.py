"""Desde la raíz del repositorio. Solo datos inventados y HTTP local.

  python3 scripts/ios-pilot/run.py --smoke           rutas locales (Linux o Mac)
  python3 scripts/ios-pilot/run.py                   matriz completa (macOS con Xcode)
  python3 scripts/ios-pilot/run.py --only canvas,buffer --minutes 30

El iPhone simulado no admite PiP: allí solo se validan la lógica, las consultas y el aviso.
PiP se prueba en el iPad simulado. Nada de esto valida un iPhone real."""
import argparse, json, os, re, signal, subprocess as sp, sys, time
from pathlib import Path
from urllib.request import urlopen, Request
sys.path.insert(0, str(Path(__file__).parent))
from analitza import analyse, load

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

def scenario(dev, name, path, button, leave=20, away=45, back=10, query=''):
    """Toque con XCUITest; el resto (salir, capturas, volver) se hace desde el Mac, sin tocar Safari."""
    udid, folder = dev['udid'], OUT / name
    events = folder / 'events.jsonl'
    hold = (leave or 0) + away + back
    marks = {}
    print('Caso:',name,flush=True)
    shots=[]
    with Server(events) as s, (folder / 'system.log').open('w') as syslog, (folder / 'xcuitest.log').open('w') as xc:
        stream = sp.Popen(['xcrun', 'simctl', 'spawn', udid, 'log', 'stream', '--style', 'compact', '--level', 'debug', '--predicate', PREDICATE], stdout=syslog, stderr=sp.STDOUT)
        test = None
        sp.run(['xcrun', 'simctl', 'terminate', udid, 'com.apple.mobilesafari'], stderr=sp.DEVNULL)   # cap finestra del cas anterior
        try:
            with sp.Popen(['xcrun','simctl','openurl',udid,s.base+path]) as opener:
                try: wait_for(events, 'ready' if path.startswith('/lab') else 'sample', 300)
                finally:
                    if opener.poll() is None: opener.terminate()
            time.sleep(3)
            env = {**os.environ, 'TEST_RUNNER_ULL_BUTTON': button, 'TEST_RUNNER_ULL_EVENTS': str(events.resolve()),
                   'TEST_RUNNER_ULL_HOLD': str(hold), 'TEST_RUNNER_ULL_QUERY': query}
            test = sp.Popen(build(udid) + ['test-without-building', '-resultBundlePath', str(folder / 'Safari.xcresult')], stdout=xc, stderr=sp.STDOUT, env=env)
            tap = wait_for(events, 'tap', 240)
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
    if marks:
        inside = [r for r in rows if marks['away'] < r['at'] < marks['back']]
        asks = [marks['away'], *[r['at'] for r in inside if r['kind'] in ('request', 'lectura')], marks['back']]
        times = [r['time'] for r in inside if r['kind'] == 'sample' and r.get('time') is not None]
        result['outside'] = dict(reads=len(asks) - 2, maxGap=round(max(b - a for a, b in zip(asks, asks[1:])) / 1000, 2),
                                 hidden=any(r.get('hidden') for r in inside), videoAdvanced=len(times) > 1 and times[-1] > times[0])
        # Lo único que importa a los compañeros: ventana confirmada, abierta fuera de Safari y con lecturas.
        openings = [a for a in result['attempts'] if a['openingMs'] is not None]
        result['stableOutside'] = any(a['start'] < marks['back'] and (a['end'] is None or a['end'] >= marks['back']) for a in openings) and result['outside']['maxGap'] < 15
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
    unknown=only-{'labs','ipad','iphone'}-{c['name'] for c in CASES}
    if unknown: sys.exit('Unknown: '+str(unknown))
    build(); results = []; bad = []
    fragment = '#tmbagent?mode=manual&train=405&stop=417&via=2'
    if not only or 'iphone' in only:
        r = guarded(device('iPhone'), 'iphone-motor', '/engine' + fragment, 'Activa', leave=35, away=60); results.append(r)
        # En iPhone simulado se exige lógica correcta, nunca PiP.
        ok = r['verdict'] == 'no-compatible' and not r['attempts'] and not r['errors'] and len(r['foregroundGaps']) >= 2 and all(8 <= g <= 15 for g in r['foregroundGaps'])
        if not ok: bad.append('iphone-motor: consultas o aviso de compatibilidad')
    cases = [c for c in CASES if not only or 'labs' in only or c['name'] in only]
    if cases or 'ipad' in only:
        pad = device('iPad')
        for c in cases:
            path = f"/lab/?font={c['font']}&api={c.get('api', 'webkit')}&so={c.get('so', 'mut')}&cas={c['name']}"
            results.append({**guarded(pad, c['name'], path, 'Obre la finestra', leave=c.get('leave', 20), query=c.get('query', '')), 'why': c['why']})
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
    table += ['', 'PiP no es valorable donde el resultado es «no-compatible». Ningún resultado de simulador valida un iPhone real.']
    text = '\n'.join(table); print(text)
    if os.getenv('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'], 'a') as f: print(text, file=f)
    if any(r['verdict']=='error-arnes' for r in results): bad.append('Hay casos incompletos')
    if bad: sys.exit('\n'.join(bad))

main()
