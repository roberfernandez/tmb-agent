import XCTest

/// Solo toca un botón y espera. No consulta la interfaz después, salvo que ULL_QUERY lo pida:
/// así se puede comparar el mismo caso con y sin intervención de XCUITest.
/// run.py pasa los valores con el prefijo TEST_RUNNER_.
final class SafariTests: XCTestCase {
    @MainActor
    func testUll() throws {
        continueAfterFailure = false
        let env = ProcessInfo.processInfo.environment
        let label = env["ULL_BUTTON"] ?? "Activa"
        let events = env["ULL_EVENTS"] ?? ""
        let hold = Double(env["ULL_HOLD"] ?? "60") ?? 60
        let queries = (env["ULL_QUERY"] ?? "").split(separator: ",").compactMap { Double($0) }
        func tapped() -> Bool {
            // El simulador comparte el disco del Mac: leer el registro no toca Safari.
            ((try? String(contentsOfFile: events, encoding: .utf8)) ?? "").contains("\"kind\":\"tap\"")
        }
        func mark(_ name: String) { print("ULL_\(name)_MS=\(Int(Date().timeIntervalSince1970 * 1000))") }

        let browser = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
        if browser.state != .runningForeground { browser.activate() }
        let button = browser.buttons.matching(NSPredicate(format: "label BEGINSWITH[c] %@", label)).firstMatch
        guard button.waitForExistence(timeout: 30) else {
            print(browser.debugDescription.prefix(5000))
            XCTFail("No button in Safari")
            return
        }
        let box = button.frame
        let point = browser.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: box.midX, dy: box.midY))
        for attempt in 1...4 where !tapped() {
            mark("TAP\(attempt)")
            point.tap()
            for _ in 1...12 where !tapped() { usleep(250_000) }
        }
        guard tapped() else { XCTFail("No confirmation of touch"); return }
        mark("IDLE")
        let start = Date()
        for at in queries {
            let wait = at - Date().timeIntervalSince(start)
            if wait > 0 { Thread.sleep(forTimeInterval: wait) }
            mark("QUERY")
            _ = button.exists
        }
        let rest = hold - Date().timeIntervalSince(start)
        if rest > 0 { Thread.sleep(forTimeInterval: rest) }
        mark("END")
    }
}
