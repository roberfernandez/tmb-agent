/// Línia 4 inventada però coherent: trens que fan voltes de 77 minuts i es
/// publiquen amb el mateix HTML que el Miralín corporatiu. Cap dada real.
/// Serveix per al mode demostració, les proves i la comparació amb Android.
public struct SyntheticMiralin: Sendable {
    public static let hopMs = 100_000           // 21 trams = 35 min
    public static let dwellMs = 210_000         // terminal: 3,5 min

    public struct Incident: Sendable, Equatable {
        public var from, delayMs: Int
        public init(from: Int, delayMs: Int) { self.from = from; self.delayMs = delayMs }
    }
    public struct SyntheticTrain: Sendable {
        public var id: String
        /// Instant d'un pas per La Pau, sortint per via 1.
        public var phase: Int
        public var incidents: [Incident] = []
        /// Des d'un instant el tren es publica amb un altre codi (M05, P05…).
        public var renames: [(from: Int, id: String)] = []

        func delay(_ now: Int) -> Int { incidents.reduce(0) { $0 + max(0, min(now - $1.from, $1.delayMs)) } }
        func published(_ now: Int) -> String { renames.last { $0.from <= now }?.id ?? id }
        func position(_ now: Int) -> Int {
            let x = (now - delay(now) - phase) % CorporateProjection.lapMs
            return x < 0 ? x + CorporateProjection.lapMs : x
        }
    }
    public enum Fault: Sendable { case offline, denied }
    public struct Outage: Sendable {
        public var from, to: Int
        public var fault: Fault
        public init(from: Int, to: Int, fault: Fault) { self.from = from; self.to = to; self.fault = fault }
    }

    public var trains: [SyntheticTrain] = []
    public var outages: [Outage] = []
    public var mdm = "06:06"

    public init() {}

    /// Desplaçament dins la volta de la sortida d'una estació per una via.
    static func offset(stop: Int, via: Int) -> Int {
        let i = stop - CorporateServicePlan.firstStop
        return via == 1 ? i * hopMs : 21 * hopMs + dwellMs + (21 - i) * hopMs
    }

    /// Afegeix o recol·loca un tren perquè passi per `stop`/`via` a l'hora dita.
    public mutating func place(_ id: String, stop: Int, via: Int, at time: Int, incidents: [Incident] = []) {
        trains.removeAll { $0.id == id }
        trains.append(SyntheticTrain(id: id, phase: time - Self.offset(stop: stop, via: via), incidents: incidents))
    }

    public func fault(_ now: Int) -> Fault? { outages.first { $0.from <= now && now < $0.to }?.fault }

    static func location(_ position: Int) -> (stop: Int, via: Int) {
        let oneWay = 21 * hopMs
        if position <= oneWay { return (413 + position / hopMs, 1) }
        if position < oneWay + dwellMs { return (434, 2) }
        let back = position - oneWay - dwellMs
        return back < oneWay ? (434 - back / hopMs, 2) : (413, 1)
    }

    /// (tren, sortida publicada) per a una estació i via, per ordre de pas.
    private func departures(_ stop: Int, _ via: Int, _ now: Int) -> [(train: SyntheticTrain, at: Int)] {
        trains.map { t in
            let real = now - t.delay(now)
            var wait = (Self.offset(stop: stop, via: via) - t.position(now)) % CorporateProjection.lapMs
            if wait < 0 { wait += CorporateProjection.lapMs }
            return (t, real + wait + t.delay(now))
        }.sorted { ($0.1, $0.0.id) < ($1.1, $1.0.id) }
    }

    public func html(stop: Int, now: Int) -> String {
        func table(_ via: Int) -> String {
            // A les terminals només hi ha sortides en un sentit.
            let closed = (stop == 434 && via == 1) || (stop == 413 && via == 2)
            var previous: Int?
            let rows = closed ? "" : departures(stop, via, now).map { t, at in
                let gap = previous.map { max(0, at - $0) / 1000 } ?? 366
                previous = at
                let here = Self.location(t.position(now))
                let cells = [t.published(now), OfficialDepartureCountdown.clock(at),
                             JavaCompat.two(gap / 60) + ":" + JavaCompat.two(gap % 60),
                             CorporateServicePlan.stationName(here.stop), "Via \(here.via)"]
                return "<tr>" + cells.map { "<td><span class='ui-column-title'>·</span>\($0)</td>" }.joined() + "</tr>"
            }.joined()
            let body = rows.isEmpty ? "<tr class='ui-datatable-empty-message'><td colspan='5'>Cap registre</td></tr>" : rows
            return "<div id='indexForm:tableArrivals\(via)'><table><thead><tr><th>PROP.TREN</th><th>SORTIDA</th><th>INTERVAL</th>"
                + "<th>ESTACIÓ</th><th>VIA</th></tr></thead><tbody id='indexForm:tableArrivals\(via)_data'>\(body)</tbody></table></div>"
        }
        return "<html><body>" + table(1) + table(2)
            + "<div>MDM: <span>\(mdm)</span></div><footer>CONNECTADA Línia OK Trens: \(trains.count)</footer></body></html>"
    }

    public func board(stop: Int, now: Int) throws -> CorporateBoardParser.Board {
        switch fault(now) {
        case .offline: throw ServeiEngine.Failure.offline
        case .denied: throw ServeiEngine.Failure.accessDenied
        case nil: return try CorporateBoardParser.parse(html(stop: stop, now: now))
        }
    }

    /// Demostració: espera curta a Selva de Mar, conducció i final a La Pau.
    public static func demo(now: Int) -> (world: SyntheticMiralin, date: String, schedule: String) {
        let (local, _) = Barcelona.local(ms: now)
        // Un servei nocturn començat abans de mitjanit encara és del dia anterior.
        let minute = local.seconds / 60
        let start = minute + 7
        var world = SyntheticMiralin()
        let midnight = Barcelona.epochSeconds(.init(days: local.days, seconds: 0), preferredOffset: nil) * 1000
        let pickup = midnight + start * 60_000
        for i in 0..<12 where i != 4 {
            let id = "4" + JavaCompat.two(i + 1)
            world.place(id, stop: 417, via: 2, at: pickup + (i - 4) * CorporateProjection.lapMs / 12)
        }
        world.place("405", stop: 417, via: 2, at: pickup, incidents: [.init(from: now + 90_000, delayMs: 60_000)])
        let end = start + 7
        let rows = "\(max(0, start - 20)),\(start),EST,417,417,,,;\(start),\(end),CON,417,413,405,2,RET;\(end),\(end + 20),EST,413,413,,,"
        return (world, Barcelona.iso(days: local.days), rows)
    }
}
