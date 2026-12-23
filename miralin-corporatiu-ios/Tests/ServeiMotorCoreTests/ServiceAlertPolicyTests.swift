import Foundation
import XCTest
@testable import ServeiMotorCore

// Port de ServiceAlertPolicyTest.java: mateixos casos i mateixos valors.
final class ServiceAlertPolicyTest: XCTestCase {
    private let SCHEDULE = "1126,1146,EST,413,413,,,;" + "1146,1156,TRA,413,417,,,;" + "1156,1320,CON,417,413,413,1,2;" + "1320,1490,EST,413,413,,,"


    func testLivePickupUsesTheCurrentCorporatePredictionInsteadOfServiceTime() throws {
        let plan = try makePlan("2026-11-25", SCHEDULE)
        let tracker = CorporateDutyTracker(plan)
        let now = at(25, 19, 20)
        let waiting = try XCTUnwrap(tracker.at(now))
        let live = train("413", "19:28", "05:10", "La Pau", "Via 1")

        let notice = try XCTUnwrap(ServiceAlertPolicy.liveTrainNotice(plan, waiting, live, now, at(25, 19, 28), now, 8))
        XCTAssertNotNil(notice)
        XCTAssertEqual("live-train-2", notice.key)
        XCTAssertEqual("19:28", notice.time)
        XCTAssertTrue(notice.body.contains("Miralín corporatiu"))
        XCTAssertEqual("La Pau → Selva de Mar", notice.route)

        XCTAssertNil(ServiceAlertPolicy.liveTrainNotice(plan, waiting, live, now, at(25, 19, 40), now, 10))
    }

    func testForecastAlertsWhileTrainIsStillApproaching() throws {
        let plan = try makePlan("2026-11-25", SCHEDULE)
        let tracker = CorporateDutyTracker(plan)
        let now = at(25, 19, 20)
        let waiting = try XCTUnwrap(tracker.at(now))
        let live = train("413", "19:28", "05:10", "Jaume I", "Via 1")

        XCTAssertNotNil(ServiceAlertPolicy.liveTrainNotice(plan, waiting, live, now, at(25, 19, 28), now, 8))
        XCTAssertNil(ServiceAlertPolicy.liveTrainNotice(plan, waiting, live, now, -1, now, 10))
        XCTAssertNil(ServiceAlertPolicy.liveTrainNotice(plan, waiting, live, now, at(25, 19, 28), now, 5))
        XCTAssertNil(ServiceAlertPolicy.liveTrainNotice(plan, waiting, live, now - 61_000, at(25, 19, 28), now, 8))
    }

    func testTrainAlertExpiresAsSoonAsBoardingIsConfirmed() throws {
        let plan = try makePlan("2026-11-25", SCHEDULE)
        let tracker = CorporateDutyTracker(plan)
        let waitingAt = at(25, 19, 20)
        let waiting = try XCTUnwrap(tracker.at(waitingAt))
        XCTAssertTrue(ServiceAlertPolicy.isRelevant("live-train-2", waitingAt, true, plan, waiting))

        XCTAssertTrue(tracker.selectRow(at(25, 19, 24), 2))
        let driving = try XCTUnwrap(tracker.at(at(25, 19, 25)))
        XCTAssertTrue(driving.driving)
        XCTAssertFalse(ServiceAlertPolicy.isRelevant("live-train-2", at(25, 19, 25), true, plan, driving))
    }

    func testScheduledTransferAlertExpiresAtTheEndOfItsPiece() throws {
        let plan = try makePlan("2026-11-25", "1126,1146,EST,413,413,,,;1146,1156,TRA,413,417,,,;1156,1166,EST,417,417,,,;1166,1320,CON,417,413,413,1,2")
        let tracker = CorporateDutyTracker(plan)
        XCTAssertTrue(ServiceAlertPolicy.isRelevant("transfer-1", at(25, 19, 10), true, plan, tracker.at(at(25, 19, 10))))
        XCTAssertFalse(ServiceAlertPolicy.isRelevant("transfer-1", at(25, 19, 16), true, plan, tracker.at(at(25, 19, 16))))
        XCTAssertFalse(ServiceAlertPolicy.isRelevant("transfer-1", at(25, 19, 10), false, plan, tracker.at(at(25, 19, 10))))
    }

    func testRearmOnlyAfterActualExcursionBeyondTolerance() throws {
        let now = at(25,19,20)
        XCTAssertFalse(ServiceAlertPolicy.shouldRearm(now + 300_000, now, 5))
        XCTAssertFalse(ServiceAlertPolicy.shouldRearm(now + 310_000, now, 5))
        XCTAssertTrue(ServiceAlertPolicy.shouldRearm(now + 310_001, now, 5))
    }

    func testStrictWindowAppliesToEveryConfiguredMargin() throws {
        let event = at(25, 19, 28)
        for margin in [1, 5, 10, 120] {
            let threshold = event - margin * 60_000
            XCTAssertFalse(ServiceAlertPolicy.inAlertWindow(event, threshold - 1, margin))
            XCTAssertTrue(ServiceAlertPolicy.inAlertWindow(event, threshold, margin))
            XCTAssertTrue(ServiceAlertPolicy.inAlertWindow(event, threshold + 10_000, margin))
            XCTAssertFalse(ServiceAlertPolicy.inAlertWindow(event, threshold + 10_001, margin))
            XCTAssertFalse(ServiceAlertPolicy.inAlertWindow(event, event, margin))
        }
    }

    func testNotificationTagCannotLeakIntoANewServicePlan() throws {
        let tag = ServiceAlertPolicy.tag("oldplan", "live-train-2")
        XCTAssertEqual("live-train-2", ServiceAlertPolicy.keyFromTag("oldplan", tag))
        XCTAssertNil(ServiceAlertPolicy.keyFromTag("newplan", tag))
    }
    func testEarlyLapDoesNotAlertButUpcomingBoardingPassageDoes() throws {
        // Synthetic service with a long station duty and a same-train transfer
        // across midnight. The live train can pass the boarding station earlier.
        let plan = try makePlan("2026-11-25", "1230,1455,EST,423,423,,,;1455,1470,TRA,423,413,,,;1470,1547,CON,413,413,407,2,2;")
        let tracker = CorporateDutyTracker(plan)
        let early = at(25, 20, 50)
        let first = train("407", "20:53", "05:10", "Jaume I", "Via 2")
        XCTAssertNil(ServiceAlertPolicy.liveTrainNotice(plan, tracker.at(early), first, early, at(25, 20, 53), early, 5))
        let later = at(26, 0, 12)
        let boarding = train("407", "00:17", "05:10", "Bogatell", "Via 1")
        let notice = try XCTUnwrap(ServiceAlertPolicy.liveTrainNotice(plan, tracker.at(later), boarding, later, at(26, 0, 17), later, 5))
        XCTAssertNotNil(notice)
        XCTAssertEqual("00:17", notice.time)
        XCTAssertEqual("Jaume I → La Pau", notice.route)
        XCTAssertFalse(ServiceAlertPolicy.liveNoticeExpired(at(26, 0, 17), at(26, 0, 17)))
        XCTAssertTrue(ServiceAlertPolicy.liveNoticeExpired(at(26, 0, 17), at(26, 0, 18)))
    }
}
