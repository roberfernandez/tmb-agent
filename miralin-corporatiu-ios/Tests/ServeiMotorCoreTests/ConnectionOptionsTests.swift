import Foundation
import XCTest
@testable import ServeiMotorCore

// Port de ConnectionOptionsTest.java: mateixos casos i mateixos valors.
final class ConnectionOptionsTest: XCTestCase {
    private func track(_ via: Int, _ pairs: String...) -> CorporateBoardParser.Track {
        ServeiMotorCoreTests.track(via, true, [], stride(from: 0, to: pairs.count, by: 2).map { [pairs[$0], pairs[$0 + 1], "", ""] })
    }
    func testUsesAllCatchableDeparturesInBothDirections() throws {
        let now = moment(2026, 11, 22, 21, 0, 0)
        for via in [1, 2] {
            var departures = track(via, "408","21:01","409","21:04", "M10","21:08","411","21:12","412","21:15","413","21:17")
            departures.rows[3][2] = "05:36"
            let arrivals = track(via, "408","21:16","409","21:18", "410","21:24","411","21:28","412","21:30")
            let opposite = track(3-via, "407","21:30","413","21:25")
            let origin = CorporateBoardParser.Board(via == 1 ? departures : opposite, via == 1 ? opposite : departures)
            let destination = CorporateBoardParser.Board(via == 1 ? arrivals : opposite, via == 1 ? opposite : arrivals)
            let deadline = now + 30 * 60_000
            let options = ConnectionOptions.calculate(origin, destination, "407", 417, via, deadline, now)
            XCTAssertEqual(4, options.count)
            XCTAssertEqual("408", options[0].train)
            XCTAssertEqual("409", options[1].train)
            XCTAssertEqual("410", options[2].train)
            XCTAssertEqual(6 * 60_000, options[2].margin)
            XCTAssertEqual("411", options[3].train)
            XCTAssertEqual("05:36", options[3].previousTrainGap)
            XCTAssertEqual(2 * 60_000, options[3].margin)
            XCTAssertEqual(now + 12 * 60_000, options[3].departure)
            XCTAssertTrue(ConnectionOptions.calculate(origin, destination, "407", 417, via, deadline, now + 13 * 60_000).isEmpty)
            XCTAssertTrue(ConnectionOptions.calculate(origin, destination, "407", 417, via, deadline + CorporateProjection.lapMs, now).isEmpty)
        }
    }

    func testTerminalHeadingsDoNotChangeTheTransferDirection() throws {
        let now = moment(2026, 12, 14, 19, 20, 0)
        for via in [1, 2] {
            let terminal = via == 1 ? 413 : 434
            let published = track(3-via, "415","19:24","416","19:27","417","19:31")
            var hidden = track(via, "415","19:22")
            hidden.visible = false
            var origin = CorporateBoardParser.Board(via == 1 ? hidden : published, via == 1 ? published : hidden)
            let arrivals = track(via, "415","19:32","416","19:35","417","19:38")
            let relay = track(3-via, "420","19:38")
            let destination = CorporateBoardParser.Board(via == 1 ? arrivals : relay, via == 1 ? relay : arrivals)
            let planned = now + 17 * 60_000
            let options = ConnectionOptions.calculate(origin, destination, "420", terminal, via, planned, now)
            XCTAssertEqual(2, options.count)
            XCTAssertEqual("415", options[0].train)
            XCTAssertEqual(now + 4 * 60_000, options[0].departure)
            XCTAssertEqual(now + 12 * 60_000, options[0].passage)
            XCTAssertEqual(6 * 60_000, options[0].margin)
            XCTAssertEqual(3 * 60_000, options[1].margin)
            hidden.visible = true
            if via == 1 { origin.via1 = hidden } else { origin.via2 = hidden }  // a Swift, Track és un valor
            XCTAssertEqual(1, ConnectionOptions.calculate(origin, destination, "420", terminal, via, planned, now).count)
        }
    }

    func testManualTransferStillChecksTheOppositePlatform() throws {
        let plan = try makePlan("2026-12-14", "1126,1158,EST,413,413,,,;1158,1177,TRA,413,417,,,;1177,1286,CON,417,413,420,2,RET")
        let duty = CorporateDutyTracker(plan)
        let now = plan.minuteMillis(1160)
        duty.selectRow(now, 1)
        let snapshot = try XCTUnwrap(duty.at(now))
        XCTAssertEqual(1, snapshot.photoRow)
        XCTAssertEqual(CorporateServicePlan.Kind.connection, snapshot.selection.kind)
        XCTAssertEqual(1, snapshot.selection.via)
        XCTAssertEqual(417, snapshot.selection.destination)
        XCTAssertEqual("420", snapshot.selection.train)
    }

    func testStationBeforeAnOppositeTrackRelayPollsBothStops() throws {
        let plan = try makePlan("2026-11-22", "1200,1260,EST,413,413,,,;1260,1290,TRA,413,428,,,;1290,1340,CON,428,413,407,2,RET")
        let duty = CorporateDutyTracker(plan)
        let snapshot = try XCTUnwrap(duty.at(plan.minuteMillis(1250)))
        XCTAssertEqual(0, snapshot.photoRow)
        XCTAssertEqual(CorporateServicePlan.Kind.connection, snapshot.selection.kind)
        XCTAssertTrue(snapshot.selection.watchesTrain)
        XCTAssertEqual(413, snapshot.selection.origin)
        XCTAssertEqual(428, snapshot.selection.destination)
        XCTAssertEqual("407", snapshot.selection.train)
    }
}
