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
        button.tap()
        sleep(35)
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
    }

    @MainActor
    private func capture(_ name: String) {
        let image = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        image.name = name
        image.lifetime = .keepAlways
        add(image)
    }
}
