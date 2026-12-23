/// On es mostren els avisos. A iOS, UNUserNotificationCenter; a les proves, memòria.
public protocol NoticeSink: AnyObject {
    var active: [ActiveNotice] { get }
    /// `silent`: actualitza el text d'un avís visible sense tornar a sonar.
    func post(_ notice: ActiveNotice, silent: Bool) -> Bool
    func cancel(tag: String)
}

public struct ActiveNotice: Equatable, Codable, Sendable {
    public let tag, title, route, body: String
    public let passageAt: Int
    public let pickup: Bool
}

public struct AlertSettings: Equatable, Codable, Sendable {
    public var enabled = false
    public var margin = 5 { didSet { margin = max(1, min(120, margin)) } }
    public var planIdentity = ""
    public var sent: Set<String> = []
    public init() {}
}

/// Port de la part d'avisos de `CorporateEyeService`: un sol avís per relleu,
/// rearmat si el tren s'endarrereix, actualització silenciosa i neteja.
public final class ServiceAlerts {
    public private(set) var settings: AlertSettings
    private let sink: NoticeSink
    private let save: (AlertSettings) -> Void
    private var wasEnabled = false, configured = ""   // per instància, com el servei Android

    public init(settings: AlertSettings, sink: NoticeSink, save: @escaping (AlertSettings) -> Void = { _ in }) {
        self.settings = settings
        self.sink = sink
        self.save = save
    }

    public func setOptions(enabled: Bool?, margin: Int?) {
        if let enabled { settings.enabled = enabled }
        if let margin { settings.margin = margin }
        save(settings)
    }

    func configure(plan: CorporateServicePlan?) {
        let key = plan?.identity ?? ""
        if key != configured {
            configured = key
            if key != settings.planIdentity {
                settings.planIdentity = key
                settings.sent = []
            }
        }
        if wasEnabled && !settings.enabled { settings.sent = [] }
        wasEnabled = settings.enabled
        save(settings)
    }

    func cancelAll() { sink.active.forEach { sink.cancel(tag: $0.tag) } }

    func cleanup(_ now: Int, plan: CorporateServicePlan?, snapshot: CorporateDutyTracker.Snapshot?) {
        if snapshot?.driving == true { return cancelAll() }
        for a in sink.active {
            let key = plan.flatMap { ServiceAlertPolicy.keyFromTag($0.identity, a.tag) }
            if key == nil || (key!.hasPrefix("live-") && ServiceAlertPolicy.liveNoticeExpired(a.passageAt, now))
                || !ServiceAlertPolicy.isRelevant(key!, now, settings.enabled, plan, snapshot) { sink.cancel(tag: a.tag) }
        }
    }

    private func active(_ n: CorporateServicePlan.Notice, _ plan: CorporateServicePlan, _ passageAt: Int) -> ActiveNotice {
        ActiveNotice(tag: ServiceAlertPolicy.tag(plan.identity, n.key), title: n.title + " · " + n.time, route: n.route,
                     body: n.body, passageAt: passageAt, pickup: n.pickup)
    }

    func refresh(_ n: CorporateServicePlan.Notice, eventAt: Int, now: Int, plan: CorporateServicePlan,
                 snapshot: CorporateDutyTracker.Snapshot) {
        if settings.sent.contains(n.key) && ServiceAlertPolicy.shouldRearm(eventAt, now, settings.margin) {
            settings.sent.remove(n.key)
            save(settings)
        }
        let new = active(n, plan, eventAt)
        guard let shown = sink.active.first(where: { $0.tag == new.tag }),
              shown.passageAt != eventAt || shown.body != n.body,
              ServiceAlertPolicy.isRelevant(n.key, now, settings.enabled, plan, snapshot) else { return }
        _ = sink.post(new, silent: true)
    }

    func sendOnce(_ n: CorporateServicePlan.Notice, passageAt: Int, plan: CorporateServicePlan) {
        guard !settings.sent.contains(n.key) else { return }
        let new = active(n, plan, passageAt)
        if n.key.hasPrefix("live-") { sink.cancel(tag: new.tag) }
        if sink.post(new, silent: false) {
            settings.sent.insert(n.key)
            save(settings)
        }
    }
}
