import XCTest

final class SafariTests: XCTestCase {
    @MainActor
    func testUll() throws {
        continueAfterFailure = false
        let browser = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
        let settings = XCUIApplication(bundleIdentifier: "com.apple.Preferences")
        browser.activate()
        let button = browser.buttons.matching(NSPredicate(format: "label BEGINSWITH[c] %@ AND label CONTAINS[c] %@", "Activa", "Ull")).firstMatch
        guard button.waitForExistence(timeout: 25) else {
            print(browser.debugDescription.prefix(5000))
            XCTFail("No Ull button in Safari")
            return
        }
        let stop = browser.buttons.matching(NSPredicate(format: "label CONTAINS[c] %@", "Atura el seguiment")).firstMatch
        for attempt in 1...4 {
            if stop.exists { break }
            guard button.waitForExistence(timeout: 12) else { continue }
            print("Attempt", attempt, button.frame, browser.frame)
            if attempt == 1 { capture("01-before") }
            if attempt == 1 { button.tap() }
            else {
                let box = button.frame
                let origin = browser.coordinate(withNormalizedOffset: .zero)
                origin.withOffset(CGVector(dx: box.midX, dy: box.midY)).tap()
            }
            if stop.waitForExistence(timeout: 6) { break }
            capture("miss-\(attempt)")
        }
        guard stop.exists else { XCTFail("No confirmation of touch"); return }
        func probe(_ label: String) {
            let item = browser.buttons[label]
            guard item.waitForExistence(timeout: 8) else { print("Absent", label); return }
            for _ in 1...3 {
                if !item.exists { break }
                if item.isHittable { item.tap() }
                else {
                    let box = item.frame
                    browser.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: box.midX,dy: box.midY)).tap()
                }
                sleep(5)
            }
        }
        sleep(6)
        probe("Ull WebKit")
        probe("Ull PiP")
        sleep(25)
        capture("02-foreground")
        settings.activate()
        XCTAssertTrue(settings.wait(for: .runningForeground, timeout: 15))
        print("ULL_SETTINGS_MS=\(Int(Date().timeIntervalSince1970 * 1000))")
        sleep(30)
        capture("03-settings")
        print("ULL_RETURN_MS=\(Int(Date().timeIntervalSince1970 * 1000))")
        browser.activate()
        XCTAssertTrue(browser.wait(for: .runningForeground, timeout: 15))
        sleep(15)
        capture("04-return")
        probe("MP4 Play")
        probe("MP4 PiP")
        probe("MP4 WK")
        capture("05-control")
    }

    @MainActor
    private func capture(_ name: String) {
        let image = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        image.name = name
        image.lifetime = .keepAlways
        add(image)
    }
}
