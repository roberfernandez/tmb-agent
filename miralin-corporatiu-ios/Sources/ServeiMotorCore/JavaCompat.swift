import Foundation

/// Petites equivalències amb la biblioteca de Java. El port ha de donar els
/// mateixos resultats que Android, també en els casos límit.
enum JavaCompat {
    /// `String.trim()`: només caràcters <= U+0020 (no l'espai dur).
    static func trim(_ s: String) -> String {
        let u = Array(s.unicodeScalars)
        var a = 0, b = u.count
        while a < b, u[a].value <= 0x20 { a += 1 }
        while b > a, u[b - 1].value <= 0x20 { b -= 1 }
        var out = String.UnicodeScalarView()
        out.append(contentsOf: u[a..<b])
        return String(out)
    }

    /// `Integer.toHexString(s.hashCode())`
    static func hashHex(_ s: String) -> String {
        var h: Int32 = 0
        for c in s.utf16 { h = h &* 31 &+ Int32(c) }
        return String(UInt32(bitPattern: h), radix: 16)
    }

    static func groups(_ pattern: String, _ text: String) -> [String]? {
        guard let re = try? NSRegularExpression(pattern: pattern) else { return nil }
        let ns = text as NSString
        guard let m = re.firstMatch(in: text, range: NSRange(location: 0, length: ns.length)) else { return nil }
        return (0..<m.numberOfRanges).map {
            let r = m.range(at: $0)
            return r.location == NSNotFound ? "" : ns.substring(with: r)
        }
    }

    static func matches(_ text: String, _ pattern: String) -> Bool {
        groups("\\A(?:" + pattern + ")\\z", text) != nil
    }

    static func two(_ n: Int) -> String { n < 10 ? "0\(n)" : "\(n)" }

    static func floorDiv(_ a: Int, _ b: Int) -> Int {
        let q = a / b
        return (a % b != 0 && (a < 0) != (b < 0)) ? q - 1 : q
    }
}

/// Hora civil de Barcelona, amb la mateixa resolució de buits i solapaments
/// (canvis d'hora) que `ZonedDateTime.ofLocal`.
enum Barcelona {
    static let zone = TimeZone(identifier: "Europe/Madrid")!

    struct Local: Equatable { var days: Int; var seconds: Int }

    static func offset(atSeconds s: Int) -> Int {
        zone.secondsFromGMT(for: Date(timeIntervalSince1970: TimeInterval(s)))
    }

    static func local(ms: Int) -> (Local, offset: Int) {
        let s = JavaCompat.floorDiv(ms, 1000)
        let off = offset(atSeconds: s), l = s + off
        let d = JavaCompat.floorDiv(l, 86_400)
        return (Local(days: d, seconds: l - d * 86_400), off)
    }

    static func epochSeconds(_ local: Local, preferredOffset: Int?) -> Int {
        let wall = local.days * 86_400 + local.seconds
        let before = offset(atSeconds: wall - 86_400), after = offset(atSeconds: wall + 86_400)
        let valid = [before, after].filter { offset(atSeconds: wall - $0) == $0 }
        if let p = preferredOffset, valid.contains(p) { return wall - p }
        return wall - (valid.first ?? before)
    }

    /// Dies des de 1970-01-01, o nil si la data ISO no existeix.
    static func days(iso: String) -> Int? {
        guard JavaCompat.matches(iso, "[0-9]{4}-[0-9]{2}-[0-9]{2}") else { return nil }
        let p = iso.split(separator: "-").compactMap { Int($0) }
        let (y, m, d) = (p[0], p[1], p[2])
        guard (1...12).contains(m), d >= 1 else { return nil }
        let leap = (y % 4 == 0 && y % 100 != 0) || y % 400 == 0
        let length = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]
        guard d <= length else { return nil }
        // Howard Hinnant, days_from_civil
        let yy = m <= 2 ? y - 1 : y
        let era = JavaCompat.floorDiv(yy, 400), yoe = yy - era * 400
        let doy = (153 * (m + (m > 2 ? -3 : 9)) + 2) / 5 + d - 1
        return era * 146_097 + yoe * 365 + yoe / 4 - yoe / 100 + doy - 719_468
    }

    /// Data ISO d'un dia des de 1970-01-01 (Hinnant, civil_from_days).
    static func iso(days: Int) -> String {
        let z = days + 719_468, era = JavaCompat.floorDiv(z, 146_097), doe = z - era * 146_097
        let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365
        let doy = doe - (365 * yoe + yoe / 4 - yoe / 100), mp = (5 * doy + 2) / 153
        let m = mp < 10 ? mp + 3 : mp - 9
        return "\(yoe + era * 400 + (m <= 2 ? 1 : 0))-\(JavaCompat.two(m))-\(JavaCompat.two(doy - (153 * mp + 2) / 5 + 1))"
    }
}
