import Foundation
import XCTest
@testable import ServeiMotorCore

// Port de CorporateDutyTrackerTest.java: mateixos casos i mateixos valors.
final class CorporateDutyTrackerTest: XCTestCase {
    private let SCHEDULE = "1126,1146,TRA,413,422,,,;" + "1146,1226,EST,422,422,,,;" + "1226,1298,CON,422,434,414,2,RET;" + "1298,1409,EST,434,434,,,;" + "1409,1469,CON,434,413,405,2,RET;" + "1469,1490,EST,413,413,,,"
    private func tracker() throws -> CorporateDutyTracker { .init(try makePlan("2026-11-17", SCHEDULE)) }

    func testManualStationWithConnectedTrainKeepsLivePickupAcrossMidnight() throws {
        let plan = try makePlan("2026-11-17", "1380,1470,EST,423,423,,,;1470,1486,TRA,423,413,,,;1486,1580,CON,413,413,407,2,RET")
        let now = at(18,0,10), passage = at(18,1,3)
        for manual in [false, true] {
            let tracker = CorporateDutyTracker(plan)
            if manual { XCTAssertTrue(tracker.selectRow(now, 0)) }
            let state = try XCTUnwrap(tracker.at(now))
            XCTAssertEqual(0, state.photoRow)
            XCTAssertEqual("407", state.train)
            XCTAssertEqual(423, state.selection.stop)
            XCTAssertEqual(2, state.selection.via)
            XCTAssertEqual(CorporateServicePlan.Kind.transferPickup, state.selection.kind)
            XCTAssertTrue(state.selection.watchesTrain)
            XCTAssertEqual(passage, CorporateProjection.project(passage, now, state.selection.takeoverAt).timeMs)
            XCTAssertEqual("407", tracker.at(at(18,0,55))!.train)
            XCTAssertEqual(423, tracker.at(at(18,0,55))!.selection.stop)
        }
    }

    func testStartingMidShiftUsesCurrentPieceWithoutReplayingEarlierArrivals() throws {
        let schedule = "1126,1154,EST,413,413,,,;1154,1164,TRA,413,417,,,;" + "1164,1320,CON,417,413,413,1,2;1320,1490,EST,413,413,,,"
        let plan = try makePlan("2026-11-25", schedule)
        let cases = [[25,18,31,0],[25,18,55,0],[25,19,14,1],[25,19,24,2], [25,19,40,2],[25,22,0,3],[26,0,35,3]]
        for sample in cases {
            let now = at(sample[0], sample[1], sample[2])
            let tracker = CorporateDutyTracker(plan)
            tracker.resumeAt(now)
            let state = try XCTUnwrap(tracker.at(now))
            XCTAssertEqual(sample[3], state.photoRow)
            XCTAssertEqual(sample[3] == 2, state.driving)
            if state.driving { XCTAssertEqual("413", state.train) }
        }
    }

    func testFollowsTerminalDepartureAndActualSelvaPickupEarlyOrLate() throws {
        let schedule = "1126,1154,EST,413,413,,,;1154,1164,TRA,413,417,,,;" + "1164,1320,CON,417,413,413,1,2;1320,1490,EST,413,413,,,"
        for offset in [-5, 8] {
            let t = CorporateDutyTracker(try makePlan("2026-11-25", schedule))
            let departure = at(25,19,14) + offset * 60_000
            let pickup = departure + 10 * 60_000
            XCTAssertTrue(t.observe(departure, "413", "La Pau", "Via 2", true, departure))
            XCTAssertEqual(1, t.at(departure)!.photoRow)
            XCTAssertFalse(t.observe(departure + 60_000, "413", "Besòs", "Via 1", true))
            XCTAssertEqual(1, t.at(pickup)!.photoRow)
            XCTAssertFalse(t.observe(pickup, "412", "Selva de Mar", "Via 1", true))
            XCTAssertFalse(t.observe(pickup, "413", "Selva de Mar", "Via 2", true))
            XCTAssertTrue(t.observe(pickup, "413", "Selva de Mar", "Via 1", true))
            XCTAssertEqual(2, t.at(pickup)!.photoRow)
        }
    }

    func testSameTrainLeavesStationOnItsActualPassageAndTakesOverAtTerminal() throws {
        let plan = try makePlan("2026-11-22", "1146,1286,EST,424,424,,,;1286,1310,TRA,424,413,,,;1310,1485,CON,413,413,405,2,RET")
        for minute in [23, 29, 48] {
            let tracker = CorporateDutyTracker(plan)
            let passage = at(22, 21, minute)
            let previousLap = passage - CorporateProjection.lapMs
            XCTAssertEqual("405", tracker.at(previousLap)!.train)
            XCTAssertFalse(tracker.observe(previousLap, "405", "Jaume I", "Via 2", true))
            XCTAssertFalse(tracker.observe(previousLap, "405", "Urquinaona", "Via 2", true, previousLap))
            XCTAssertFalse(tracker.observe(previousLap + 10_000, "405", "Jaume I", "Via 2", true, passage))
            XCTAssertFalse(tracker.observe(at(22,20,52), "405", "Poblenou", "Via 2", true, passage))
            XCTAssertEqual(0, tracker.at(at(22,20,52))!.photoRow)
            XCTAssertFalse(tracker.observe(passage, "404", "Jaume I", "Via 2", true))
            XCTAssertFalse(tracker.observe(passage, "405", "Jaume I", "Via 1", true))
            XCTAssertTrue(tracker.observe(passage, "405", "Urquinaona", "Via 2", true, passage))
            XCTAssertEqual(1, tracker.at(passage)!.photoRow)
            XCTAssertEqual(413, tracker.at(passage)!.selection.stop)
            XCTAssertFalse(tracker.observe(passage + 10_000, "405", "Jaume I", "Via 2", true))
            XCTAssertEqual(1, tracker.at(passage + 11_000)!.photoRow)
            XCTAssertEqual(413, tracker.at(passage + 11_000)!.selection.stop)
            let takeover = at(22, 21, 52)
            XCTAssertFalse(tracker.observe(takeover, "405", "La Pau", "Via 2", true))
            XCTAssertTrue(tracker.observe(takeover + 10_000, "405", "La Pau", "Via 2", true))
            XCTAssertTrue(tracker.at(takeover + 11_000)!.driving)
            XCTAssertEqual(2, tracker.at(takeover + 11_000)!.photoRow)
        }
        XCTAssertTrue(plan.noticesAt(at(22, 21, 25), margin: 5).isEmpty)
        XCTAssertTrue(plan.noticesAt(at(22, 21, 49), margin: 5).isEmpty)
    }

    func testDoesNotChangeStationRowJustBecauseScheduledPickupHasPassed() throws {
        let track = try tracker()
        let snapshot = try XCTUnwrap(track.at(at(17, 23, 41)))
        XCTAssertNotNil(snapshot)
        XCTAssertTrue(snapshot.waiting)
        XCTAssertFalse(snapshot.driving)
        XCTAssertEqual(3, snapshot.photoRow) // 21:38-23:29, not row 4
        XCTAssertEqual(4, snapshot.pickupRow)
        XCTAssertEqual("405", snapshot.train)
        XCTAssertEqual("434", snapshot.from)
        XCTAssertEqual(434, snapshot.selection.stop)
        XCTAssertEqual(0, snapshot.selection.via)
        XCTAssertFalse(snapshot.selection.driving)
    }

    func testViaJuliaIsNotAnArrivalAtTrinitatNova() throws {
        let track = try tracker()
        XCTAssertFalse(track.observe(at(17,23,42), "405", "Via Júlia", "Via 1", true))
        XCTAssertFalse(track.at(at(17,23,43))!.driving)
    }

    func testTwoReliableOfficialReadingsAtCorrectStationReleaseBoarding() throws {
        let track = try tracker()
        XCTAssertFalse(track.observe(at(17,23,40), "405", "Trinitat Nova", "Via 1", true))
        XCTAssertTrue(track.observe(at(17,23,40)+10_000, "405", "Trinitat Nova", "Via 2", true))
        let now = try XCTUnwrap(track.at(at(17,23,41)))
        XCTAssertTrue(now.driving)
        XCTAssertFalse(now.waiting)
        XCTAssertEqual(4, now.photoRow)
        XCTAssertEqual(413, now.selection.stop) // Follow toward La Pau after confirmed pickup
        XCTAssertEqual("corporate", now.source)
    }

    func testEarlyPreviousLapMustNotTriggerTakeover() throws {
        let track = try tracker()
        XCTAssertFalse(track.observe(at(17,22,0), "405", "Trinitat Nova", "Via 2", true))
        XCTAssertFalse(track.observe(at(17,22,0)+10_000, "405", "Trinitat Nova", "Via 2", true))
        XCTAssertFalse(track.at(at(17,23,31))!.driving)
    }

    func testAmbiguousOrStaleObservationNeverConfirmsBoarding() throws {
        let track = try tracker()
        XCTAssertFalse(track.observe(at(17,23,33), "405", "Trinitat Nova", "Via 2", true))
        XCTAssertFalse(track.observe(at(17,23,33)+10_000, "405", "Trinitat Nova", "Via 2", false))
        XCTAssertFalse(track.observe(at(17,23,34), "405", "Trinitat Nova", "Via 2", true))
        XCTAssertFalse(track.observe(at(17,23,34)+60_000, "405", "Trinitat Nova", "Via 2", true))
        XCTAssertFalse(track.at(at(17,23,35))!.driving)
    }

    func testManualConfirmationWorksWhenCorporatePositionIsAmbiguous() throws {
        let track = try tracker()
        XCTAssertTrue(track.confirmBoarded(at(17,23,47),4))
        let snap = try XCTUnwrap(track.at(at(17,23,48)))
        XCTAssertTrue(snap.driving)
        XCTAssertEqual("manual", snap.source)
        XCTAssertEqual(4, snap.photoRow)
    }

    func testCannotConfirmWrongRowOrHoursBeforePickup() throws {
        let track = try tracker()
        XCTAssertFalse(track.confirmBoarded(at(17,22,0),4))
        XCTAssertFalse(track.confirmBoarded(at(17,23,31),2))
        XCTAssertFalse(track.at(at(17,23,33))!.driving)
    }

    func testALateLastPickupDoesNotExpireAtScheduledEnd() throws {
        let track = try tracker()
        _ = track.at(at(17,23,30)) // This instance was already watching the delayed pickup.
        let snap = try XCTUnwrap(track.at(at(18,0,45)))
        XCTAssertNotNil(snap)
        XCTAssertTrue(snap.waiting)
        XCTAssertEqual(3, snap.photoRow)
        XCTAssertNil(track.at(at(18,3,0)))
    }

    func testSelectingStationRowKeepsAutomaticTrainMonitoringAndAwaitingArrival() throws {
        let track = try tracker()
        let now = at(17,23,41)
        XCTAssertTrue(track.selectRow(now, 3))
        let selected = try XCTUnwrap(track.at(now))
        XCTAssertEqual(3, selected.photoRow)
        XCTAssertEqual(4, selected.pickupRow)
        XCTAssertEqual("405", selected.train)
        XCTAssertFalse(selected.driving)
        XCTAssertEqual(434, selected.selection.stop)
        XCTAssertEqual("manual-row", selected.source)
        XCTAssertFalse(track.observe(now+10_000, "405", "Via Júlia", "Via 1", true))
        XCTAssertFalse(track.at(now+11_000)!.driving)
        XCTAssertFalse(track.observe(now+20_000, "405", "Trinitat Nova", "Via 2", true))
        XCTAssertTrue(track.observe(now+31_000, "405", "Trinitat Nova", "Via 2", true))
        let aboard = try XCTUnwrap(track.at(now+32_000))
        XCTAssertTrue(aboard.driving)
        XCTAssertEqual(4, aboard.photoRow)
        XCTAssertEqual(413, aboard.selection.stop)
        XCTAssertEqual("corporate", aboard.source)
    }

    func testTappingDrivingRowMarksPickupWithoutStoppingAutomaticTracking() throws {
        let track = try tracker()
        let now = at(17,23,42)
        XCTAssertTrue(track.selectRow(now, 4))
        let aboard = try XCTUnwrap(track.at(now))
        XCTAssertTrue(aboard.driving)
        XCTAssertEqual(4, aboard.photoRow)
        XCTAssertEqual("405", aboard.train)
        XCTAssertEqual(413, aboard.selection.stop)
        XCTAssertEqual("manual-row", aboard.source)
        let delayed = at(18,0,40)
        XCTAssertEqual(4, track.at(delayed)!.photoRow)
        XCTAssertTrue(track.at(delayed)!.driving)
        XCTAssertFalse(track.observe(delayed, "405", "La Pau", "Via 2", true))
        XCTAssertTrue(track.observe(delayed + 10_000, "405", "La Pau", "Via 2", true))
        XCTAssertEqual(5, track.at(delayed + 11_000)!.photoRow)
    }

    func testManualRowMayReturnToScheduleButNeverAutoBoardOnlyAtClockTime() throws {
        let track = try tracker()
        XCTAssertTrue(track.selectRow(at(17,23,0), 3))
        let afterPickupTime = try XCTUnwrap(track.at(at(17,23,35)))
        XCTAssertEqual(3, afterPickupTime.photoRow)
        XCTAssertTrue(afterPickupTime.waiting)
        XCTAssertEqual("405", afterPickupTime.train)
        XCTAssertFalse(afterPickupTime.driving)
    }

    func testDelayedPickupAllowsSelectingThePreviousStationAfterScheduledStart() throws {
        let track = try tracker()
        let delayed = at(17,23,40) // CON row 4 is already due, train not boarded.
        XCTAssertTrue(track.selectRow(delayed, 3)) // EST immediately before that CON.
        let selected = try XCTUnwrap(track.at(delayed))
        XCTAssertEqual(3, selected.photoRow)
        XCTAssertEqual(4, selected.pickupRow)
        XCTAssertTrue(selected.waiting)
        XCTAssertFalse(selected.driving)
    }

    func testManualPreviousPieceOverridesAClockOnlyResume() throws {
        let plan = try makePlan("2026-11-17", SCHEDULE)
        let track = CorporateDutyTracker(plan)
        let now = at(17,21,50) // inside the first CON row
        track.resumeAt(now) // position seed must not count as boarding evidence
        XCTAssertTrue(track.selectRow(now, 1)) // return to the preceding EST row
        let selected = try XCTUnwrap(track.at(now))
        XCTAssertEqual(1, selected.photoRow)
        XCTAssertFalse(selected.driving)
        XCTAssertTrue(selected.waiting)
    }

    func testAFreshStartDuringTheLastDrivingRowDoesNotAssumeEarlierTrainsWereMissed() throws {
        let track = try tracker()
        let snapshot = try XCTUnwrap(track.at(at(17,23,41)))
        XCTAssertEqual("405", snapshot.train)
        XCTAssertEqual(3, snapshot.photoRow)
        XCTAssertTrue(snapshot.waiting)
    }

    func testAnAlreadyWatchedLatePickupStaysOnItsOriginalStationPastScheduledEnd() throws {
        let track = try tracker()
        let initially = try XCTUnwrap(track.at(at(17,20,21)))
        XCTAssertEqual("414", initially.train)
        XCTAssertEqual("422", initially.from)
        let late = try XCTUnwrap(track.at(at(17,21,45)))
        XCTAssertEqual("414", late.train)
        XCTAssertEqual(1, late.photoRow)
        XCTAssertTrue(late.waiting)
        XCTAssertEqual(422, late.selection.stop)
        // The worker can correct their stage with a single row tap without
        // disabling the eye or changing the original timetable.
        XCTAssertTrue(track.selectRow(at(17,21,46), 3))
        let corrected = try XCTUnwrap(track.at(at(17,21,46)))
        XCTAssertEqual("405", corrected.train)
        XCTAssertEqual(3, corrected.photoRow)
        XCTAssertEqual(434, corrected.selection.stop)
    }

    func testSelectingAnOutOfHoursRowAutomaticallyBecomesPreviewNotRealDuty() throws {
        let track = try tracker()
        XCTAssertFalse(track.selectRow(at(17,20,0), -1))
        XCTAssertFalse(track.selectRow(at(17,20,0), 250))
        XCTAssertTrue(track.selectRow(at(17,20,0), 4))
        XCTAssertTrue(track.isPreviewOnly)
        let snap = try XCTUnwrap(track.at(at(17,20,0)))
        XCTAssertTrue(snap.preview)
        XCTAssertEqual("preview", snap.source)
        XCTAssertEqual(4, snap.photoRow)
        XCTAssertFalse(track.observe(at(17,23,40), "405", "Trinitat Nova", "Via 2", true))
    }

    func testOutOfHoursPreviewAcceptsAnExpiredShiftButDoesNotFakeBoarding() throws {
        let plan = try makePlan("2026-11-17", SCHEDULE)
        let now = at(18, 2, 30)
        XCTAssertNil(CorporateDutyTracker(plan).at(now))
        let preview = CorporateDutyTracker(plan, previewOnly: true)
        let snapshot = try XCTUnwrap(preview.at(now))
        XCTAssertNotNil(snapshot)
        XCTAssertTrue(snapshot.preview)
        XCTAssertEqual("preview", snapshot.source)
        XCTAssertEqual("405", snapshot.train)
        XCTAssertTrue(snapshot.waiting)
        XCTAssertFalse(preview.observe(now, "414", "Trinitat Nova", "Via 2", true))
        XCTAssertFalse(preview.observe(now + 10_000, "414", "Trinitat Nova", "Via 2", true))
        XCTAssertFalse(preview.at(now + 11_000)!.driving)
    }

    func testPreviewAllowsAnyRowToBeSelectedWithoutStoppingCorporateTrainPolling() throws {
        let plan = try makePlan("2026-11-17", SCHEDULE)
        let preview = CorporateDutyTracker(plan, previewOnly: true)
        let now = at(18, 10, 0)
        XCTAssertTrue(preview.selectRow(now, 1))
        XCTAssertEqual(1, preview.at(now)!.photoRow)
        XCTAssertTrue(preview.selectRow(now, 4))
        XCTAssertEqual(4, preview.at(now)!.photoRow)
        XCTAssertTrue(preview.at(now)!.preview)
    }

    func testTransferShowsScheduledDepartureAndDirectionBeforeAndDuringMovement() throws {
        let track = try tracker()
        let start = at(17,18,46)
        for now in [at(17,18,30), start, at(17,19,0)] {
            let selected = track.at(now)!.selection
            XCTAssertEqual(CorporateServicePlan.Kind.transfer, selected.kind)
            XCTAssertFalse(selected.watchesTrain)
            XCTAssertEqual("", selected.train)
            XCTAssertEqual(413, selected.stop)
            XCTAssertEqual(1, selected.via)
            XCTAssertEqual(start, selected.takeoverAt)
        }
        XCTAssertEqual(CorporateServicePlan.Kind.pickup, track.at(at(17,19,6))!.selection.kind)
    }

    func testTerminalTransferIgnoresPrintedDrivingVia() throws {
        let schedule = "1126,1146,CON,413,422,420,1,1;" + "1146,1166,TRA,422,413,,,;1166,1190,CON,413,434,405,1,RET"
        let plan = try makePlan("2026-11-17", schedule)
        XCTAssertTrue(plan.sameTrainTransfer(1))
        XCTAssertFalse(plan.oppositeTransfer(1))
        let track = CorporateDutyTracker(plan)
        XCTAssertTrue(track.selectRow(at(17,19,5), 0))
        XCTAssertTrue(track.selectRow(at(17,19,8), 1))
        XCTAssertEqual("405", track.at(at(17,19,8))!.selection.train)
        XCTAssertEqual(0, track.at(at(17,19,8))!.selection.via)
    }

    func testScheduledPickupDoesNotReplaceAnOngoingTransfer() throws {
        let schedule = "1126,1146,TRA,413,422,,,;1144,1190,CON,422,434,420,1,RET"
        let track = CorporateDutyTracker(try makePlan("2026-11-17", schedule))
        XCTAssertFalse(track.at(at(17,19,5))!.selection.watchesTrain)
        XCTAssertEqual("420", track.at(at(17,19,6))!.train)
    }

    func testPassingTheDestinationOnAnEarlierLapDoesNotEndManualDriving() throws {
        let schedule = "1080,1200,CON,413,413,420,1,RET;1200,1220,EST,413,413,,,"
        let track = CorporateDutyTracker(try makePlan("2026-11-17", schedule))
        let earlierLap = at(17,18,43)
        XCTAssertTrue(track.selectRow(at(17,18,0), 0))
        XCTAssertFalse(track.observe(earlierLap, "420", "La Pau", "Via 2", true))
        XCTAssertFalse(track.observe(earlierLap + 10_000, "420", "La Pau", "Via 2", true))
        XCTAssertTrue(track.at(earlierLap + 11_000)!.driving)
    }

    func testLateCheckpointCanReopenDrivingEvenAfterALaterBoardingWasRecorded() throws {
        let track = try tracker()
        XCTAssertTrue(track.selectRow(at(17,23,30), 4))
        let delayed = at(17,23,42)
        XCTAssertTrue(track.selectRow(delayed, 2))
        let aboard = try XCTUnwrap(track.at(delayed))
        XCTAssertTrue(aboard.driving)
        XCTAssertFalse(aboard.preview)
        XCTAssertEqual("414", aboard.train)
        XCTAssertEqual(2, aboard.photoRow)
        XCTAssertEqual(at(17,21,38), aboard.selection.takeoverAt)
    }

    func testAnOverlappingDrivingPieceHasPriorityOverStationPresence() throws {
        let overlap = "1126,1146,TRA,413,422,,,;" + "1146,1298,EST,422,422,,,;" + "1226,1298,CON,422,434,414,2,RET;" + "1298,1409,EST,434,434,,,;" + "1409,1469,CON,434,413,405,2,RET;" + "1469,1490,EST,413,413,,,"
        let track = CorporateDutyTracker(try makePlan("2026-11-17", overlap))
        let snap = try XCTUnwrap(track.at(at(17,20,30)))
        XCTAssertEqual(CorporateServicePlan.Kind.pickup, snap.selection.kind)
        XCTAssertEqual("414", snap.train)
        XCTAssertEqual(2, snap.pickupRow)
    }

    func testDrivingRemainsActivePastScheduledEndUntilTrainIsConfirmedAtDestination() throws {
        let track = try tracker()
        let pickup = at(17,23,40)
        XCTAssertFalse(track.observe(pickup, "405", "Trinitat Nova", "Via 1", true))
        XCTAssertTrue(track.observe(pickup+10_000, "405", "Trinitat Nova", "Via 1", true))
        let stillDriving = try XCTUnwrap(track.at(at(18,0,35)))
        XCTAssertTrue(stillDriving.driving)
        XCTAssertEqual(413, stillDriving.selection.stop)
        XCTAssertFalse(track.observe(at(18,0,35), "405", "Via Júlia", "Via 2", true))
        XCTAssertFalse(track.observe(at(18,0,40), "405", "Girona", "Via 2", true))
        XCTAssertFalse(track.observe(at(18,0,40)+10_000, "405", "La Pau", "Via 2", true))
        XCTAssertTrue(track.observe(at(18,0,40)+20_000, "405", "La Pau", "Via 2", true))
        let atEndStation = try XCTUnwrap(track.at(at(18,0,41)))
        XCTAssertEqual(CorporateServicePlan.Kind.idle, atEndStation.selection.kind)
        XCTAssertEqual(413, atEndStation.selection.stop)
        XCTAssertEqual(at(18,0,50), atEndStation.selection.takeoverAt)
    }

    func testOnlyExactNormalizedStationMatches() throws {
        XCTAssertTrue(CorporateDutyTracker.sameStation("Trinitat Nova", "Trinitat Nova"))
        XCTAssertTrue(CorporateDutyTracker.sameStation("Via Júlia", "Via Julia"))
        XCTAssertFalse(CorporateDutyTracker.sameStation("Via Júlia", "Trinitat Nova"))
        XCTAssertFalse(CorporateDutyTracker.sameStation("A prop de Trinitat Nova", "Trinitat Nova"))
    }

    func testStablePlanKeyCanBeComparedToWebScheduleString() throws {
        let plan = try makePlan("2026-11-17",SCHEDULE)
        let expected = JavaCompat.hashHex("2026-11-17|" + SCHEDULE)
        XCTAssertEqual(expected,plan.webKey)
    }
}
