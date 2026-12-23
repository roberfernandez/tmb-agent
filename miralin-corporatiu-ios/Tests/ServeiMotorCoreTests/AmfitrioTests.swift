import Foundation
import XCTest
@testable import ServeiMotorCore

final class AmfitrioTests: XCTestCase {
    private func link(_ s: String) throws -> DeepLink { try .parse(URL(string: s)!) }

    func testEnllaçosDeLaPWA() throws {
        XCTAssertEqual(try link("miralincorp://watch?mode=manual&train=407&stop=423&via=2&alerts=1&margin=8&nonce=abcde-1"),
                       .manual(train: "407", stop: 423, via: 2, viewer: nil, .init(enabled: true, margin: 8)))
        XCTAssertEqual(try link("miralincorp://watch?mode=manual&train=407&stop=413"), .manual(train: "407", stop: 413, via: 0, viewer: nil, .init()))
        XCTAssertEqual(try link("miralincorp://row?plan=1a2b&row=3"), .row(plan: "1a2b", index: 3))
        XCTAssertEqual(try link("miralincorp://alerts?enabled=0&margin=500"), .alerts(.init(enabled: false, margin: 120)))
        let raw = "1126,1146,EST,417,417,,,;1146,1200,CON,417,413,413,2,RET"
        let encoded = raw.replacingOccurrences(of: ",", with: "%2C").replacingOccurrences(of: ";", with: "%3B")
        XCTAssertEqual(try link("miralincorp://watch?mode=service&date=2026-11-25&schedule=\(encoded)"),
                       .service(.init(date: "2026-11-25", schedule: raw), .init()))
    }
    func testEnllaçosIncorrectesEsRebutgen() {
        for bad in ["https://watch?mode=manual", "miralincorp://watch?mode=manual&train=407&stop=423", "miralincorp://watch?mode=manual&train=4x7&stop=413",
                    "miralincorp://watch?mode=service&date=avui&schedule=x", "miralincorp://row?plan=ZZ&row=1", "miralincorp://row?plan=1a&row=140",
                    "miralincorp://watch", "miralincorp://altre"] {
            XCTAssertThrowsError(try link(bad), bad)
        }
    }
    func testLimitadorDeLactivitatEnDirecte() {
        var t = LiveActivityThrottle()
        XCTAssertTrue(t.shouldSend("a", 0))
        XCTAssertFalse(t.shouldSend("b", 9_999))
        XCTAssertTrue(t.shouldSend("b", 10_000))
        XCTAssertFalse(t.shouldSend("b", 39_999))
        XCTAssertTrue(t.shouldSend("b", 40_000))
    }
    func testRegistreMesuraLesPausesAmbPantallaBloquejada() {
        var l = RunLog()
        l.start(0)
        for s in 1...60 { l.tick(s * 1000, locked: s >= 10) }
        l.reading(60_000, ok: true)
        l.tick(120_000, locked: true)
        l.tick(121_000, locked: false)
        XCTAssertEqual(l.longestGapMs, 60_000)
        XCTAssertEqual(l.lockedSuspendedMs, 60_000)
        XCTAssertEqual(l.lockedMs, 111_000)
        XCTAssertEqual(l.lockedReadings, 1)
        XCTAssertTrue(l.export.contains("pausa de 60 s amb la pantalla bloquejada"))
    }
}
