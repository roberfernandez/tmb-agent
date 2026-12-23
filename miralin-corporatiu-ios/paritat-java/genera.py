#!/usr/bin/env python3
"""Guió sintètic i reproduïble per comparar Android i iOS. Sense dades reals."""
import base64, datetime as dt, random, sys
from zoneinfo import ZoneInfo
Z = ZoneInfo("Europe/Madrid")
R = random.Random(int(sys.argv[2]) if len(sys.argv) > 2 else 20261223)
N = int(sys.argv[3]) if len(sys.argv) > 3 else 400
NAMES = ["La Pau","Besòs","Besòs Mar","El Maresme · Fòrum","Selva de Mar","Poblenou","Llacuna","Bogatell",
 "Ciutadella · Vila Olímpica","Barceloneta","Jaume I","Urquinaona","Passeig de Gràcia","Girona","Verdaguer","Joanic",
 "Alfons X","Guinardó · Hospital de Sant Pau","Maragall","Llucmajor","Via Júlia","Trinitat Nova"]
out = []
def w(*a): out.append("\t".join(map(str, a)))
def ms(d, m=0): return int(dt.datetime(d.year, d.month, d.day, tzinfo=Z).timestamp()*1000) + m*60000
def hhmm(t): return dt.datetime.fromtimestamp(t/1000, Z).strftime("%H:%M")
DATES = [dt.date(2026,11,17), dt.date(2026,12,31), dt.date(2027,3,27), dt.date(2027,3,28), dt.date(2026,10,24), dt.date(2026,10,25), dt.date(2028,2,28)]

def train_id(n):
    return R.choice([f"4{n:02d}"]*6 + [f"M{n:02d}", f"P{n:02d}", f"M4{n:02d}", f" p{n:02d} "])
def cell(v):
    k = R.random()
    if k < .08: return f"<td><span class='ui-column-title'>Títol</span>{v}</td>"
    if k < .12: return f"<td>&nbsp;{v}\n  </td>"
    if k < .15: return f"<td><b>{v}</b><i aria-hidden='true'>x</i></td>"
    if k < .17: return f"<td>{v}<script>1<2</script></td>"
    return f"<td>{v}</td>"
def html(now, ids, broken=True):
    parts = []
    for v in (1, 2):
        if broken and R.random() < .06: continue
        rows, t = "", now - 2*60000
        for n in R.sample(ids, R.randint(0, len(ids))):
            t += R.randint(0, 9)*60000
            c = [train_id(n), hhmm(t) if R.random() > .04 else R.choice(["", "4 min", "25:00", "00:18:00"]),
                 R.choice(["05:10", "06:07", "", "12:34"]), R.choice(NAMES), R.choice(["Via 1", "Via 2", "VIA  2", ""])]
            rows += "<tr>" + "".join(map(cell, c[:R.choice([5,5,5,5,4,3])])) + "</tr>"
        if not rows: rows = "<tr class='ui-datatable-empty-message'><td colspan=5>Cap registre</td></tr>"
        hide = R.choice([""]*9 + [" style='display : none'", " hidden", " class='ui-helper-hidden'", " aria-hidden='true'"])
        head = "<thead><tr><th>Tren</th><th>Hora</th><th></th></tr></thead>"
        k = R.random()
        if k < .5: parts.append(f"<div id='indexForm:tableArrivals{v}'{hide}><table>{head}<tbody>{rows}</tbody></table></div>")
        elif k < .8: parts.append(f"<table id='indexForm:tableArrivals{v}'{hide}>{head}<tbody>{rows}</tbody></table>")
        elif k < .97: parts.append(f"<div{hide}><table>{head}<tbody id='indexForm:tableArrivals{v}_data'>{rows}</tbody></table></div>")
        else: parts.append(f"<div id='indexForm:tableArrivals{v}'>canvi</div>")
    mdm = R.choice(["", "<div>MDM: <span>06:06</span></div> Ind.Reg.: 74", "<table><tr><th>MDM:</th><th>X</th></tr><tr><td>05:05</td><td>7</td></tr></table>", "<p>MDM&nbsp;07:00</p>"])
    foot = R.choice(["", "CONNECTADA Línia OK Trens: 18", "desconnectada LÍNIA KO trens :3 Ind. Reg. : 12"])
    return "<html><body>" + "".join(parts) + mdm + f"<footer>{foot}</footer></body></html>"
def b64(s): return base64.b64encode(s.encode()).decode()

def plan():
    m, stop, rows = R.randint(300, 1300), R.randint(413, 434), []
    for _ in range(R.randint(2, 9)):
        d = R.choice([4, 10, 16, 24, 40, 60, 90]); kind = R.choice(["EST","TRA","CON","CON"])
        to = stop if kind == "EST" else R.randint(413, 434)
        via = R.choice(["1","2"])
        if kind == "CON" and to != stop and R.random() < .8: via = "1" if to > stop else "2"
        rows.append([m, m+d, kind, stop, to, f"4{R.randint(1,20):02d}" if kind == "CON" else "", via if kind == "CON" else R.choice(["", via]), R.choice(["RET","1","2"]) if kind == "CON" else ""])
        stop = to
        m += d if R.random() < .85 else d + R.choice([-15, -4, 7, 30])
        if m >= 2800: break
    if R.random() < .06: rows.append([1, 2, "CON", 999, 413, "4x1", "3", ""])
    return rows

for h in ["", "0:18", "23:59", "00:03", "24:00", "12:60", " 10:20 ", "aa:bb", "02:30", "02:00", "03:00"]:
    for d in DATES:
        for mi in (0, 1, 119, 120, 150, 179, 185, 240, 1079, 1200, 1438, 1500): w("C", h, ms(d, mi) + R.randint(0, 59999))
for _ in range(N*10):
    d = R.choice(DATES); now = ms(d, R.randint(0, 1560)) + R.randint(0, 59999)
    w("C", f"{R.randint(0,23):02d}:{R.randint(0,59):02d}", now)
    w("P", R.choice([-1, now + R.randint(-9000000, 30000000)]), now, R.choice([-1, 0, now + R.randint(-9000000, 40000000)]))
for a in ("06:07", "6:07", "", "106:59", " 06:06 ", "06:60"):
    for c in ("06:06", "", "00:00"): w("M", a, c)
w("H", b64("<h1>Inicia sessió</h1>")); w("H", b64("  "))
for bad in (("2026-02-30","60,90,CON,413,414,401,1,RET"), ("avui",""), ("2026-11-17","60,90,EST,413,413,,,"), ("2026-11-17","60,90,CON,413,414,401,1,RET;;;")): w("S", *bad)

for _ in range(N):
    d = R.choice(DATES); rows = plan(); w("S", d, ";".join(",".join(map(str, r)) for r in rows))
    trains = [r[5] for r in rows if r[2] == "CON"] or ["405"]
    first, last = rows[0][0], max(r[1] for r in rows)
    for start in (R.randint(first-60, first), R.randint(first, last)):
        w("T", 1 if R.random() < .06 else 0)
        now = ms(d, start)
        if R.random() < .6: w("R", now)
        end = ms(d, last + 120)
        while now < end:
            # Observacions guiades pel pla (perquè els relleus passin) i soroll.
            m = (now - ms(d)) / 60000
            near = [r for r in rows if r[2] != "EST" and (abs(r[0]-m) < 14 or abs(r[1]-m) < 14)]
            for _ in range(R.randint(1, 5)):
                if near and R.random() < .8:
                    r = R.choice(near); s = R.choice([r[3], r[4], r[4]-1 if r[4] > 413 else 413])
                    t = r[5] or R.choice(trains); via = R.choice([r[6] or "1", "1" if r[4] > r[3] else "2", R.choice("12")])
                    name = NAMES[s-413]
                else: t, name, via = R.choice(trains), R.choice(NAMES + ["", "Via Julia"]), R.choice("12")
                for _ in range(R.randint(1, 3)):
                    w("O", now, t, name, R.choice(["Via ", "", "VIA "]) + via, 0 if R.random() < .05 else 1, R.choice([-1, now, now + R.randint(-60, 300)*1000]))
                    w("A", now); now += R.choice([10000, 10000, 10000, 3000, 50000])
            if R.random() < .05: w("K", now, R.randint(-1, len(rows)))
            if R.random() < .05: w("B", now, R.randint(0, len(rows)-1))
            dep = now + R.choice([300000, 299000, 290000, 289999, 310001, 60000, -30000, -60000, 5000000])
            w("L", now, now - R.choice([0, 9000, 60000, 60001]), dep, R.choice([5, 5, 1, 0, 200]), R.choice(trains))
            w("N", now, R.choice([5, 1, 10])); w("A", now)
            now += R.randint(1, 9)*60000 + R.randint(0, 999)
    ids = R.sample(range(1, 21), 9); now = ms(d, R.randint(first, last))
    for k in range(3):
        w("H", b64(html(now, ids))); w("HO", b64(html(now + 9*60000, ids)))
        for n in R.sample(ids, 3):
            w("F", train_id(n).strip() if R.random() < .9 else train_id(n))
            w("X", f"4{n:02d}", R.choice([413, 434, R.randint(414, 433)]), R.choice([1, 2]), now + R.randint(0, 60)*60000, now)
open(sys.argv[1], "w").write("\n".join(out) + "\n")
