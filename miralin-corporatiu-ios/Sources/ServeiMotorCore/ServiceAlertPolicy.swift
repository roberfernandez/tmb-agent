/// Regles pures d'avís (docs/el-meu-servei/ALERT_RULES.md).
public enum ServiceAlertPolicy {
    public static let tagPrefix = "service-"
    static let freshMs = 60_000
    static let passGraceMs = 60_000

    static func marginMs(_ minutes: Int) -> Int { max(1, min(120, minutes)) * 60_000 }

    /// A02: només la tolerància del sondeig de deu segons, mai un avís tardà.
    public static func inAlertWindow(_ event: Int, _ now: Int, _ minutes: Int) -> Bool {
        let remaining = event - now, margin = marginMs(minutes)
        return remaining <= margin && remaining >= margin - 10_000
    }

    public static func shouldRearm(_ event: Int, _ now: Int, _ minutes: Int) -> Bool {
        event - now > marginMs(minutes) + 10_000
    }

    public static func liveTrainNotice(_ plan: CorporateServicePlan, _ snapshot: CorporateDutyTracker.Snapshot?,
                                       _ live: CorporateTrainSelection.Train?, receivedAt: Int, departureAt: Int,
                                       now: Int, margin: Int, requireWindow: Bool = true) -> CorporateServicePlan.Notice? {
        guard let snapshot, let live, snapshot.waiting, !snapshot.driving, !snapshot.preview,
              snapshot.source != "transfer-aboard" else { return nil }
        let kind = snapshot.selection.kind
        guard kind == .pickup || kind == .transferPickup,
              departureAt >= plan.minuteMillis(plan.segments[0].start),
              receivedAt > 0, now - receivedAt <= freshMs, departureAt > 0 else { return nil }
        // El mateix tren passa diverses vegades: només compta el pas del relleu.
        let planned = CorporateProjection.project(departureAt, now, snapshot.selection.takeoverAt)
        guard planned.timeMs == departureAt, planned.laps == 0,
              !requireWindow || inAlertWindow(departureAt, now, margin),
              !liveNoticeExpired(departureAt, now),
              plan.segments.indices.contains(snapshot.pickupRow) else { return nil }
        let row = snapshot.pickupRow, driving = plan.segments[row]
        guard driving.driving, driving.train == snapshot.train,
              CorporateTrainSelection.canonicalId(live.id) == CorporateTrainSelection.canonicalId(snapshot.train) else { return nil }
        let origin = CorporateServicePlan.stationName(driving.from)
        let route = kind == .transferPickup
            ? CorporateServicePlan.stationName(snapshot.selection.origin) + " → " + origin
            : origin + (snapshot.selection.via > 0 ? " · Via \(snapshot.selection.via)" : "")
        let time = OfficialDepartureCountdown.clock(departureAt)
        return .init(key: liveTrainKey(row), title: "TREN " + snapshot.train, route: route, time: time,
                     details: "Previsió de Miralín corporatiu " + time, pickup: true)
    }

    public static func liveNoticeExpired(_ passage: Int, _ now: Int) -> Bool {
        passage <= 0 || now >= passage + passGraceMs
    }

    public static func liveTrainKey(_ row: Int) -> String { "live-train-\(row)" }
    public static func connectionKey(_ row: Int) -> String { "live-connection-\(row)" }
    public static func tag(_ identity: String, _ key: String) -> String { tagPrefix + identity + "-" + key }
    public static func keyFromTag(_ identity: String, _ tag: String) -> String? {
        let prefix = tagPrefix + identity + "-"
        return tag.hasPrefix(prefix) ? String(tag.dropFirst(prefix.count)) : nil
    }

    public static func isRelevant(_ key: String, _ now: Int, _ enabled: Bool, _ plan: CorporateServicePlan?,
                                  _ snapshot: CorporateDutyTracker.Snapshot?) -> Bool {
        guard enabled, let plan, let snapshot, !snapshot.driving else { return false }
        func row(_ prefix: String) -> Int? {
            key.hasPrefix(prefix) ? Int(Int32(key.dropFirst(prefix.count)) ?? -1) : nil
        }
        if let r = row("transfer-") {
            return plan.segments.indices.contains(r) && plan.segments[r].type == "TRA"
                && now < plan.minuteMillis(plan.segments[r].end)
                && snapshot.selection.kind == .transfer && snapshot.selection.row == r
        }
        if let r = row("live-train-") {
            return snapshot.waiting && snapshot.pickupRow == r && snapshot.source != "transfer-aboard"
        }
        if let r = row("live-connection-") { return snapshot.waiting && snapshot.pickupRow == r }
        return false
    }
}
