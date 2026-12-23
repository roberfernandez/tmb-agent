import Foundation
import XCTest
@testable import ServeiMotorCore

// Port de OfficialDepartureCountdownTest.java: mateixos casos i mateixos valors.
final class OfficialDepartureCountdownTest: XCTestCase {

    func testCountsToOfficialDepartureAtSecondResolution() throws {
        let now = moment(2026, 11, 17, 10, 20, 15)
        let target = OfficialDepartureCountdown.departureEpochMs("10:23", now)
        XCTAssertEqual("~2'45''", OfficialDepartureCountdown.display(target, now))
        XCTAssertEqual("~2'44''", OfficialDepartureCountdown.display(target, now + 1000))
    }

    func testExactServiceMovementCountdownHasNoApproximationMarkerAndAllowsLongLeadTime() throws {
        let now = moment(2026, 11, 17, 13, 0, 0)
        let target = now + 15 * 60 * 60_000 + 30 * 60_000
        XCTAssertEqual("15h30", OfficialDepartureCountdown.displayExact(target, now))
        XCTAssertEqual("15h29", OfficialDepartureCountdown.displayExact(target, now + 60_000))
    }

    func testHandlesMidnightCrossingCorrectly() throws {
        let now = moment(2026, 11, 17, 23, 58, 10)
        let target = OfficialDepartureCountdown.departureEpochMs("00:03", now)
        XCTAssertEqual("~4'50''", OfficialDepartureCountdown.display(target, now))
    }

    func testDoesNotTreatYesterdayAsTomorrow() throws {
        let now = moment(2026, 11, 17, 0, 1, 0)
        XCTAssertEqual(-1, OfficialDepartureCountdown.departureEpochMs("23:59", now))
        XCTAssertEqual(-1, OfficialDepartureCountdown.departureEpochMs("not-a-time", now))
    }

    func testCannotInventArrivalTimeFromExpiredDeparture() throws {
        let now = moment(2026, 11, 17, 10, 22, 0)
        XCTAssertEqual(-1, OfficialDepartureCountdown.departureEpochMs("10:20", now))
    }

    func testTreatsRecentlyPassedDepartureAsZero() throws {
        let now = moment(2026, 11, 17, 10, 20, 30)
        let target = OfficialDepartureCountdown.departureEpochMs("10:20", now)
        XCTAssertEqual("~0'00''", OfficialDepartureCountdown.display(target, now))
    }
}
