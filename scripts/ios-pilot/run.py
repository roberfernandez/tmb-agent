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

    wait_for('sample')
    with (out/'xcuitest.log').open('w') as stream:
        test=sp.run(build+['test-without-building','-resultBundlePath','Safari.xcresult'],
                    stdout=stream,stderr=sp.STDOUT,timeout=650)
    trace=(out/'xcuitest.log').read_text()
    print(trace[-4000:])
    print('VIDEO:',[r for r in rows() if r['kind']=='video'][-28:])
    print('Events:',[r for r in rows() if r['kind'] in ('tap','pointer','error')],rows()[-2:])
    if test.returncode:

        raise RuntimeError('XCUITest failed, see xcuitest.log')
    switched=int(re.search(r'ULL_HOME_MS=([0-9]+)',trace)[1])
    back=int(re.search(r'ULL_RETURN_MS=([0-9]+)',trace)[1])
    logs=rows()
    samples=[r for r in logs if r['kind']=='sample']
    times=[r['at'] for r in logs if r['kind']=='request']
    fg=[t for t in times if t<switched]
    gaps=[round((b-a)/1000,2) for a,b in zip(fg,fg[1:])]
    taps=[r for r in logs if r['kind']=='tap']
    actions=[r['name'] for r in logs if r['kind']=='action']
    active=[r for r in samples if r['pip']]
    during=[r for r in samples if switched<r['at']<back]
    background=[t for t in times if switched<t<back]
    marked=[switched,*background,back]
    maxgap=round(max(b-a for a,b in zip(marked,marked[1:]))/1000,2)
    mp4=[r for r in samples if r['mp4']['active']]
    result=dict(actions=actions,mp4Samples=len(mp4),
                mp4Playing=any(not r['mp4']['paused'] and r['mp4']['time']>0 for r in samples),
                mp4Transitions=[(r['at'],r.get('mode')) for r in logs if r.get('stage')=='control-webkitpresentationmodechanged'],
                firstPipSpanSeconds=round((active[-1]['clientMs']-active[0]['clientMs'])/1000,2) if active and active[0]['session']==active[-1]['session'] else None,
                pipOnHome=sum(r['pip'] for r in during),samplesOnHome=len(during),
                videoAdvancedOnHome=len(during)>1 and during[-1]['videoTime']>during[0]['videoTime'],
                maxBackgroundGapSeconds=maxgap,droppedReports=max(s['dropped'] for s in samples),
                transitions=[(r['at'],r.get('mode')) for r in logs if r.get('stage')=='ull-webkitpresentationmodechanged'],
                taps=taps,documentCount=len({s['session'] for s in samples}),
                resumed=any(s['at']>=back and s['on'] and s['session']==taps[0]['session'] for s in samples) if taps else False,
                pipError=next((s['pipError'] for s in samples if s['pipError']),None),
                device=name,ios=version,foregroundIntervals=gaps,
                foregroundReads=max(s['reads'] for s in samples if s['at']<switched),
                requestsOnHome=sum(switched<t<back for t in times),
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
    if not active or not during or not all(r['pip'] for r in during) or maxgap>15 or not result['resumed'] or not result['videoAdvancedOnHome']:
        raise RuntimeError('PiP or playback continuity not established')
    if not taps or not taps[0]['trusted'] or result['errors'] or result['foregroundReads']<3 or len(gaps)<2 or not all(8<=g<=15 for g in gaps):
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
