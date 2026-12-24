"""Run from repository root. Only uses synthetic data and loopback HTTP."""
import re, json, os, subprocess as sp, sys, time
from pathlib import Path
from urllib.request import urlopen, Request

out = Path('ios-results')
out.mkdir(exist_ok=True)
events = out / 'events.jsonl'
events.write_text('')
udid = None

def sim(*args, timeout=180):
    return sp.check_output(['xcrun', 'simctl', *args], text=True, timeout=timeout).strip()

def rows():
    return [json.loads(line) for line in events.read_text().splitlines(keepends=True)
            if line.endswith('\n')]

def wait_for(kind,seconds=75):
    for _ in range(seconds*2):
        for row in rows():
            if row['kind'] == 'error':
                raise RuntimeError(row)
            if row['kind'] == kind:
                return row['at']
        time.sleep(.5)
    raise RuntimeError('No event: '+kind)

def shot(name):
    sim('io', udid, 'screenshot', str(out / (name+'.png')))

def smoke(base):
    for path, marker in [('/', 'installEye'), ('/engine', 'probe.js'),
                         ('/el-meu-servei.user.js', 'Ull.mount()'),
                         ('/miralin/routes/4/stops/417', 'tableArrivals')]:
        with urlopen(base+path,timeout=5) as r:
            assert marker in r.read().decode(), path
    urlopen(Request(base+'/event', data=b'{"kind":"smoke"}'),timeout=5).close()
    assert [r['kind'] for r in rows()] == ['request','smoke']
    print('Local fixtures OK')

def run(url):
    global udid
    devices=json.loads(sim('list','devices','available','-j'))['devices']
    choices=[(tuple(map(int,key.split('iOS-')[1].split('-'))),d['name'],d['udid'])
             for key,items in devices.items() if '.iOS-' in key
             for d in items if d['name'].startswith('iPhone') and d['state']=='Shutdown']
    if not choices:
        raise RuntimeError('No available iPhone simulator on this runner')
    version,name,udid=max(choices)
    print(name,version,flush=True)
    sim('bootstatus',udid,'-b',timeout=420)
    folder=Path('scripts/ios-pilot')
    sp.run(['xcodegen','generate'],cwd=folder,check=True)
    build=['xcodebuild','-project',str(folder/'UllProbe.xcodeproj'),'-scheme','Probe',
           '-destination','platform=iOS Simulator,id='+udid,'-parallel-testing-enabled','NO',
           '-derivedDataPath','ios-derived']
    sp.run(build+['build-for-testing'],check=True,timeout=420)
    with sp.Popen(['xcrun','simctl','openurl',udid,url]) as opener:
        try:
            wait_for('pilot',300)
            print('Safari loaded the pilot',flush=True)
        finally:
            if opener.poll() is None:
                opener.terminate()
    shot('01-pilot')
    wait_for('sample')
    with (out/'xcuitest.log').open('w') as stream:
        test=sp.run(build+['test-without-building','-resultBundlePath','Safari.xcresult'],
                    stdout=stream,stderr=sp.STDOUT,timeout=450)
    trace=(out/'xcuitest.log').read_text()
    print(trace[-4000:])
    print('VIDEO:',[r for r in rows() if r['kind']=='video'][-28:])
    print('Events:',[r for r in rows() if r['kind'] in ('tap','pointer','error')],rows()[-2:])
    sp.run(['xcrun','xcresulttool','export','attachments','--path','Safari.xcresult',
            '--output-path',str(out/'captures')],check=False)
    if test.returncode:
        shot('failure')
        raise RuntimeError('XCUITest failed, see xcuitest.log')
    switched=int(re.search(r'ULL_SETTINGS_MS=([0-9]+)',trace)[1])
    back=int(re.search(r'ULL_RETURN_MS=([0-9]+)',trace)[1])
    logs=rows()
    samples=[r for r in logs if r['kind']=='sample']
    times=[r['at'] for r in logs if r['kind']=='request']
    fg=[t for t in times if t<switched]
    gaps=[round((b-a)/1000,2) for a,b in zip(fg,fg[1:])]
    taps=[r for r in logs if r['kind']=='tap']
    actions=[r['name'] for r in logs if r['kind']=='action']
    result=dict(actions=actions,mp4PiP=any(r['kind']=='video' and r.get('active') and r['stage'].startswith(('control','mp4')) for r in logs),
                taps=taps,documentCount=len({s['session'] for s in samples}),
                resumed=any(s['at']>=back and s['on'] and s['session']==taps[0]['session'] for s in samples) if taps else False,
                pipError=next((s['pipError'] for s in samples if s['pipError']),None),
                device=name,ios=version,foregroundIntervals=gaps,
                foregroundReads=max(s['reads'] for s in samples if s['at']<switched),
                requestsInSettings=sum(switched<t<back for t in times),
                hiddenObserved=any(s['hidden'] for s in samples),
                pipObserved=any(s['pip'] for s in samples),
                requestsAfterReturn=sum(t>=back for t in times),
                errors=[r for r in logs if r['kind'] in ('error','query')])
    summary=json.dumps(result,indent=2)
    print(summary)
    (out/'result.json').write_text(summary)
    if os.getenv('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'],'a') as f:
            print('### Safari · iPhone simulado\n    '+summary.replace('\n','\n    '),file=f)
            print('\nPiP y segundo plano son observaciones. Sin gesto físico ni extensión instalada.',file=f)
    if len(set(actions))<5 or not taps or not taps[0]['trusted'] or result['errors'] or result['foregroundReads']<3 or len(gaps)<2 or not all(8<=g<=15 for g in gaps):
        raise RuntimeError('Check foreground polling, privacy or page errors')

with sp.Popen(['node','scripts/ios-pilot/server.mjs'],stdout=sp.PIPE,text=True) as server:
    try:
        url=server.stdout.readline().strip()
        if not url.startswith('http://127.0.0.1:'):
            raise RuntimeError('Local fixture failed to start')
        if '--smoke' in sys.argv:
            smoke(url.split('/#')[0])
        else:
            run(url)
    finally:
        server.terminate()
        if udid and not os.getenv('GITHUB_ACTIONS'):
            sim('shutdown',udid)
