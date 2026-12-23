/// Servei del dia, immutable, rebut de «El meu servei».
/// Format: `minut,minut,TRA|EST|CON,origen,destinació,tren,via,sortida;…`
public final class CorporateServicePlan: Sendable {
    public static let firstStop = 413, lastStop = 434

    public struct PlanError: Error, Equatable, CustomStringConvertible, Sendable { public let description: String }

    public struct Segment: Equatable, Sendable {
        public let start, end: Int
        public let type, from, to, train, via, out: String
        public var driving: Bool { type == "CON" }
        var raw: String { "\(start),\(end),\(type),\(from),\(to),\(train),\(via),\(out)" }
    }

    public enum Kind: Int, Sendable, Codable {
        case idle = 0, pickup, driving, transfer, transferPickup, connection
    }

    public struct Selection: Equatable, Sendable {
        public let train: String
        public let stop, via: Int
        public let driving: Bool
        public let takeoverAt: Int
        public let kind: Kind
        public let row, origin, destination: Int
        public var watchesTrain: Bool { kind != .idle && kind != .transfer }
    }

    public struct Notice: Equatable, Sendable {
        public let key, title, route, time, body: String
        public let pickup: Bool
        init(key: String, title: String, route: String, time: String, details: String, pickup: Bool) {
            self.key = key; self.title = title; self.route = route; self.time = time
            self.body = route + "\n" + details; self.pickup = pickup
        }
    }

    public let date: String
    public let segments: [Segment]
    private let dayStartMs: Int

    public init(date: String, schedule: String) throws {
        guard schedule.utf16.count <= 16_000 else { throw PlanError(description: "Data o horari del servei no vàlids.") }
        guard let days = Barcelona.days(iso: date) else { throw PlanError(description: "Data del servei incorrecta.") }
        self.date = date
        dayStartMs = Barcelona.epochSeconds(.init(days: days, seconds: 0), preferredOffset: nil) * 1000
        var rows: [Segment] = []
        for entry in schedule.split(separator: ";", omittingEmptySubsequences: false) {
            let p = entry.split(separator: ",", omittingEmptySubsequences: false).map(String.init)
            guard p.count == 8, let start = Int32(p[0]), let end = Int32(p[1]) else { continue }
            let s = Segment(start: Int(start), end: Int(end), type: p[2], from: p[3], to: p[4], train: p[5], via: p[6], out: p[7])
            guard s.start >= 0, s.end > s.start, s.end <= 2879, ["CON", "EST", "TRA"].contains(s.type),
                  Self.validStop(s.from), Self.validStop(s.to) else { continue }
            if s.driving && !(Self.validTrain(s.train) && Self.validVia(s.via) && (Self.validVia(s.out) || s.out == "RET")) { continue }
            rows.append(s)
        }
        guard rows.contains(where: \.driving) else {
            throw PlanError(description: "L'horari no conté cap tram de conducció vàlid.")
        }
        segments = rows
    }

    public static func validStop(_ v: String) -> Bool {
        validTrain(v) && (firstStop...lastStop).contains(Int(v)!)
    }
    public static func validTrain(_ v: String) -> Bool {
        let u = Array(v.utf8)
        return u.count == 3 && u[0] == 52 && u.allSatisfy { (48...57).contains($0) }
    }
    public static func validVia(_ v: String) -> Bool { v == "1" || v == "2" }
    public static func terminal(_ stop: Int) -> Bool { stop == firstStop || stop == lastStop }

    /// Via 1: La Pau → Trinitat Nova. Via 2: sentit contrari.
    public static func directionVia(_ from: String, _ to: String) -> Int {
        guard validStop(from), validStop(to), from != to else { return 0 }
        return Int(to)! > Int(from)! ? 1 : 2
    }

    public static let stationNames = [
        "La Pau", "Besòs", "Besòs Mar", "El Maresme · Fòrum", "Selva de Mar", "Poblenou", "Llacuna", "Bogatell",
        "Ciutadella · Vila Olímpica", "Barceloneta", "Jaume I", "Urquinaona", "Passeig de Gràcia", "Girona",
        "Verdaguer", "Joanic", "Alfons X", "Guinardó · Hospital de Sant Pau", "Maragall", "Llucmajor",
        "Via Júlia", "Trinitat Nova"]
    public static func stationName(_ code: String) -> String {
        validStop(code) ? stationNames[Int(code)! - firstStop] : code
    }
    public static func stationName(_ code: Int) -> String { stationName(String(code)) }

    public func sameTrainTransfer(_ i: Int) -> Bool {
        guard i >= 0, i + 1 < segments.count else { return false }
        let t = segments[i], d = segments[i + 1]
        return t.type == "TRA" && d.driving && t.end == d.start && t.to == d.from
            && (Self.terminal(Int(d.from)!) || String(Self.directionVia(t.from, t.to)) == d.via)
    }

    public func oppositeTransfer(_ i: Int) -> Bool {
        guard i >= 0, i + 1 < segments.count else { return false }
        let leg = segments[i], d = segments[i + 1], via = Self.directionVia(leg.from, leg.to)
        return leg.type == "TRA" && d.driving && leg.to == d.from && leg.end == d.start && via != 0
            && !Self.terminal(Int(d.from)!) && String(via) != d.via
    }

    /// Recordatoris horaris, només per a trasllats que no depenen de cap tren.
    public func noticesAt(_ now: Int, margin: Int) -> [Notice] {
        segments.indices.compactMap { i in
            let row = segments[i]
            guard row.type == "TRA", !oppositeTransfer(i), !sameTrainTransfer(i),
                  ServiceAlertPolicy.inAlertWindow(minuteMillis(row.start), now, margin) else { return nil }
            let from = Self.stationName(row.from), via = Self.directionVia(row.from, row.to)
            let time = JavaCompat.two(row.start / 60 % 24) + ":" + JavaCompat.two(row.start % 60)
            return Notice(key: "transfer-\(i)", title: "TRASLLAT",
                          route: via == 0 ? from : from + " → " + Self.stationName(row.to), time: time,
                          details: "Surt a les " + time + (via == 0 ? "" : " · Via \(via)") + " · segons servei", pickup: false)
        }
    }

    /// Minuts transcorreguts des de les 00:00 del dia, com `plusMinutes` de Java.
    public func minuteMillis(_ minute: Int) -> Int { dayStartMs + minute * 60_000 }

    public func viewerIndex(_ now: Int) -> Int {
        var next = -1
        for (i, row) in segments.enumerated() {
            let start = minuteMillis(row.start)
            if start <= now && now < minuteMillis(row.end) { return i }
            if next == -1 && start > now { next = i }
        }
        return next
    }

    public var webKey: String { JavaCompat.hashHex(date + "|" + segments.map(\.raw).joined(separator: ";")) }
    public var identity: String { JavaCompat.hashHex(([date] + segments.map(\.raw)).joined(separator: "|")) }

    public func selectionFor(_ i: Int, driving: Bool) -> Selection? {
        guard segments.indices.contains(i), segments[i].driving else { return nil }
        let c = segments[i], stop = Int(driving ? c.to : c.from)!
        // A les terminals l'andana pot constar a qualsevol de les dues taules.
        let via = Self.terminal(stop) ? 0 : Int(driving && Self.validVia(c.out) ? c.out : c.via)!
        return Selection(train: c.train, stop: stop, via: via, driving: driving,
                         takeoverAt: minuteMillis(driving ? c.end : c.start), kind: driving ? .driving : .pickup,
                         row: i, origin: Int(c.from)!, destination: Int(c.to)!)
    }

    func transferSelection(_ i: Int) -> Selection {
        let r = segments[i]
        return Selection(train: "", stop: Int(r.from)!, via: Self.directionVia(r.from, r.to), driving: false,
                         takeoverAt: minuteMillis(r.start), kind: .transfer, row: i,
                         origin: Int(r.from)!, destination: Int(r.to)!)
    }

    func idleAtStopSelection(_ i: Int, stop: Int, countdownAt: Int) -> Selection {
        Selection(train: "", stop: stop, via: 0, driving: false, takeoverAt: countdownAt, kind: .idle,
                  row: i, origin: stop, destination: Int(segments[i].to)!)
    }

    public func at(_ now: Int) -> Selection? {
        var active = -1, next = -1, nextStart = Int.max, end = Int.min
        for (i, row) in segments.enumerated() where row.driving {
            let start = minuteMillis(row.start), finish = minuteMillis(row.end)
            end = max(end, finish)
            if start <= now && now < finish { active = i } else if start > now && start < nextStart { (next, nextStart) = (i, start) }
        }
        if now >= end { return nil }
        return active >= 0 ? selectionFor(active, driving: true) : next >= 0 ? selectionFor(next, driving: false) : nil
    }
}
