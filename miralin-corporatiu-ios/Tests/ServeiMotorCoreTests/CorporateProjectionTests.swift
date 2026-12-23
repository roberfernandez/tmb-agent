import Foundation
import XCTest
@testable import ServeiMotorCore

// Port de CorporateProjectionTest.java: mateixos casos i mateixos valors.
final class CorporateProjectionTest: XCTestCase {
    private func minutes(_ h: Int, _ m: Int) -> Int { (h * 60 + m) * 60_000 }

    func testChoosesOneLapForUpcomingDutyInsteadOfFirstPublishedDeparture() throws {
        let r = CorporateProjection.project(minutes(18, 50), minutes(17, 56), minutes(20, 44))
        XCTAssertEqual(minutes(20, 7), r.timeMs)
        XCTAssertEqual(1, r.laps)
    }

    func testUpdatedCorporateTimeShiftsTheProjectionByTheDelay() throws {
        let r = CorporateProjection.project(minutes(18, 57), minutes(17, 56), minutes(20, 44))
        XCTAssertEqual(minutes(20, 14), r.timeMs)
        XCTAssertEqual(1, r.laps)
    }

    func testChoosesTwoLapsWhenTheDutyIsStillFarAway() throws {
        let r = CorporateProjection.project(minutes(18, 0), minutes(17, 30), minutes(20, 40))
        XCTAssertEqual(minutes(20, 34), r.timeMs)
        XCTAssertEqual(2, r.laps)
    }

    func testIgnoresThePublishedDepartureWhenItHasAlreadyPassed() throws {
        let r = CorporateProjection.project(minutes(18, 0), minutes(19, 0), minutes(20, 40))
        XCTAssertEqual(minutes(20, 34), r.timeMs)
        XCTAssertEqual(2, r.laps)
    }

    func testCanProjectBeyondTwoLaps() throws {
        let r = CorporateProjection.project(minutes(18, 0), minutes(17, 30), minutes(23, 8))
        XCTAssertEqual(4, r.laps)
        XCTAssertEqual(minutes(23, 8), r.timeMs)
    }

    func testNeverProjectsMissingDataOrManualMode() throws {
        XCTAssertEqual(-1, CorporateProjection.project(-1, minutes(17, 0), minutes(20, 0)).timeMs)
        let r = CorporateProjection.project(minutes(18, 50), minutes(17, 56), -1)
        XCTAssertEqual(minutes(18, 50), r.timeMs)
        XCTAssertEqual(0, r.laps)
    }
}
