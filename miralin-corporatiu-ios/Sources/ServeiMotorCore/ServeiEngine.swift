/// Port de `CorporateEyeService`: sondeig, selecció, avisos i textos.
/// Màquina d'estats sense rellotge, xarxa ni UI: tot arriba com a paràmetre,
/// de manera que es pot executar amb temps virtual i comparar amb Android.
public final class ServeiEngine {
    public static let refreshMs = 10_000
    static let freshMs = 60_000

    public enum Mode: String, Sendable { case manual, service }
    typealias Kind = CorporateServicePlan.Kind

    public struct Request: Equatable, Sendable {
        public let train: String
        public let stop, via: Int
        public let kind: CorporateServicePlan.Kind
        public let destination, plannedRelay, generation: Int
    }
    public struct Reading: Sendable {
        public var found, departure: CorporateTrainSelection.Train?
        public var options: [ConnectionOptions.Option] = []
        public var mdm = ""
        public init() {}
    }
    public enum Failure: Error, Equatable, Sendable { case accessDenied, offline }
    public typealias Reply = Result<Reading, Failure>

    // MARK: Estat

    public private(set) var mode = Mode.manual
    public private(set) var plan: CorporateServicePlan?
    public private(set) var isStopped = false
    public private(set) var isBlocked = false
    public private(set) var previewOnly = false
    public private(set) var receivedAt = 0
    public private(set) var connection = "Connectant al Miralín corporatiu…"
    public private(set) var nextPollAt: Int?
    private(set) var generation = 0

    private var duty: CorporateDutyTracker?
    private var viewerPlan: CorporateServicePlan?
    private var manualViewerRow = -1
    private var train = "406", stop = 413, via = 1
    private var takeoverAt = -1, departureAt = -1
    private var kind = Kind.idle
    private var destination = 0, notificationRow = -1
    private var options: [ConnectionOptions.Option] = []
    private var label = "", boardMdm = ""
    private var lastTrain: CorporateTrainSelection.Train?
    private var exceedsMdm = false, busy = false
    public let alerts: ServiceAlerts

    public init(alerts: ServiceAlerts) { self.alerts = alerts }

    public var watchesTrain: Bool {
        [.driving, .pickup, .transferPickup, .connection].contains(kind)
    }

    // MARK: Ordres de l'usuari

    /// Fora de la finestra real del servei només és una previsualització.
    public static func needsPreview(_ plan: CorporateServicePlan, now: Int) -> Bool {
        CorporateDutyTracker(plan).at(now) == nil
    }

    public func startService(_ requested: CorporateServicePlan, preview: Bool, now: Int) {
        let reuse = duty != nil && plan?.identity == requested.identity && previewOnly == preview
        plan = requested
        previewOnly = preview
        kind = .idle
        if !reuse {
            duty = CorporateDutyTracker(requested, previewOnly: preview)
            duty!.resumeAt(now)
        }
        manualViewerRow = -1
        viewerPlan = requested
        mode = .service
        guard applySelection(now, refresh: false) else { return }
        begin(now)
    }

    public func startManual(train: String, stop: Int, via: Int, viewer: CorporateServicePlan? = nil, now: Int) {
        mode = .manual
        kind = .driving
        plan = nil
        duty = nil
        previewOnly = false
        manualViewerRow = -1
        takeoverAt = -1
        viewerPlan = viewer
        if CorporateServicePlan.validTrain(train) { self.train = train }
        if CorporateServicePlan.validStop(String(stop)) { self.stop = stop }
        if via == 1 || via == 2 { self.via = via }
        if CorporateServicePlan.terminal(self.stop) { self.via = 0 }
        begin(now)
    }

    private func begin(_ now: Int) {
        alerts.configure(plan: plan)
        cleanup(now)
        resetReading()
        isBlocked = false
        generation += 1
        nextPollAt = watchesTrain ? now : nil
    }

    public func stopTracking() {
        isStopped = true
        nextPollAt = nil
        alerts.cancelAll()
    }

    public func updateAlerts(_ now: Int) {
        alerts.configure(plan: plan)
        cleanup(now)
    }

    /// Després de tornar a identificar-se: surt del bloqueig d'accés.
    public func retryAccess(_ now: Int) {
        guard isBlocked else { return }
        isBlocked = false
        nextPollAt = watchesTrain ? now : nil
    }

    @discardableResult
    public func selectRow(_ row: Int, planKey: String? = nil, now: Int) -> Bool {
        if mode == .service, let duty {
            if let planKey, planKey != plan?.webKey { return false }
            guard duty.selectRow(now, row) else { return false }
            previewOnly = duty.isPreviewOnly
            applySelection(now, refresh: true)
            cleanup(now)
            return true
        }
        guard mode == .manual, let viewerPlan, viewerPlan.segments.indices.contains(row) else { return false }
        manualViewerRow = row
        return true
    }

    public func viewerRow(_ now: Int) -> Int {
        mode == .manual ? manualViewerRow : duty?.at(now)?.photoRow ?? -1
    }
    public func snapshot(_ now: Int) -> CorporateDutyTracker.Snapshot? { mode == .service ? duty?.at(now) : nil }
    public var viewer: CorporateServicePlan? { viewerPlan }

    // MARK: Cicle

    /// Una vegada per segon.
    public func tick(_ now: Int) {
        if isStopped { return }
        if mode == .service { applySelection(now, refresh: true) }
        if isStopped { return }
        tickAlerts(now)
    }

    /// Retorna la consulta pendent, si toca. Mai no n'hi ha dues alhora.
    public func dequeuePoll(_ now: Int) -> Request? {
        guard let due = nextPollAt, now >= due, !isStopped, !isBlocked, !busy else { return nil }
        nextPollAt = nil
        guard watchesTrain else { return nil }
        busy = true
        return Request(train: train, stop: stop, via: via, kind: kind, destination: destination,
                       plannedRelay: takeoverAt, generation: generation)
    }

    /// Llegeix les taules que calen per a una consulta. La xarxa la posa l'amfitrió.
    public static func read(_ r: Request, clock: () -> Int,
                            fetch: (Int) async throws -> CorporateBoardParser.Board) async throws -> Reading {
        let board = try await fetch(r.stop)
        let other = r.kind == .connection ? try await fetch(r.destination) : nil
        return interpret(r, board: board, other: other, now: clock())
    }

    public static func interpret(_ r: Request, board: CorporateBoardParser.Board,
                                 other: CorporateBoardParser.Board?, now: Int) -> Reading {
        var out = Reading()
        out.mdm = board.mdm
        if r.kind == .connection {
            guard let other else { return out }
            out.options = ConnectionOptions.calculate(origin: board, destination: other, relay: r.train,
                                                      originStop: r.stop, via: r.via, plannedRelay: r.plannedRelay, now: now)
            return out
        }
        var departure = r.via == 0 ? onlyDepartureAtTerminal(board, r.train)
            : CorporateTrainSelection.find(board, r.train, via: r.via)
        if departure == nil && r.via == 0 && r.kind == .driving {
            departure = CorporateTrainSelection.find(board, r.train, via: r.stop == CorporateServicePlan.firstStop ? 2 : 1)
        }
        out.departure = departure
        out.found = departure
        if departure == nil && (r.via == 0 || r.kind == .transferPickup || r.kind == .driving) {
            out.found = CorporateTrainSelection.find(board, r.train)
        }
        return out
    }

    /// Si el tren consta a les dues taules el sentit és ambigu: no s'inventa.
    private static func onlyDepartureAtTerminal(_ board: CorporateBoardParser.Board, _ id: String) -> CorporateTrainSelection.Train? {
        let first = CorporateTrainSelection.find(board, id, via: 1), second = CorporateTrainSelection.find(board, id, via: 2)
        return first == nil ? second : second == nil ? first : nil
    }

    public func complete(_ request: Request, _ reply: Reply, _ now: Int) {
        busy = false
        if isStopped { return }
        // Resposta d'una selecció anterior: es descarta i es torna a consultar.
        if request.generation != generation {
            nextPollAt = now
            return
        }
        switch reply {
        case .success(let r):
            receivedAt = now
            options = r.options
            lastTrain = r.found
            exceedsMdm = r.found.map { CorporateBoardParser.exceedsMdm($0.previousTrainGap, r.mdm) } ?? false
            boardMdm = r.mdm
            departureAt = r.departure.map { OfficialDepartureCountdown.departureEpochMs($0.departure, now) } ?? -1
            connection = r.found == nil ? "Tren no localitzat a la taula consultada"
                : r.departure == nil ? "No consta SORTIDA per aquesta via" : "Lectura oficial rebuda"
            if request.kind != .connection && mode == .service, let duty {
                let driving = request.kind == .driving
                var sure = driving && request.via != 0 ? r.found != nil : r.departure != nil
                if request.kind == .transferPickup { sure = r.found != nil }
                if driving && CorporateProjection.project(departureAt, now, takeoverAt).laps > 0 { sure = false }
                if duty.observe(now, request.train, r.found?.station ?? "", r.found?.track ?? "", sure, departureAt) {
                    applySelection(now, refresh: true)
                }
            }
        case .failure(let failure):
            connection = failure == .accessDenied ? "Accés no disponible · obre l'aplicació" : "Sense connexió · dades anteriors"
            // Mai no es repeteix sola una credencial rebutjada: podria bloquejar el compte.
            if failure == .accessDenied { isBlocked = true }
        }
        if isStopped { return }
        nextPollAt = !isBlocked && watchesTrain ? now + Self.refreshMs : nil
    }

    private func resetReading() {
        lastTrain = nil
        receivedAt = 0
        departureAt = -1
    }

    @discardableResult
    private func applySelection(_ now: Int, refresh: Bool) -> Bool {
        guard let plan, mode == .service else { return true }
        guard let snapshot = duty?.at(now) else {
            stopTracking()   // servei acabat: no es vigila l'últim tren per sempre
            return false
        }
        let s = snapshot.selection
        // Un relleu amb retard encara pot tenir enllaç després de l'hora impresa.
        if kind == .connection && s.kind == .pickup && s.train == train && s.stop == destination
            && s.takeoverAt == takeoverAt && lastConnection(now) != nil { return true }
        let type = plan.segments[snapshot.photoRow].type
        label = snapshot.driving ? "" : type == "CON" ? "EST" : type
        if s.kind == .transferPickup { label = "EST" }
        notificationRow = s.row
        let changed = s.train != train || s.stop != stop || s.via != via || s.takeoverAt != takeoverAt
            || s.kind != kind || s.destination != destination
        takeoverAt = s.takeoverAt
        if !changed { return true }
        train = s.train
        stop = s.stop
        via = s.via
        destination = s.destination
        options = []
        kind = s.kind
        generation += 1
        resetReading()
        connection = watchesTrain ? "Canvi d'activitat · consultant TMB…" : "Esperant el proper moviment del servei…"
        if refresh && s.watchesTrain && !busy && !isBlocked { nextPollAt = now }
        return true
    }

    // MARK: Avisos

    private func cleanup(_ now: Int) {
        alerts.cleanup(now, plan: plan, snapshot: mode == .service ? duty?.at(now) : nil)
    }

    private func tickAlerts(_ now: Int) {
        guard !previewOnly, alerts.settings.enabled, let plan, mode == .service,
              let snapshot = duty?.at(now), !snapshot.driving else { return cleanup(now) }
        let margin = alerts.settings.margin
        var notices = plan.noticesAt(now, margin: margin)
        var forecast = ServiceAlertPolicy.liveTrainNotice(plan, snapshot, lastTrain, receivedAt: receivedAt,
            departureAt: departureAt, now: now, margin: margin, requireWindow: false)
        var eventAt = departureAt
        if snapshot.waiting && kind == .connection && snapshot.selection.kind == .connection
            && receivedAt > 0 && now - receivedAt <= Self.freshMs {
            let future = options.filter { $0.departure > now }
            if let first = future.first {
                let route = CorporateServicePlan.stationName(stop) + " · Via \(via) → " + CorporateServicePlan.stationName(destination)
                forecast = .init(key: ServiceAlertPolicy.connectionKey(snapshot.pickupRow), title: "TREN · enllaç amb el " + train,
                                 route: route, time: OfficialDepartureCountdown.clock(first.departure),
                                 details: "Previsions de Miralín corporatiu" + future.map(Self.connectionLine).joined(), pickup: true)
                eventAt = first.departure
            }
        }
        if let forecast {
            alerts.refresh(forecast, eventAt: eventAt, now: now, plan: plan, snapshot: snapshot)
            if ServiceAlertPolicy.inAlertWindow(eventAt, now, margin) { notices.append(forecast) }
        }
        cleanup(now)
        for n in notices where ServiceAlertPolicy.isRelevant(n.key, now, true, plan, snapshot) {
            alerts.sendOnce(n, passageAt: n.key.hasPrefix("live-") ? eventAt : -1, plan: plan)
        }
    }

    // MARK: Textos

    private static func connectionLine(_ o: ConnectionOptions.Option) -> String {
        "\n\(o.train) · \(OfficialDepartureCountdown.clock(o.departure)) → \(OfficialDepartureCountdown.clock(o.passage)) · marge \(o.margin / 60_000) min"
    }

    private func lastConnection(_ now: Int) -> ConnectionOptions.Option? {
        guard let last = options.last, now - receivedAt <= Self.freshMs, last.departure > now else { return nil }
        return last
    }

    static func headway(_ original: String) -> String {
        let value = JavaCompat.trim(original)
        if value.isEmpty { return "--" }
        guard let g = JavaCompat.groups("\\A([0-9]{1,3}):([0-9]{2})\\z", value), let m = Int(g[1]) else { return value }
        return "\(m)'\(g[2])''"
    }

    /// Text de la notificació permanent d'Android.
    public struct Status: Equatable, Sendable { public var title, summary, details: String }

    public func status(_ now: Int) -> Status {
        let manual = mode == .manual
        let fresh = receivedAt > 0 && now - receivedAt <= Self.freshMs
        let station = CorporateServicePlan.stationName(stop)
        let position = fresh ? lastTrain.map { $0.station + " · " + $0.track } ?? "" : ""
        var title = train + (position.isEmpty ? "" : " · " + position)
        var text = manual ? station : "Fi a " + station
        var time = fresh ? (manual ? departureAt : CorporateProjection.project(departureAt, now, takeoverAt).timeMs) : -1
        var scheduled = false
        var gap = fresh ? lastTrain?.previousTrainGap ?? "" : ""
        if !manual && kind != .driving {
            title = label + " · " + station + (via > 0 ? " · V\(via)" : "")
            if kind == .connection {
                let o = lastConnection(now)
                text = o.map { "Últim enllaç: " + $0.train } ?? "Sense enllaç confirmat"
                time = o?.departure ?? -1
                gap = o?.previousTrainGap ?? ""
                if o != nil { title = label + " · " + station + " → " + CorporateServicePlan.stationName(destination) }
            } else if label == "TRA" && watchesTrain {
                title = "TRA · " + train + " → " + station
                text = "Relleu"
            } else if watchesTrain {
                text = train
            } else {
                scheduled = true
                time = takeoverAt
                text = kind == .transfer ? "Trasllat" : "Fi"
                if label == "TRA", let plan, notificationRow >= 0 {
                    let leg = plan.segments[notificationRow]
                    title = "TRA · " + station + " → " + CorporateServicePlan.stationName(leg.to)
                    time = plan.minuteMillis(leg.end)
                    text = "Fi previst"
                }
            }
        }
        if !manual && kind == .driving && time < 0 {
            scheduled = true
            time = takeoverAt
        }
        var summary = text
        if time >= 0 {
            summary += (scheduled ? " " : " ≈") + OfficialDepartureCountdown.clock(time)
                + (scheduled ? " · segons servei" : " · en \(max(0, (time - now + 59_999) / 60_000)) min")
        } else if watchesTrain && kind != .connection { summary += " · pendent de previsió" }
        var details = summary
        if !manual && kind == .connection && lastConnection(now) != nil {
            details += "\nRelleu " + train + " · V\(3 - via)"
            for o in options where o.departure > now { details += Self.connectionLine(o) }
        }
        if !position.isEmpty && !title.contains(position) { details += "\nAra a " + position }
        if !gap.isEmpty {
            details += "\n" + ((manual || kind == .driving) && exceedsMdm ? "2 galons" : "1 galó") + " · Interval " + Self.headway(gap)
        }
        if fresh && !boardMdm.isEmpty { details += " · MDM " + Self.headway(boardMdm) }
        return Status(title: title, summary: summary, details: details)
    }

    /// Els mateixos camps que l'ull flotant d'Android.
    public struct Eye: Equatable, Sendable {
        public var train = "", station = "", track = "", countdown = "", label = "", clock = "", headway = "", waitingStop = ""
        public var exceedsMdm = false
        public var laps = 0
        /// Instant real del compte enrere, o -1. A iOS el sistema el pinta sol.
        public var target = -1
    }

    public func eye(_ now: Int) -> Eye {
        var e = Eye()
        if kind == .connection {
            let last = lastConnection(now)
            e.train = last?.train ?? "—"
            e.station = CorporateServicePlan.stationName(stop)
            e.track = String(via)
            e.target = last?.departure ?? -1
            e.countdown = last.map { OfficialDepartureCountdown.display($0.departure, now) } ?? "--"
            e.label = last == nil ? label : "EST"
            e.clock = last.map { "≈" + OfficialDepartureCountdown.clock($0.departure) } ?? ""
            e.headway = last.map { Self.headway($0.previousTrainGap) } ?? "--"
            return e
        }
        let scheduled = !watchesTrain, transfer = kind == .transfer
        e.train = train
        e.station = lastTrain?.station
            ?? (scheduled ? CorporateServicePlan.stationName(stop) : receivedAt == 0 ? "Connectant…" : "Sense dades")
        e.track = lastTrain.map { Self.trackNumber($0.track) } ?? (transfer && via != 0 ? String(via) : "—")
        if isBlocked && !scheduled { e.station = "Desconn." }
        if kind == .transferPickup {
            e.station = CorporateServicePlan.stationName(stop)
            e.track = String(via)
        }
        let service = mode == .service, driving = service && kind == .driving
        let stationWaiting = service && label == "EST" && kind != .driving
        if stationWaiting {
            e.waitingStop = String(stop)
            if let row = duty?.at(now)?.photoRow, let plan, plan.segments.indices.contains(row) { e.waitingStop = plan.segments[row].from }
        }
        let projection = service ? CorporateProjection.project(departureAt, now, takeoverAt) : CorporateProjection.Result(timeMs: departureAt, laps: 0)
        let fresh = receivedAt > 0 && max(0, now - receivedAt) / 1000 <= 60
        e.countdown = scheduled ? OfficialDepartureCountdown.displayExact(takeoverAt, now)
            : fresh ? OfficialDepartureCountdown.display(projection.timeMs, now) : "--"
        let known = e.countdown != "--"
        if known { e.target = scheduled ? takeoverAt : projection.timeMs }
        e.headway = lastTrain.map { Self.headway($0.previousTrainGap) } ?? "--"
        e.exceedsMdm = (driving || !service) && fresh && lastTrain != nil && exceedsMdm
        let approx = "≈" + OfficialDepartureCountdown.clock(projection.timeMs)
        if stationWaiting && fresh && projection.timeMs > now && known {
            e.clock = approx
        } else if kind == .transferPickup {
            if known { e.clock = approx }
        } else if transfer {
            e.clock = OfficialDepartureCountdown.clock(takeoverAt)
        } else if kind == .driving {
            if known { e.clock = approx } else if driving && takeoverAt > 0 { e.clock = "Hor. " + OfficialDepartureCountdown.clock(takeoverAt) }
        }
        e.laps = fresh && !scheduled ? projection.laps : 0
        e.label = service ? label : ""
        return e
    }

    private static func trackNumber(_ track: String) -> String {
        let t = track.lowercased().hasPrefix("via") ? String(track.dropFirst(3)) : track
        return JavaCompat.trim(t)
    }

    /// Només iOS: hora d'un avís local de «seguiment aturat» que l'app va
    /// ajornant mentre és viva. No és un avís de tren ni sona conduint: si el
    /// tram és de conducció, espera fins al final previst.
    public func watchdogAt(_ now: Int) -> Int? {
        if isStopped || previewOnly { return nil }
        let soon = now + 180_000
        return kind == .driving && mode == .service ? max(soon, takeoverAt + 60_000) : soon
    }
}
