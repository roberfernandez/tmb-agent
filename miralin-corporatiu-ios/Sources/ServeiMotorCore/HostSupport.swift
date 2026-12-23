/// Quan val la pena enviar una actualització a l'activitat en directe. iOS en
/// limita la freqüència; el compte enrere el pinta el sistema i no en gasta.
public struct LiveActivityThrottle: Sendable {
    public static let minGapMs = 10_000, heartbeatMs = 30_000
    private var lastKey: String?, lastAt = Int.min / 2
    public init() {}

    /// `key` ha de contenir només el que es veu i no canvia sol cada segon.
    public mutating func shouldSend(_ key: String, _ now: Int) -> Bool {
        let gap = now - lastAt
        guard lastKey == nil || gap >= (key == lastKey ? Self.heartbeatMs : Self.minGapMs) else { return false }
        lastKey = key
        lastAt = now
        return true
    }
    public mutating func reset() { self = .init() }
}

/// Mesura si iOS ha deixat treballar el motor. Sense credencials ni servei:
/// és el que ha de respondre la prova en un iPhone real.
public struct RunLog: Codable, Equatable, Sendable {
    public struct Entry: Codable, Equatable, Sendable { public var at: Int; public var text: String }
    public private(set) var entries: [Entry] = []
    public private(set) var startedAt = 0, lastTickAt = 0
    public private(set) var ticks = 0, readings = 0, failures = 0
    /// Pauses de més de 5 s entre tics, separades segons la pantalla.
    public private(set) var suspendedMs = 0, longestGapMs = 0
    public private(set) var lockedMs = 0, lockedSuspendedMs = 0, lockedReadings = 0
    private var wasLocked = false

    public init() {}

    public mutating func note(_ now: Int, _ text: String) {
        entries.append(.init(at: now, text: text))
        if entries.count > 500 { entries.removeFirst(entries.count - 500) }
    }
    public mutating func start(_ now: Int) {
        self = .init()
        startedAt = now
        lastTickAt = now
        note(now, "inici")
    }
    public mutating func tick(_ now: Int, locked: Bool) {
        let gap = max(0, now - lastTickAt)
        ticks += 1
        if wasLocked { lockedMs += gap }
        if gap > 5_000 {
            suspendedMs += gap
            if wasLocked { lockedSuspendedMs += gap }
            longestGapMs = max(longestGapMs, gap)
            note(now, "pausa de \(gap / 1000) s" + (wasLocked ? " amb la pantalla bloquejada" : ""))
        }
        if locked != wasLocked { note(now, locked ? "pantalla bloquejada" : "pantalla desbloquejada") }
        wasLocked = locked
        lastTickAt = now
    }
    public mutating func reading(_ now: Int, ok: Bool) {
        if ok { readings += 1 } else { failures += 1; note(now, "consulta fallida") }
        if ok && wasLocked { lockedReadings += 1 }
    }
    public var summary: String {
        let active = lockedMs == 0 ? "—" : "\(100 - 100 * lockedSuspendedMs / lockedMs) %"
        return "Durada: \((lastTickAt - startedAt) / 60_000) min · lectures: \(readings) · fallades: \(failures)\n"
            + "Pantalla bloquejada: \(lockedMs / 60_000) min · actiu: \(active) · lectures: \(lockedReadings)\n"
            + "Pausa més llarga: \(longestGapMs / 1000) s"
    }
    public var export: String {
        summary + "\n\n" + entries.map { "\(OfficialDepartureCountdown.clock($0.at)) \($0.text)" }.joined(separator: "\n")
    }
}
