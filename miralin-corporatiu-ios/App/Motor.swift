import ActivityKit
import Foundation
import Observation
import ServeiMotorCore
import UIKit

/// L'equivalent de `CorporateEyeService`: posa rellotge, xarxa i pantalla al
/// motor portable. Les regles són totes a `ServeiMotorCore`.
@MainActor @Observable final class Motor {
    static let shared = Motor()

    enum Seguiment: Codable, Equatable {
        case servei(DeepLink.Service)
        case manual(train: String, stop: Int, via: Int, viewer: DeepLink.Service?)
        case demo(start: Int)
    }

    // Estat per a la pantalla. Només es publica amb l'app visible.
    private(set) var eye: ServeiEngine.Eye?
    private(set) var status: ServeiEngine.Status?
    private(set) var rows: [CorporateServicePlan.Segment] = []
    private(set) var currentRow = -1
    private(set) var blocked = false
    private(set) var preview = false
    private(set) var demo = false
    private(set) var message = ""
    private(set) var alertSettings: AlertSettings
    private(set) var hasCredentials = Clauer.load() != nil
    private(set) var log = RunLog()
    var showLogin = false
    var backgroundEnabled = UserDefaults.standard.object(forKey: "segonPla") as? Bool ?? true {
        didSet { UserDefaults.standard.set(backgroundEnabled, forKey: "segonPla"); applyKeepAlive() }
    }
    var isTracking: Bool { eye != nil }

    @ObservationIgnored private var engine: ServeiEngine?
    @ObservationIgnored private var world: SyntheticMiralin?
    @ObservationIgnored private var loop: Task<Void, Never>?
    @ObservationIgnored private var activity: Activity<ActivitatServei>?
    @ObservationIgnored private var activityStartedAt = Date.distantPast
    @ObservationIgnored private var throttle = LiveActivityThrottle()
    @ObservationIgnored private var visible = false
    @ObservationIgnored private var credentials = Clauer.load()
    @ObservationIgnored private let client = CorporateMiralinClient()
    @ObservationIgnored private let alerts = Avisos()
    @ObservationIgnored private let keepAlive = MantenidorActiu()

    private init() {
        alertSettings = Self.stored("avisos") ?? AlertSettings()
        log = Self.stored("registre") ?? RunLog()
        AccionsActivitat.atura = { [weak self] in self?.stop() }
        AccionsActivitat.renova = { [weak self] in await self?.renewActivity() }
        keepAlive.onChange = { [weak self] in self?.log.note(Self.now, $0) }
    }

    static var now: Int { Int(Date.now.timeIntervalSince1970 * 1000) }
    private static func stored<T: Decodable>(_ key: String) -> T? {
        UserDefaults.standard.data(forKey: key).flatMap { try? JSONDecoder().decode(T.self, from: $0) }
    }
    private static func store(_ value: (some Encodable)?, _ key: String) {
        UserDefaults.standard.set(value.flatMap { try? JSONEncoder().encode($0) }, forKey: key)
    }

    // MARK: Ordres

    func open(_ url: URL) {
        do {
            switch try DeepLink.parse(url) {
            case .service(let s, let o): setAlerts(o.enabled, o.margin); start(.servei(s))
            case .manual(let t, let s, let v, let viewer, let o):
                setAlerts(o.enabled, o.margin)
                start(.manual(train: t, stop: s, via: v, viewer: viewer))
            case .row(let plan, let i): selectRow(i, plan: plan)
            case .alerts(let o): setAlerts(o.enabled, o.margin)
            case .stop: stop()
            case .login: showLogin = true
            }
        } catch { message = "\(error)" }
    }

    func start(_ what: Seguiment, resuming: Bool = false) {
        let now = Self.now
        do {
            message = ""
            // Sempre un motor nou, llevat del mateix servei: conserva el tram confirmat.
            let wasDemo = world != nil
            world = nil
            if case .demo = what {} else if wasDemo { engine = nil }
            let e: ServeiEngine
            if let engine, !engine.isStopped { e = engine } else {
                e = ServeiEngine(alerts: ServiceAlerts(settings: alertSettings, sink: alerts) { [weak self] s in
                    MainActor.assumeIsolated {
                        self?.alertSettings = s
                        Self.store(s, "avisos")
                    }
                })
            }
            switch what {
            case .servei(let s):
                let plan = try CorporateServicePlan(date: s.date, schedule: s.schedule)
                let needsPreview = ServeiEngine.needsPreview(plan, now: now)
                if resuming && needsPreview { return forget() }
                e.startService(plan, preview: needsPreview, now: now)
            case .manual(let t, let stop, let via, let viewer):
                e.startManual(train: t, stop: stop, via: via,
                              viewer: viewer.flatMap { try? CorporateServicePlan(date: $0.date, schedule: $0.schedule) }, now: now)
            case .demo(let start):
                let d = SyntheticMiralin.demo(now: start)
                let plan = try CorporateServicePlan(date: d.date, schedule: d.schedule)
                if resuming && ServeiEngine.needsPreview(plan, now: now) { return forget() }
                world = d.world
                e.startService(plan, preview: false, now: now)
            }
            engine = e
            demo = world != nil
            Self.store(what, "seguiment")
            if !demo && credentials == nil { showLogin = true }
            // En reprendre després d'un tancament, el forat queda mesurat com una pausa.
            if loop == nil && !resuming { log.start(now) } else { log.note(now, resuming ? "represa" : "canvi de seguiment") }
            applyKeepAlive()
            run()
            Task { await renewActivity() }
            Task { if alertSettings.enabled { _ = await alerts.requestPermission() } }
        } catch { message = "\(error)" }
    }

    func stop() {
        engine?.stopTracking()
        finish()
    }
    func selectRow(_ i: Int, plan: String? = nil) {
        guard let engine else { return }
        if engine.selectRow(i, planKey: plan, now: Self.now) { step() } else { message = "No es pot triar aquesta fila ara." }
    }
    func setAlerts(_ enabled: Bool?, _ margin: Int?) {
        guard enabled != nil || margin != nil else { return }
        if let engine {
            engine.alerts.setOptions(enabled: enabled, margin: margin)
            engine.updateAlerts(Self.now)
        } else {
            if let enabled { alertSettings.enabled = enabled }
            if let margin { alertSettings.margin = margin }
            Self.store(alertSettings, "avisos")
        }
        if enabled == true { Task { if await !alerts.requestPermission() { message = "Activa les notificacions a Configuració." } } }
    }
    func login(user: String, password: String) {
        let c = Clauer.Credencial(user: user.trimmingCharacters(in: .whitespaces), password: password)
        guard Clauer.save(c) else { return message = "No s'ha pogut desar al clauer." }
        credentials = c
        hasCredentials = true
        showLogin = false
        engine?.retryAccess(Self.now)
    }
    func logout() {
        Clauer.delete()
        credentials = nil
        hasCredentials = false
    }
    func sceneChanged(visible: Bool) {
        self.visible = visible
        log.note(Self.now, visible ? "primer pla" : "segon pla")
        guard visible else { return }
        if engine == nil {
            for a in Activity<ActivitatServei>.activities { Task { await a.end(nil, dismissalPolicy: .immediate) } }
            alerts.armWatchdog(nil)
            if let saved: Seguiment = Self.stored("seguiment") { start(saved, resuming: true) }
        } else {
            applyKeepAlive()      // la sessió de localització només es pot obrir aquí
            step()
            if activity?.activityState != .active || Date.now.timeIntervalSince(activityStartedAt) > 6 * 3600 { Task { await renewActivity() } }
        }
    }

    // MARK: Cicle

    private func run() {
        loop?.cancel()
        step()
        loop = Task { [weak self] in
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(1))
                guard !Task.isCancelled else { return }
                self?.step()
            }
        }
    }
    private func step() {
        guard let engine else { return }
        let now = Self.now
        // Amb codi de desbloqueig, les dades protegides es tanquen en bloquejar l'iPhone.
        log.tick(now, locked: !UIApplication.shared.isProtectedDataAvailable)
        if log.ticks % 30 == 0 { Self.store(log, "registre") }
        poll(engine)
        engine.tick(now)
        poll(engine)
        if engine.isStopped { return finish() }
        alerts.armWatchdog(engine.watchdogAt(now).map { Date(timeIntervalSince1970: Double($0) / 1000) })
        publish(engine, now)
    }
    private func poll(_ engine: ServeiEngine) {
        guard let r = engine.dequeuePoll(Self.now) else { return }
        let known = Set(alerts.active.map(\.tag))
        Task {
            let reply: ServeiEngine.Reply
            do {
                let board = try await board(r.stop)
                let other = r.kind == .connection ? try await self.board(r.destination) : nil
                reply = .success(ServeiEngine.interpret(r, board: board, other: other, now: Self.now))
                message = ""
            } catch {
                let e = error as? CorporateMiralinClient.ClientError
                reply = .failure(error as? ServeiEngine.Failure ?? (e?.blocks == true ? .accessDenied : .offline))
                if let e { message = e.description }
            }
            await alerts.forgetDismissed(known)
            guard engine === self.engine else { return }
            var ok = false
            if case .success = reply { ok = true }
            log.reading(Self.now, ok: ok)
            engine.complete(r, reply, Self.now)
            if engine.isStopped { finish() } else { publish(engine, Self.now) }
        }
    }
    private func board(_ stop: Int) async throws -> CorporateBoardParser.Board {
        if let world { return try world.board(stop: stop, now: Self.now) }
        guard let c = credentials else {
            throw CorporateMiralinClient.ClientError.invalidInput("Introdueix les credencials corporatives.")
        }
        return try await client.fetch(username: c.user, password: c.password, stop: stop)
    }

    private func publish(_ engine: ServeiEngine, _ now: Int) {
        let e = engine.eye(now), s = engine.status(now)
        updateActivity(e, s, now, engine.receivedAt)
        // Redibuixar en segon pla gasta CPU i pot fer que iOS suspengui l'app.
        guard visible || eye == nil else { return }
        eye = e
        status = s
        rows = (engine.plan ?? engine.viewer)?.segments ?? []
        currentRow = engine.viewerRow(now)
        blocked = engine.isBlocked
        preview = engine.previewOnly
    }
    private func finish() {
        loop?.cancel()
        loop = nil
        engine = nil
        world = nil
        demo = false
        eye = nil
        status = nil
        rows = []
        forget()
        keepAlive.stop()
        UIApplication.shared.isIdleTimerDisabled = false
        alerts.armWatchdog(nil)
        log.note(Self.now, "final")
        Self.store(log, "registre")
        if let a = activity { Task { await a.end(nil, dismissalPolicy: .immediate) } }
        activity = nil
    }
    private func forget() { UserDefaults.standard.removeObject(forKey: "seguiment") }
    private func applyKeepAlive() {
        guard engine != nil else { return }
        if backgroundEnabled { keepAlive.start() } else { keepAlive.stop() }
        UIApplication.shared.isIdleTimerDisabled = !backgroundEnabled || keepAlive.denied
    }

    // MARK: Pantalla de bloqueig

    private func content(_ e: ServeiEngine.Eye, _ s: ServeiEngine.Status, _ receivedAt: Int) -> ActivityContent<ActivitatServei.ContentState> {
        let state = ActivitatServei.ContentState(
            train: e.train, station: e.station, track: e.track, label: e.label, clock: e.clock, headway: e.headway, summary: s.title,
            target: e.target > 0 ? Date(timeIntervalSince1970: Double(e.target) / 1000) : nil,
            exact: engine?.watchesTrain == false, exceedsMdm: e.exceedsMdm, laps: e.laps)
        let base = receivedAt > 0 ? receivedAt : Self.now
        return .init(state: state, staleDate: Date(timeIntervalSince1970: Double(base) / 1000 + 60))
    }
    private func updateActivity(_ e: ServeiEngine.Eye, _ s: ServeiEngine.Status, _ now: Int, _ receivedAt: Int) {
        guard let activity else { return }
        let c = content(e, s, receivedAt)
        guard throttle.shouldSend("\(c.state)", now) else { return }
        Task { await activity.update(c) }
    }
    func renewActivity() async {
        guard let engine, ActivityAuthorizationInfo().areActivitiesEnabled else { return }
        for a in Activity<ActivitatServei>.activities { await a.end(nil, dismissalPolicy: .immediate) }
        let now = Self.now
        do {
            activity = try Activity.request(attributes: ActivitatServei(demo: demo),
                                            content: content(engine.eye(now), engine.status(now), engine.receivedAt), pushType: nil)
            activityStartedAt = .now
            throttle.reset()
        } catch { log.note(now, "activitat en directe: \(error.localizedDescription)") }
    }
}
