import Foundation
import ServeiMotorCore

// Executa el motor Swift amb serveis, incidències i accions aleatòries i
// enregistra què ha demanat i què ha mostrat cada segon. Després
// paritat-java/motor reprodueix el mateix guió amb el servei Android original.
struct RNG: RandomNumberGenerator {
    var s: UInt64
    mutating func next() -> UInt64 {
        s &+= 0x9E3779B97F4A7C15
        var z = s
        z = (z ^ (z >> 30)) &* 0xBF58476D1CE4E5B9
        z = (z ^ (z >> 27)) &* 0x94D049BB133111EB
        return z ^ (z >> 31)
    }
}
final class Memory: NoticeSink {
    var active: [ActiveNotice] = [], log: [String] = []
    func post(_ n: ActiveNotice, silent: Bool) -> Bool {
        active.removeAll { $0.tag == n.tag }
        active.append(n)
        log.append((silent ? "~" : "!") + n.tag)
        return true
    }
    func cancel(tag: String) {
        active.removeAll { $0.tag == tag }
        log.append("x" + tag)
    }
}

let folder = CommandLine.arguments[1], count = Int(CommandLine.arguments[2])!, seed = UInt64(CommandLine.arguments[3])!
var rng = RNG(s: seed)
func pick(_ r: ClosedRange<Int>) -> Int { Int.random(in: r, using: &rng) }
func chance(_ p: Double) -> Bool { Double.random(in: 0..<1, using: &rng) < p }
func one<T>(_ a: [T]) -> T { a.randomElement(using: &rng)! }

func open(_ name: String) -> FileHandle {
    let p = folder + "/" + name
    _ = FileManager.default.createFile(atPath: p, contents: nil)
    return FileHandle(forWritingAtPath: p)!
}
let script = open("guio-\(seed).tsv"), out = open("swift-\(seed).tsv")
var scriptBuffer = "", outBuffer = ""
func flush(_ force: Bool = false) {
    if force || scriptBuffer.utf8.count > 1 << 20 { script.write(Data(scriptBuffer.utf8)); scriptBuffer = "" }
    if force || outBuffer.utf8.count > 1 << 20 { out.write(Data(outBuffer.utf8)); outBuffer = "" }
}
func rec(_ f: Any...) { scriptBuffer += f.map { "\($0)" }.joined(separator: "\t") + "\n" }
var htmlIds: [String: Int] = [:], boards: [Int: CorporateBoardParser.Board] = [:]

let dates = ["2026-11-17", "2026-12-31", "2027-03-27", "2026-10-24", "2028-02-28", "2026-07-14"]
struct Row { var start, end: Int, type: String, from, to: Int, train = "", via = "", out = "" }

/// Servei versemblant: les conduccions encaixen amb el que triga un tren.
func randomPlan() -> [Row] {
    var rows: [Row] = [], m = pick(300...1380), stop = pick(413...434)
    func ride(_ a: Int, _ b: Int) -> Int { max(2, abs(a - b) * 100 / 60) }
    for _ in 0..<pick(1...3) {
        let wait = pick(5...25)
        rows.append(Row(start: m, end: m + wait, type: "EST", from: stop, to: stop)); m += wait
        if chance(0.65) {
            var to = pick(413...434); if to == stop { to = stop == 413 ? 420 : 413 }
            let d = ride(stop, to) + pick(0...3)
            rows.append(Row(start: m, end: m + d, type: "TRA", from: stop, to: to)); m += d
            if chance(0.25) { rows.append(Row(start: m, end: m + 9, type: "EST", from: to, to: to)); m += 9 }
            stop = to
        }
        var to = one([413, 434, pick(413...434)]); if to == stop { to = stop == 434 ? 413 : 434 }
        let via = to > stop ? 1 : 2, d = ride(stop, to) + pick(0...2)
        rows.append(Row(start: m, end: m + d, type: "CON", from: stop, to: to, train: String(format: "4%02d", pick(1...20)),
                        via: "\(via)", out: one(["RET", "1", "2"])))
        m += d; stop = to
    }
    rows.append(Row(start: m, end: m + 15, type: "EST", from: stop, to: stop))
    return rows
}

func line(_ e: ServeiEngine?, _ sink: Memory, _ now: Int) -> String {
    let fired = sink.log.joined(separator: ",")
    sink.log = []
    let notices = sink.active.map { [$0.tag, $0.title, $0.route, $0.body, String($0.passageAt)].joined(separator: "¦") }.sorted().joined(separator: "‖")
    var text = "aturat"
    if let e {
        let s = e.status(now), y = e.eye(now), d = e.snapshot(now)
        let duty = d.map { "\($0.photoRow),\($0.pickupRow),\($0.waiting),\($0.preview),\($0.source)" } ?? ""
        text = [e.mode.rawValue, s.title, s.summary, s.details, y.train, y.station, y.track, y.countdown, y.label, y.clock,
                y.headway, "\(y.exceedsMdm)", "\(y.laps)", y.waitingStop, duty].joined(separator: "¦")
    }
    return (text + "\t" + notices + "\t" + fired).replacingOccurrences(of: "\n", with: "\\n")
}

var stats: [String: Int] = [:]
func hit(_ k: String) { stats[k, default: 0] += 1 }

for _ in 0..<count {
    let rows = randomPlan(), date = one(dates)
    let schedule = rows.map { "\($0.start),\($0.end),\($0.type),\($0.from),\($0.to),\($0.train),\($0.via),\($0.out)" }.joined(separator: ";")
    let plan = try CorporateServicePlan(date: date, schedule: schedule)
    var world = SyntheticMiralin()
    let begin = plan.minuteMillis(rows[0].start) + pick(-10...(chance(0.25) ? 60 : 2)) * 60_000
    for i in 1...20 { world.place(String(format: "4%02d", i), stop: 413, via: 1, at: begin + i * CorporateProjection.lapMs / 20) }
    for r in rows where r.type == "CON" {
        let at = plan.minuteMillis(r.start) + pick(-60...180) * 1000
        world.place(r.train, stop: r.from, via: Int(r.via)!, at: at, incidents: chance(0.4)
            ? [.init(from: at - pick(1...20) * 60_000, delayMs: pick(1...12) * 60_000)] : [])
        if chance(0.2) { world.trains[world.trains.count - 1].renames = [(at - 600_000, one(["M", "P", "M4"]) + r.train.suffix(2))] }
    }
    let end = min(begin + 4 * 3_600_000, plan.minuteMillis(rows.last!.end) + 40 * 60_000)
    for _ in 0..<pick(0...3) {
        let f = pick(0...((end - begin) / 1000)) * 1000 + begin
        world.outages.append(.init(from: f, to: f + one([20_000, 90_000, 400_000]), fault: chance(0.12) ? .denied : .offline))
    }
    var settings = AlertSettings()
    settings.enabled = chance(0.9)
    settings.margin = one([1, 5, 5, 5, 10])
    var sink = Memory(), engine: ServeiEngine?, alerts: ServiceAlerts!
    rec("D", begin, end, settings.enabled ? 1 : 0, settings.margin)

    func startService(_ now: Int) {
        let preview = ServeiEngine.needsPreview(plan, now: now)
        rec("A", now, "service", date, schedule, preview ? 1 : 0)
        fresh()
        engine!.startService(plan, preview: preview, now: now)
    }
    func fresh() {
        if engine != nil { return }
        alerts = ServiceAlerts(settings: settings, sink: sink) { settings = $0 }
        engine = ServeiEngine(alerts: alerts)
    }
    func poll(_ now: Int) -> (ServeiEngine.Request, ServeiEngine.Reply)? {
        guard let e = engine, let r = e.dequeuePoll(now) else { return nil }
        func fetch(_ stop: Int) throws -> CorporateBoardParser.Board {
            if let f = world.fault(now) { rec("F", now, stop, f == .denied ? "denied" : "offline"); hit("fallada"); throw f == .denied ? ServeiEngine.Failure.accessDenied : .offline }
            let html = world.html(stop: stop, now: now)
            let id = htmlIds[html] ?? {
                let n = htmlIds.count
                htmlIds[html] = n
                rec("H", n, Data(html.utf8).base64EncodedString())
                return n
            }()
            rec("F", now, stop, id); hit("consulta")
            if boards[id] == nil { boards[id] = try CorporateBoardParser.parse(html) }
            return boards[id]!
        }
        do {
            let b = try fetch(r.stop), o = r.kind == .connection ? try fetch(r.destination) : nil
            if o != nil { hit("enllaç") }
            return (r, .success(ServeiEngine.interpret(r, board: b, other: o, now: now)))
        } catch { return (r, .failure(error as! ServeiEngine.Failure)) }
    }

    var now = begin, wasDriving = false
    startService(now)
    while now <= end {
        if now > begin {
            if chance(0.0004) { let r = pick(-1...rows.count); rec("A", now, "row", r, plan.webKey); engine?.selectRow(r, planKey: plan.webKey, now: now); hit("fila") }
            if chance(0.0001) { rec("A", now, "stop"); engine?.stopTracking(); engine = nil; hit("atura") }
            if chance(0.0002) || (engine == nil && chance(0.01)) { startService(now); hit("reinici") }
            if chance(0.00007) {
                let t = String(format: "4%02d", pick(1...20)), s = pick(413...434), v = pick(1...2)
                rec("A", now, "manual", t, s, CorporateServicePlan.terminal(s) ? 0 : v)
                fresh()
                engine!.startManual(train: t, stop: s, via: CorporateServicePlan.terminal(s) ? 0 : v, now: now); hit("manual")
            }
            if chance(0.0002) {
                let on = chance(0.8), m = one([1, 5, 10])
                rec("A", now, "alerts", on ? 1 : 0, m)
                settings.enabled = on; settings.margin = m
                alerts?.setOptions(enabled: on, margin: m)
                engine?.updateAlerts(now); hit("opcions")
            }
            if chance(0.001) && !sink.active.isEmpty { rec("A", now, "dismiss"); sink.active = []; hit("descartat") }
        }
        let first = poll(now)
        engine?.tick(now)
        if let (r, a) = first { engine?.complete(r, a, now) }
        while let (r, a) = poll(now) { engine?.complete(r, a, now) }
        if engine?.isStopped == true { engine = nil; hit("final") }
        for l in sink.log where l.hasPrefix("!") { hit("avis " + l.split(separator: "-").dropFirst(2).first!) }
        for l in sink.log where l.hasPrefix("~") { hit("actualitzat " + l.split(separator: "-").dropFirst(2).first!) }
        let driving = engine?.snapshot(now)?.driving == true
        if driving && !wasDriving { hit("puja (" + engine!.snapshot(now)!.source + ")") }
        if driving { hit("segons conduint") }
        wasDriving = driving
        outBuffer += "\(now)\t" + line(engine, sink, now) + "\n"
        hit("segons")
        flush()
        now += 1000
    }
    sink = Memory()
}
flush(true)
for (k, v) in stats.sorted(by: { $0.key < $1.key }) { print("  \(k): \(v)") }
