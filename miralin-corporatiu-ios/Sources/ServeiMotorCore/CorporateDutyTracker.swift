import Foundation

/// Seguiment conservador del servei. Un tram de conducció queda pendent fins
/// que dues lectures oficials noves situen el tren correcte a l'estació de
/// relleu, o fins que el treballador ho confirma. El rellotge sol no hi puja.
public final class CorporateDutyTracker {
    static let earlyWindowMs = 20 * 60_000
    static let finalDelayGraceMs = 90 * 60_000
    static let observationTimeoutMs = 45_000
    static let minObservationSpacingMs = 7_000

    public struct Snapshot: Equatable, Sendable {
        public let photoRow, pickupRow: Int
        public let waiting, driving: Bool
        public let train, from: String
        public let plannedStart: Int
        public let source: String
        public let preview: Bool
        public let selection: CorporateServicePlan.Selection
    }

    private let plan: CorporateServicePlan
    private let rows: [CorporateServicePlan.Segment]
    public private(set) var isPreviewOnly: Bool
    private var boarded, skipped, drivingArrived: [Bool]
    private var evidence: [String?]
    private var linkedTransfer = -1, riding = false, approachSeenAt = -1, pendingDriving = -1
    private var seenRow = -1, lastSeenAt = -1, consecutive = 0
    private var pendingRow = -1, selectedRow = -1, selectedAt = -1

    public init(_ plan: CorporateServicePlan, previewOnly: Bool = false) {
        self.plan = plan
        rows = plan.segments
        isPreviewOnly = previewOnly
        boarded = Array(repeating: false, count: rows.count)
        skipped = boarded
        drivingArrived = boarded
        evidence = Array(repeating: nil, count: rows.count)
    }

    private func start(_ i: Int) -> Int { plan.minuteMillis(rows[i].start) }
    private func end(_ i: Int) -> Int { plan.minuteMillis(rows[i].end) }

    /// Un punt de control manual no atura el seguiment automàtic.
    @discardableResult
    public func selectRow(_ now: Int, _ index: Int) -> Bool {
        guard rows.indices.contains(index) else { return false }
        let row = rows[index]
        if now < start(0) - Self.finalDelayGraceMs || now > end(rows.count - 1) + Self.finalDelayGraceMs
            || (row.driving && now < start(index) - 30 * 60_000) { isPreviewOnly = true }
        for i in 0..<index where rows[i].driving && !boarded[i] { skipped[i] = true }
        pendingRow = -1
        pendingDriving = -1
        if row.driving {
            boarded[index] = true
            drivingArrived[index] = false
            evidence[index] = "manual"
        }
        linkedTransfer = -1
        approachSeenAt = -1
        riding = false
        if plan.sameTrainTransfer(index) {
            linkedTransfer = index
            riding = true
        }
        selectedRow = index
        selectedAt = now
        resetObservations()
        return true
    }

    private func manualCheckpointActive(_ now: Int) -> Bool {
        guard selectedRow >= 0 else { return false }
        let chosen = rows[selectedRow]
        if chosen.driving { return !drivingArrived[selectedRow] }
        if chosen.type == "TRA" {
            let finish = end(selectedRow)
            if selectedAt >= finish || now < finish { return true }
            selectedRow = -1
            return false
        }
        for i in (selectedRow + 1)..<max(rows.count, selectedRow + 1) where rows[i].driving && confirmedBoarding(i) {
            selectedRow = -1
            return false
        }
        for i in (selectedRow + 1)..<max(rows.count, selectedRow + 1)
        where start(i) > selectedAt && now >= start(i) && (!rows[i].driving || confirmedBoarding(i)) {
            selectedRow = -1
            return false
        }
        return true
    }

    /// Reprendre per horari només és una posició inicial, no prova d'haver pujat.
    private func confirmedBoarding(_ i: Int) -> Bool { evidence[i] == "corporate" || evidence[i] == "manual" }

    /// Situa un servei acabat d'iniciar al tram horari actual, una sola vegada.
    public func resumeAt(_ now: Int) {
        if isPreviewOnly { return }
        for i in rows.indices {
            if now < start(i) { return }
            if now >= end(i) { continue }
            if rows[i].driving {
                boarded[i] = true
                evidence[i] = "schedule-resume"
                pendingDriving = i
            } else if plan.sameTrainTransfer(i) {
                linkedTransfer = i
                riding = true
            }
            return
        }
    }

    public func at(_ now: Int) -> Snapshot? {
        var activeCon = -1, activeTransfer = -1, activeStation = -1, next = -1, lastDriving = -1
        var nextStart = Int.max
        for (i, r) in rows.enumerated() {
            let s = start(i)
            if s <= now && now < end(i) {
                switch r.type {
                case "CON": activeCon = i
                case "TRA": activeTransfer = i
                default: activeStation = i
                }
            }
            if s > now && s < nextStart { (next, nextStart) = (i, s) }
            if r.driving && s <= now { lastDriving = i }
        }
        if now >= end(rows.count - 1) + Self.finalDelayGraceMs && !isPreviewOnly
            && !(selectedRow >= 0 && rows[selectedRow].driving && !drivingArrived[selectedRow]) { return nil }

        if !isPreviewOnly && (pendingDriving < 0 || drivingArrived[pendingDriving])
            && (selectedRow < 0 || !rows[selectedRow].driving) {
            var candidate = activeTransfer
            if activeStation >= 0 && candidate < 0 { candidate = activeStation + 1 }
            if candidate < 0 && activeCon >= 0 { candidate = activeCon - 1 }
            if linkedTransfer < 0 && plan.sameTrainTransfer(candidate)
                && !boarded[candidate + 1] && !skipped[candidate + 1]
                && (selectedRow < 0 || selectedRow == candidate || selectedRow == candidate - 1) {
                linkedTransfer = candidate
            }
            if linkedTransfer >= 0 && !boarded[linkedTransfer + 1] && !manualCheckpointActive(now) {
                return linkedTransferSnapshot(linkedTransfer, -1)
            }
        }

        if manualCheckpointActive(now) {
            let chosen = rows[selectedRow]
            if chosen.driving { return drivingSnapshot(now, selectedRow) }
            if chosen.type == "TRA" { return transferSnapshot(now, selectedRow, selectedRow) }
            let following = nextOperationalRow(selectedRow)
            if following >= 0 {
                return rows[following].driving ? drivingSnapshot(now, following)
                    : transferSnapshot(now, following, selectedRow)
            }
            return idleSnapshot(now, selectedRow, Int(chosen.from)!, end(selectedRow), "manual-station")
        }

        var focus = activeTransfer < 0 || (activeCon >= 0 && boarded[activeCon]) ? activeCon : -1
        if activeTransfer < 0 && pendingRow >= 0 && !boarded[pendingRow] && !skipped[pendingRow] { focus = pendingRow }
        // Un cop a bord, no s'abandona el tren a l'hora prevista de final.
        if pendingDriving >= 0 && !drivingArrived[pendingDriving] { focus = pendingDriving }
        if focus >= 0 {
            return drivingArrived[focus]
                ? idleSnapshot(now, focus, Int(rows[focus].to)!, end(focus), "driving-arrived")
                : drivingSnapshot(now, focus)
        }
        if pendingDriving >= 0 && drivingArrived[pendingDriving] && now < end(pendingDriving) {
            return idleSnapshot(now, pendingDriving, Int(rows[pendingDriving].to)!, end(pendingDriving), "driving-arrived")
        }

        if activeTransfer >= 0 {
            pendingRow = -1
            return transferSnapshot(now, activeTransfer, activeTransfer)
        }
        if activeStation >= 0 {
            let following = nextOperationalRow(activeStation)
            if following >= 0 {
                return rows[following].driving ? pickupSnapshot(now, following)
                    : transferSnapshot(now, following, activeStation)
            }
            return idleSnapshot(now, activeStation, Int(rows[activeStation].from)!, end(activeStation), "station")
        }
        if next >= 0 {
            if rows[next].driving { return pickupSnapshot(now, next) }
            if rows[next].type == "TRA" { return transferSnapshot(now, next, next) }
            return idleSnapshot(now, next, Int(rows[next].from)!, start(next), "next-activity")
        }
        if pendingRow >= 0 && !boarded[pendingRow] && !skipped[pendingRow]
            && now < end(pendingRow) + Self.finalDelayGraceMs { return pickupSnapshot(now, pendingRow) }
        if isPreviewOnly && lastDriving >= 0 { return pickupSnapshot(now, lastDriving) }
        return nil
    }

    private func nextOperationalRow(_ after: Int) -> Int {
        rows.indices.first { $0 > after && rows[$0].type != "EST" } ?? -1
    }

    private func drivingSnapshot(_ now: Int, _ i: Int) -> Snapshot {
        let row = rows[i], driving = boarded[i] && !drivingArrived[i]
        if !driving && !skipped[i] && !boarded[i] { pendingRow = i } else if pendingRow == i || driving { pendingRow = -1 }
        if driving { pendingDriving = i }
        let manual = manualCheckpointActive(now)
        return Snapshot(photoRow: manual ? selectedRow : driving ? i : waitingRow(i), pickupRow: i,
                        waiting: !driving, driving: driving, train: row.train, from: row.from, plannedStart: start(i),
                        source: isPreviewOnly ? "preview" : manual ? "manual-row" : driving ? evidence[i] ?? "" : "waiting",
                        preview: isPreviewOnly, selection: plan.selectionFor(i, driving: driving)!)
    }

    private func pickupSnapshot(_ now: Int, _ i: Int) -> Snapshot {
        if !boarded[i] && !skipped[i] { pendingRow = i } else if pendingRow == i { pendingRow = -1 }
        return Snapshot(photoRow: manualCheckpointActive(now) ? selectedRow : waitingRow(i), pickupRow: i,
                        waiting: true, driving: false, train: rows[i].train, from: rows[i].from, plannedStart: start(i),
                        source: isPreviewOnly ? "preview" : "waiting", preview: isPreviewOnly,
                        selection: plan.selectionFor(i, driving: false)!)
    }

    private func linkedTransferSnapshot(_ i: Int, _ explicitPhoto: Int) -> Snapshot {
        if linkedTransfer != i {
            linkedTransfer = i
            riding = false
            approachSeenAt = -1
        }
        let leg = rows[i], drive = rows[i + 1], origin = Int(leg.from)!
        let photo = explicitPhoto >= 0 ? explicitPhoto : !riding && i > 0 && rows[i - 1].type == "EST" ? i - 1 : i
        let target = riding ? plan.selectionFor(i + 1, driving: false)!
            : .init(train: drive.train, stop: origin,
                    via: CorporateServicePlan.terminal(origin) ? 0 : CorporateServicePlan.directionVia(leg.from, leg.to),
                    driving: false, takeoverAt: start(i), kind: .transferPickup, row: i, origin: origin, destination: Int(leg.to)!)
        return Snapshot(photoRow: photo, pickupRow: i + 1, waiting: true, driving: false, train: drive.train,
                        from: drive.from, plannedStart: target.takeoverAt,
                        source: riding ? "transfer-aboard" : "transfer-wait", preview: false, selection: target)
    }

    private func transferSnapshot(_ now: Int, _ i: Int, _ activityRow: Int) -> Snapshot {
        var selection = plan.transferSelection(i)
        let manual = manualCheckpointActive(now)
        if !isPreviewOnly && plan.sameTrainTransfer(i) && !boarded[i + 1] && !skipped[i + 1] {
            return linkedTransferSnapshot(i, manual ? selectedRow : -1)
        }
        if plan.oppositeTransfer(i) {
            selection = .init(train: rows[i + 1].train, stop: selection.origin, via: selection.via, driving: false,
                              takeoverAt: start(i + 1), kind: .connection, row: i,
                              origin: selection.origin, destination: selection.destination)
        }
        return Snapshot(photoRow: manual ? selectedRow : activityRow, pickupRow: i, waiting: true, driving: false,
                        train: "", from: rows[i].from, plannedStart: selection.takeoverAt,
                        source: manual ? "manual-row" : "transfer", preview: isPreviewOnly, selection: selection)
    }

    private func idleSnapshot(_ now: Int, _ row: Int, _ stop: Int, _ countdownAt: Int, _ source: String) -> Snapshot {
        Snapshot(photoRow: manualCheckpointActive(now) ? selectedRow : row, pickupRow: row, waiting: false,
                 driving: false, train: "", from: String(stop), plannedStart: countdownAt, source: source,
                 preview: isPreviewOnly, selection: plan.idleAtStopSelection(row, stop: stop, countdownAt: countdownAt))
    }

    private func waitingRow(_ drive: Int) -> Int {
        for i in stride(from: drive - 1, through: 0, by: -1) {
            if rows[i].type == "EST" && rows[i].from == rows[drive].from { return i }
            if rows[i].driving { break }
        }
        return max(0, drive - 1)
    }

    /// Només es crida amb una lectura corporativa correcta i nova.
    @discardableResult
    public func observe(_ now: Int, _ train: String, _ location: String, _ reportedTrack: String,
                        _ unambiguous: Bool, _ departureAt: Int = -1) -> Bool {
        let snapshot = at(now)
        guard !isPreviewOnly, let snapshot, unambiguous, snapshot.train == train else {
            resetObservations()
            return false
        }
        let index = snapshot.pickupRow, row = rows[index]
        if snapshot.selection.kind == .transferPickup {
            return observeTransfer(now, snapshot.selection, location, reportedTrack, departureAt)
        }
        let ok: Bool
        if snapshot.waiting {
            ok = now >= start(0) && (riding || now >= snapshot.plannedStart - Self.earlyWindowMs)
                && Self.sameStation(location, CorporateServicePlan.stationName(row.from))
                && (CorporateServicePlan.terminal(Int(row.from)!) || Self.sameTrack(reportedTrack, row.via))
        } else if snapshot.driving {
            ok = now >= end(index) - CorporateProjection.lapMs / 2
                && Self.sameStation(location, CorporateServicePlan.stationName(row.to))
                && (CorporateServicePlan.terminal(Int(row.to)!)
                    || Self.sameTrack(reportedTrack, CorporateServicePlan.validVia(row.out) ? row.out : row.via))
        } else { ok = false }
        guard ok else {
            resetObservations()
            return false
        }
        if seenRow == index && lastSeenAt >= 0
            && (Self.minObservationSpacingMs...Self.observationTimeoutMs).contains(now - lastSeenAt) {
            consecutive += 1
        } else { consecutive = 1 }
        seenRow = index
        lastSeenAt = now
        // El tren ja se segueix des de l'origen del trasllat: n'hi ha prou amb
        // una lectura a l'andana intermèdia exacta.
        let linkedArrival = snapshot.waiting && riding && linkedTransfer == index - 1
            && !CorporateServicePlan.terminal(Int(row.from)!)
        if consecutive < 2 && !linkedArrival { return false }
        if snapshot.waiting {
            boarded[index] = true
            linkedTransfer = -1
            approachSeenAt = -1
            riding = false
            evidence[index] = "corporate"
            if selectedRow >= 0 && selectedRow < index { selectedRow = -1 }
            pendingDriving = index
        } else {
            drivingArrived[index] = true
            if selectedRow == index { selectedRow = -1 }
            if pendingDriving == index { pendingDriving = -1 }
        }
        resetObservations()
        return true
    }

    private func observeTransfer(_ now: Int, _ target: CorporateServicePlan.Selection, _ location: String,
                                 _ reportedTrack: String, _ departureAt: Int) -> Bool {
        let direction = target.destination > target.origin ? 1 : -1
        guard let stop = (CorporateServicePlan.firstStop...CorporateServicePlan.lastStop).first(where: {
            Self.sameStation(location, CorporateServicePlan.stationName($0))
        }) else { return false }
        let onOriginPlatform = stop == target.origin && CorporateServicePlan.terminal(stop)
        if !onOriginPlatform && !Self.sameTrack(reportedTrack, direction > 0 ? "1" : "2") { return false }
        let offset = (stop - target.origin) * direction
        func board() -> Bool {
            riding = true
            selectedRow = -1
            resetObservations()
            return true
        }
        if offset == 0 && now >= start(0) && CorporateProjection.project(now, now, target.takeoverAt).laps == 0 { return board() }
        if offset <= 0 {
            let passage = CorporateProjection.project(departureAt, now, target.takeoverAt)
            approachSeenAt = offset >= -1 && passage.timeMs >= 0 && passage.laps == 0
                && abs(passage.timeMs - now) <= 4 * 60_000 ? now : -1
            return false
        }
        if approachSeenAt < 0 || now - approachSeenAt > 4 * 60_000
            || (target.destination - stop) * direction < 0 { return false }
        return board()
    }

    @discardableResult
    public func confirmBoarded(_ now: Int, _ row: Int) -> Bool {
        guard let s = at(now), s.pickupRow == row, now >= s.plannedStart - 30 * 60_000,
              rows[row].driving, s.selection.kind != .transferPickup else { return false }
        linkedTransfer = -1
        riding = false
        approachSeenAt = -1
        boarded[row] = true
        evidence[row] = "manual"
        if selectedRow >= 0 && selectedRow < row { selectedRow = -1 }
        resetObservations()
        return true
    }

    public static func sameStation(_ reported: String, _ expected: String) -> Bool {
        let a = normal(reported)
        return !a.isEmpty && a == normal(expected)
    }

    private static func normal(_ text: String) -> [UInt8] {
        text.decomposedStringWithCanonicalMapping.lowercased().utf8.filter {
            (97...122).contains($0) || (48...57).contains($0)
        }
    }

    private static func sameTrack(_ reported: String, _ expected: String) -> Bool {
        let text = JavaCompat.trim(reported.lowercased())
        return text == expected || JavaCompat.matches(text, "via\\s*" + expected)
    }

    private func resetObservations() {
        seenRow = -1
        consecutive = 0
        lastSeenAt = -1
    }
}
