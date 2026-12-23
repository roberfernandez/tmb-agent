import Foundation
import XCTest
@testable import ServeiMotorCore

// Port de CorporateServicePlanTest.java: mateixos casos i mateixos valors.
final class CorporateServicePlanTest: XCTestCase {

    private let SCHEDULE = "570,600,EST,423,423,,2,;" + "600,660,CON,423,434,406,2,1;" + "660,670,TRA,434,434,,1,;" + "670,690,EST,434,434,,1,;" + "690,750,CON,434,413,418,1,RET"

    func testFollowsNextTrainWhileWaitingAndActiveTrainWhileDriving() throws {
        let plan = try makePlan("2026-11-17", SCHEDULE)
        let before = try XCTUnwrap(plan.at(at(17, 9, 55)))
        XCTAssertEqual("406", before.train)
        XCTAssertEqual(423, before.stop)
        XCTAssertEqual(2, before.via)
        XCTAssertFalse(before.driving)

        let during = try XCTUnwrap(plan.at(at(17, 10, 30)))
        XCTAssertEqual("406", during.train)
        XCTAssertEqual(434, during.stop)
        XCTAssertEqual(0, during.via)
        XCTAssertTrue(during.driving)

        let transfer = try XCTUnwrap(plan.at(at(17, 11, 2)))
        XCTAssertEqual("418", transfer.train)
        XCTAssertEqual(434, transfer.stop)
        XCTAssertEqual(0, transfer.via)
        XCTAssertFalse(transfer.driving)

        let second = try XCTUnwrap(plan.at(at(17, 11, 45)))
        XCTAssertEqual("418", second.train)
        XCTAssertEqual(413, second.stop)
        XCTAssertEqual(0, second.via)
        XCTAssertTrue(second.driving)

        XCTAssertNil(plan.at(at(17, 12, 31)))
    }

    func testRespectsCrossMidnightAndDoesNotKeepYesterdayActive() throws {
        let plan = try makePlan("2026-11-17", "1400,1490,CON,433,413,407,1,2")
        XCTAssertEqual("407", plan.at(at(18, 0, 30))!.train)
        XCTAssertNil(plan.at(at(18, 1, 00)))
    }

    func testInvalidOrUnusableSchedulesAreRejected() throws {
        XCTAssertThrowsError(try makePlan("2026-11-17", "60,90,EST,413,413,,,"))
        XCTAssertThrowsError(try makePlan("today", SCHEDULE))
    }

    func testSchedulesOnlyTransfersThatDoNotDependOnATrain() throws {
        let plan = try makePlan("2026-11-17", SCHEDULE)
        let beforeTake = plan.noticesAt(at(17, 9, 55), margin: 5)
        XCTAssertTrue(beforeTake.isEmpty)
        let transfer = plan.noticesAt(at(17, 10, 55), margin: 5)
        XCTAssertEqual(1, transfer.count)
        XCTAssertEqual("TRASLLAT", transfer[0].title)
        XCTAssertTrue(plan.noticesAt(at(17, 10, 56), margin: 5).isEmpty)
        XCTAssertTrue(transfer[0].body.contains("segons servei"))
        XCTAssertEqual(0, plan.noticesAt(at(17, 10, 00), margin: 3).filter { $0.key == "transfer-2" }.count)
    }
}
