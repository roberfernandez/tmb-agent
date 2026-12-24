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

def load(path):
    return [json.loads(l) for l in Path(path).read_text().splitlines(keepends=True) if l.endswith('\n') and l.strip()]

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
