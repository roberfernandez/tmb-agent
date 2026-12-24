"""Classifica cada intent de finestra flotant a partir dels esdeveniments, sense confiar en el mode.

Ús: python3 scripts/ios-pilot/analitza.py ios-results/<cas>/events.jsonl [system.log]

  no-compatible     el dispositiu diu pictureInPictureEnabled=false: el resultat no val per a PiP
  inici-cancel·lat  mode picture-in-picture → inline sense enterpictureinpicture (temporitzador de 5 s de WebKit)
  no-confirmada     mode picture-in-picture, sense entrada ni tancament fins al final del registre
  oberta-i-tancada  entrada confirmada i tancament posterior
  oberta            entrada confirmada i cap tancament fins al final
  refusada          no hi ha hagut ni canvi de mode
"""
import json, re, sys
from datetime import datetime
from pathlib import Path

STALE = 25                          # segons; el mateix llindar que la franja vermella del motor

def load(path):
    """Ordena per l'hora del dispositiu: els POST poden arribar desordenats i falsejar les durades."""
    rows = [json.loads(l) for l in Path(path).read_text(encoding='utf-8').splitlines(keepends=True) if l.endswith('\n') and l.strip()]
    for r in rows: r['at'] = r.get('client', r['at'])
    return sorted(rows, key=lambda r: r['at'])

def outside(rows):
    """Trams [inici, fi] sense focus: Safari ja no és al davant. document.hidden no serveix amb PiP actiu."""
    out, start = [], None
    for r in rows:
        if 'focus' not in r: continue
        if r['focus'] is False and start is None: start = r['at']
        elif r['focus'] and start is not None: out.append([start, r['at']]); start = None
    if start is not None: out.append([start, rows[-1]['at']])
    return out

def engine(rows):
    """Motor sencer: consultes HTTP rebudes pel servidor, franja de dades antigues pintada i canvis de servei."""
    asks = [r['at'] for r in rows if r['kind'] == 'request']
    samples = [r for r in rows if r['kind'] == 'sample' and r.get('on') and 'polling' in r]
    # Només compta l'espai entre consultes si el motor havia de consultar tot aquest temps.
    gaps = []
    for a, b in zip(asks, asks[1:]):
        if b - a < 1000: continue                 # dues estacions alhora, o reintents del navegador
        inside = [s for s in samples if a <= s['at'] <= b]
        if inside and all(s['polling'] for s in inside): gaps.append((b - a) / 1000)
    # Un registre que calla no pot donar per bona una prova: espai més llarg entre mostres fins a l'última consulta.
    marks = [r['at'] for r in rows if r['kind'] == 'sample'] + ([max(asks)] if asks else []); marks.sort()
    silent = max([(b - a) / 1000 for a, b in zip(marks, marks[1:])] or [0])
    missing, false, stale, seen, prev = 0, 0, 0, [], False
    for s in samples:
        age = (s['at'] - s['received']) / 1000 if s.get('received') else 0
        if age > STALE + 1.5: stale += 1
        # Menys d'un segon: la lectura acaba d'arribar i el proper pintat encara no ha sortit (dos per segon).
        # Dues mostres seguides: l'avís del tren pot tapar la franja dos segons.
        wrong = age > STALE + 1.5 and s.get('red') is False and not s.get('alerting')
        missing += wrong and prev; prev = wrong
        false += bool(1 < age < STALE - .5 and s.get('red') is True and not s.get('alerting'))
        now = [s.get('engineKind'), s.get('train'), s.get('stop')]
        if not seen or seen[-1][1:] != now: seen.append([s['at'], *now])
    plan = next((r for r in reversed(rows) if r['kind'] == 'jornada'), None)
    started = samples[0]['at'] if samples else None
    ended = next((r['at'] for r in rows if r['kind'] == 'sample' and started and r['at'] > samples[-1]['at'] and not r.get('on')), None)
    faults = [r.get('fault') for r in rows if r['kind'] == 'request' and r.get('fault')]
    after = [r for r in rows if r['kind'] == 'request' and ended and r['at'] > ended + 1500]
    return dict(requests=len(asks), silence=round(silent, 1), requestsWithFault=len(faults), faultModes=sorted(set(faults)), maxGap=round(max(gaps), 1) if gaps else None,
                medianGap=round(sorted(gaps)[len(gaps) // 2], 1) if gaps else None, reads=max([s.get('reads') or 0 for s in samples] or [0]),
                staleSamples=stale, staleWithoutBand=missing, bandWithFreshData=false, videoStalls=max([s.get('stalls') or 0 for s in samples] or [0]),
                kinds=sorted({x[1] for x in seen if x[1] is not None}), trains=list(dict.fromkeys(x[2] for x in seen if x[1] == 2)), changes=len(seen),
                alerts=sorted({a for s in samples for a in s.get('alerts') or []}), reloads=max(0, len({r.get('session') for r in samples}) - 1),
                ended=ended, endedByItself=bool(plan and ended and ended >= plan['end'] - 5000), requestsAfterEnd=len(after))

def problems(e, plan=True):
    """Condicions que ha de complir una jornada; buit si les compleix totes."""
    out = []
    if not e['medianGap'] or not 9.5 <= e['medianGap'] <= 11.5: out.append(f"consultes cada {e['medianGap']} s")
    if e['maxGap'] and e['maxGap'] > 24: out.append(f"forat de {e['maxGap']} s entre consultes")
    if e['silence'] > 15: out.append(f"registre sense mostres durant {e['silence']} s")
    if e['staleWithoutBand']: out.append(f"{e['staleWithoutBand']} mostres antigues sense franja vermella")
    if e['bandWithFreshData']: out.append(f"{e['bandWithFreshData']} mostres recents amb franja vermella")
    if e['reloads']: out.append(f"{e['reloads']} recàrregues de Safari")
    if plan:
        if len(e['faultModes']) < 2 or not e['staleSamples']: out.append('les avaries no han arribat a envellir les dades')
        if not e['alerts']: out.append('cap avís')
        if not e['endedByItself'] or e['requestsAfterEnd']: out.append('el servei no ha acabat net')
    return out

def moves(before, after):
    """Compara dues captures separades uns segons: la finestra ha de canviar (hi ha un comptador de segons).
    Torna la fracció de píxels canviats i el requadre, o None si no hi ha Pillow."""
    try: from PIL import Image, ImageChops
    except ImportError: return None
    a, b = (Image.open(p).convert('L') for p in (before, after))
    if a.size != b.size: return None
    w, h = a.size; top = int(h * .05)                      # fora la barra d'estat: el rellotge de l'iPad també canvia
    d = ImageChops.difference(a, b).crop((0, top, w, h)).point(lambda x: 255 if x > 40 else 0); box = d.getbbox()
    return dict(changed=sum(d.histogram()[128:]), box=[box[0], box[1] + top, box[2], box[3] + top] if box else None)

def still(visual, rows):
    """Parelles de captures quietes quan l'Ull havia de comptar segons. En un trasllat sense tren, o abans de la
    primera lectura d'un tren nou, no hi ha cap comptador i la imatge és quieta de debò, com a Android."""
    samples = [r for r in rows if r['kind'] == 'sample' and 'polling' in r]
    near = lambda v: min(samples, key=lambda r: abs(r['at'] - v['at'])) if samples else {}
    return [v for v in visual if v.get('changed') == 0 and (not samples or near(v)['polling'] and near(v)['received'])]

def stage(r):
    return r.get('stage', '').replace('ull-', '').replace('control-', '')

def attempts(rows):
    """Un intent per cada pas a mode picture-in-picture o entrada confirmada, separat per vídeo."""
    out = []
    for source in ('ull-', 'control-', ''):
        cur = None
        for r in rows:
            if r['kind'] != 'video': continue
            s = r.get('stage', '')
            if source and not s.startswith(source) or not source and s.startswith(('ull-', 'control-')): continue
            name, mode = stage(r), r.get('mode')
            asks = name == 'webkitpresentationmodechanged' and mode == 'picture-in-picture'
            if (asks or name == 'enterpictureinpicture') and not cur:
                cur = dict(video=source.strip('-') or 'lab', start=r['at'], entered=None, end=None, enabled=r.get('enabled'), last=r)
                out.append(cur)
            if not cur: continue
            if name == 'enterpictureinpicture': cur['entered'] = r['at']
            if name == 'leavepictureinpicture' or name == 'webkitpresentationmodechanged' and mode == 'inline':
                cur['end'] = r['at']; cur['last'] = r; cur = None
    return out

def verdict(a):
    if a['entered']: return 'oberta-i-tancada' if a['end'] else 'oberta'
    return "inici-cancel·lat" if a['end'] else 'no-confirmada'

def near(system, at, before=1.5, after=.5):
    """Línies del registre d'Apple al voltant d'un instant; diuen quin procés ha actuat primer."""
    out = []
    for line in system:
        m = re.match(r'(\d{4}-\d\d-\d\d \d\d:\d\d:\d\d\.\d+)', line)
        if m and -before <= datetime.fromisoformat(m[1]).timestamp() - at / 1000 <= after: out.append(line.strip()[:300])
    return out

def analyse(rows, system=()):
    end = rows[-1]['at'] if rows else 0
    enabled = [r['enabled'] for r in rows if r.get('enabled') is not None]
    result = dict(compatible=any(enabled) if enabled else None, taps=sum(r['kind'] == 'tap' for r in rows), attempts=[],
                  errors=[r for r in rows if r['kind'] in ('error', 'refused', 'play')][:8])
    for a in attempts(rows):
        item = dict(video=a['video'], verdict=verdict(a), start=a['start'], end=a['end'],
                    seconds=round(((a['end'] or end) - (a['entered'] or a['start'])) / 1000, 2),
                    openingMs=a['entered'] - a['start'] if a['entered'] else None,
                    atClose={k: a['last'].get(k) for k in ('paused', 'ready', 'hidden', 'focus')} if a['end'] else None)
        if a['end']: item['system'] = near(system, a['end'])
        result['attempts'].append(item)
    v = [x['verdict'] for x in result['attempts']]
    result['verdict'] = 'no-compatible' if result['compatible'] is False else v[-1] if v else 'refusada' if result['taps'] else 'sense-toc'
    return result

if __name__ == '__main__':
    lines = Path(sys.argv[2]).read_text(errors='replace').splitlines() if len(sys.argv) > 2 else []
    print(json.dumps(analyse(load(sys.argv[1]), lines), indent=2, ensure_ascii=False))
