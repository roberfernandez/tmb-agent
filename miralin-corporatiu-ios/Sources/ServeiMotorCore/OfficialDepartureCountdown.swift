/// Compte enrere local fins a la SORTIDA oficial. TMB només publica HH:mm.
public enum OfficialDepartureCountdown {
    private static let maxAheadSeconds = 8 * 60 * 60
    private static let maxScheduleAheadSeconds = 48 * 60 * 60
    private static let pastGraceSeconds = 60

    /// -1 vol dir hora caducada o invàlida, mai una previsió inventada.
    public static func departureEpochMs(_ scheduled: String?, _ nowMs: Int) -> Int {
        guard let scheduled else { return -1 }
        let text = JavaCompat.trim(scheduled)
        guard JavaCompat.matches(text, "[0-9]{2}:[0-9]{2}") else { return -1 }
        var p = text.split(separator: ":").compactMap { Int($0) }
        if p == [24, 0] { p = [0, 0] }   // com el DateTimeFormatter "HH:mm" de Java
        guard p[0] < 24, p[1] < 60 else { return -1 }
        let (now, offset) = Barcelona.local(ms: nowMs)
        var target = Barcelona.epochSeconds(
            .init(days: now.days, seconds: p[0] * 3600 + p[1] * 60), preferredOffset: offset)
        func ahead() -> Int { JavaCompat.floorDiv(target * 1000 - nowMs, 1000) }
        if ahead() < -pastGraceSeconds {
            // 00:03 en una taula llegida a les 23:58 és demà, no fa 23 h.
            if now.seconds / 3600 < 16 || p[0] >= 12 { return -1 }
            var (day, off) = Barcelona.local(ms: target * 1000)
            day.days += 1
            target = Barcelona.epochSeconds(day, preferredOffset: off)
        }
        return ahead() <= maxAheadSeconds ? target * 1000 : -1
    }

    public static func clock(_ ms: Int) -> String {
        guard ms >= 0 else { return "" }
        let s = Barcelona.local(ms: ms).0.seconds
        return JavaCompat.two(s / 3600) + ":" + JavaCompat.two(s % 3600 / 60)
    }

    /// Compte enrere exacte cap a un moviment previst al servei.
    public static func displayExact(_ target: Int, _ now: Int) -> String {
        text(target, now, limit: maxScheduleAheadSeconds, prefix: "")
    }

    /// `~` indica previsió publicada, no arribada garantida.
    public static func display(_ target: Int, _ now: Int) -> String {
        text(target, now, limit: maxAheadSeconds, prefix: "~")
    }

    private static func text(_ target: Int, _ now: Int, limit: Int, prefix: String) -> String {
        guard target >= 0 else { return "--" }
        let r = max(0, (target - now + 999) / 1000)
        if r > limit { return "--" }
        return r >= 3600 ? "\(prefix)\(r / 3600)h\(JavaCompat.two(r % 3600 / 60))"
            : "\(prefix)\(r / 60)'\(JavaCompat.two(r % 60))''"
    }
}
