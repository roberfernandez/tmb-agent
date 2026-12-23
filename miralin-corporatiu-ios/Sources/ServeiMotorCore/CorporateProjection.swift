/// Projecta la SORTIDA oficial d'un tren per voltes senceres de la L4.
public enum CorporateProjection {
    public static let lapMs = 77 * 60_000

    public struct Result: Equatable, Sendable {
        public let timeMs: Int, laps: Int
    }

    public static func project(_ official: Int, _ now: Int, _ takeover: Int) -> Result {
        if official < 0 { return Result(timeMs: -1, laps: 0) }
        if takeover <= 0 { return Result(timeMs: official, laps: 0) }
        var bestTime = -1, bestDistance = Int.max, bestLaps = 0
        let ratio = Double(takeover - official) / Double(lapMs)
        let nearest = max(0, Int((ratio + 0.5).rounded(.down)))
        let firstFuture = max(0, (now - 60_000 - official + lapMs - 1) / lapMs)
        let center = min(Int(Int32.max) - 1, max(nearest, firstFuture))
        for laps in max(0, center - 1)...(center + 1) {
            let candidate = official + laps * lapMs
            if candidate < now - 60_000 { continue }
            let distance = abs(candidate - takeover)
            // A igual distància guanya el pas més primerenc.
            if distance < bestDistance { (bestDistance, bestTime, bestLaps) = (distance, candidate, laps) }
        }
        return Result(timeMs: bestTime, laps: bestLaps)
    }
}
