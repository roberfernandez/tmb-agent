package cat.tmbagent.miralincorporatiu;

import org.junit.Test;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import static org.junit.Assert.*;

public final class ServiceAlertPolicyTest {
    private static final String SCHEDULE =
        "1126,1146,EST,413,413,,,;" +
        "1146,1156,TRA,413,417,,,;" +
        "1156,1320,CON,417,413,413,1,2;" +
        "1320,1490,EST,413,413,,,";

    private static long at(int day, int hour, int minute) {
        return ZonedDateTime.of(2026, 11, day, hour, minute, 0, 0,
            ZoneId.of("Europe/Madrid")).toInstant().toEpochMilli();
    }

    @Test public void livePickupUsesTheCurrentCorporatePredictionInsteadOfServiceTime() {
        CorporateServicePlan plan = new CorporateServicePlan("2026-11-25", SCHEDULE);
        CorporateDutyTracker tracker = new CorporateDutyTracker(plan);
        long now = at(25, 19, 20);
        CorporateDutyTracker.Snapshot waiting = tracker.at(now);
        CorporateTrainSelection.Train live = new CorporateTrainSelection.Train(
            "413", "19:28", "05:10", "La Pau", "Via 1");

        CorporateServicePlan.Notice notice = ServiceAlertPolicy.liveTrainNotice(
            plan, waiting, live, now, at(25, 19, 28), now, 8);
        assertNotNull(notice);
        assertEquals("live-train-2", notice.key);
        assertEquals("19:28", notice.time);
        assertTrue(notice.body.contains("Miralín corporatiu"));
        assertEquals("La Pau → Selva de Mar", notice.route);

        assertNull(ServiceAlertPolicy.liveTrainNotice(
            plan, waiting, live, now, at(25, 19, 40), now, 10));
    }

    @Test public void forecastAlertsWhileTrainIsStillApproaching() {
        CorporateServicePlan plan = new CorporateServicePlan("2026-11-25", SCHEDULE);
        CorporateDutyTracker tracker = new CorporateDutyTracker(plan);
        long now = at(25, 19, 20);
        CorporateDutyTracker.Snapshot waiting = tracker.at(now);
        CorporateTrainSelection.Train live = new CorporateTrainSelection.Train(
            "413", "19:28", "05:10", "Jaume I", "Via 1");

        assertNotNull(ServiceAlertPolicy.liveTrainNotice(
            plan, waiting, live, now, at(25, 19, 28), now, 8));
        assertNull(ServiceAlertPolicy.liveTrainNotice(
            plan, waiting, live, now, -1, now, 10));
        assertNull(ServiceAlertPolicy.liveTrainNotice(
            plan, waiting, live, now, at(25, 19, 28), now, 5));
        assertNull(ServiceAlertPolicy.liveTrainNotice(
            plan, waiting, live, now - 61_000, at(25, 19, 28), now, 8));
    }

    @Test public void trainAlertExpiresAsSoonAsBoardingIsConfirmed() {
        CorporateServicePlan plan = new CorporateServicePlan("2026-11-25", SCHEDULE);
        CorporateDutyTracker tracker = new CorporateDutyTracker(plan);
        long waitingAt = at(25, 19, 20);
        CorporateDutyTracker.Snapshot waiting = tracker.at(waitingAt);
        assertTrue(ServiceAlertPolicy.isRelevant("live-train-2", waitingAt,
            true, plan, waiting));

        assertTrue(tracker.selectRow(at(25, 19, 24), 2));
        CorporateDutyTracker.Snapshot driving = tracker.at(at(25, 19, 25));
        assertTrue(driving.driving);
        assertFalse(ServiceAlertPolicy.isRelevant("live-train-2", at(25, 19, 25),
            true, plan, driving));
    }

    @Test public void scheduledTransferAlertExpiresAtTheEndOfItsPiece() {
        CorporateServicePlan plan = new CorporateServicePlan("2026-11-25",
            "1126,1146,EST,413,413,,,;1146,1156,TRA,413,417,,,;1156,1166,EST,417,417,,,;1166,1320,CON,417,413,413,1,2");
        CorporateDutyTracker tracker = new CorporateDutyTracker(plan);
        assertTrue(ServiceAlertPolicy.isRelevant("transfer-1", at(25, 19, 10),
            true, plan, tracker.at(at(25, 19, 10))));
        assertFalse(ServiceAlertPolicy.isRelevant("transfer-1", at(25, 19, 16),
            true, plan, tracker.at(at(25, 19, 16))));
        assertFalse(ServiceAlertPolicy.isRelevant("transfer-1", at(25, 19, 10),
            false, plan, tracker.at(at(25, 19, 10))));
    }

    @Test public void rearmOnlyAfterActualExcursionBeyondTolerance() {
        long now = at(25,19,20);
        assertFalse(ServiceAlertPolicy.shouldRearm(now + 300_000, now, 5));
        assertFalse(ServiceAlertPolicy.shouldRearm(now + 310_000, now, 5));
        assertTrue(ServiceAlertPolicy.shouldRearm(now + 310_001, now, 5));
    }

    @Test public void strictWindowAppliesToEveryConfiguredMargin() {
        long event = at(25, 19, 28);
        for (int margin : new int[]{1, 5, 10, 120}) {
            long threshold = event - margin * 60_000L;
            assertFalse(ServiceAlertPolicy.inAlertWindow(event, threshold - 1, margin));
            assertTrue(ServiceAlertPolicy.inAlertWindow(event, threshold, margin));
            assertTrue(ServiceAlertPolicy.inAlertWindow(event, threshold + 10_000, margin));
            assertFalse(ServiceAlertPolicy.inAlertWindow(event, threshold + 10_001, margin));
            assertFalse(ServiceAlertPolicy.inAlertWindow(event, event, margin));
        }
    }

    @Test public void notificationTagCannotLeakIntoANewServicePlan() {
        String tag = ServiceAlertPolicy.tag("oldplan", "live-train-2");
        assertEquals("live-train-2", ServiceAlertPolicy.keyFromTag("oldplan", tag));
        assertNull(ServiceAlertPolicy.keyFromTag("newplan", tag));
    }
    @Test public void earlyLapDoesNotAlertButUpcomingBoardingPassageDoes() {
        // Synthetic service with a long station duty and a same-train transfer
        // across midnight. The live train can pass the boarding station earlier.
        CorporateServicePlan plan = new CorporateServicePlan("2026-11-25",
            "1230,1455,EST,423,423,,,;1455,1470,TRA,423,413,,,;1470,1547,CON,413,413,407,2,2;");
        CorporateDutyTracker tracker = new CorporateDutyTracker(plan);
        long early = at(25, 20, 50);
        CorporateTrainSelection.Train first = new CorporateTrainSelection.Train(
            "407", "20:53", "05:10", "Jaume I", "Via 2");
        assertNull(ServiceAlertPolicy.liveTrainNotice(plan, tracker.at(early),
            first, early, at(25, 20, 53), early, 5));
        long later = at(26, 0, 12);
        CorporateTrainSelection.Train boarding = new CorporateTrainSelection.Train(
            "407", "00:17", "05:10", "Bogatell", "Via 1");
        CorporateServicePlan.Notice notice = ServiceAlertPolicy.liveTrainNotice(
            plan, tracker.at(later), boarding, later, at(26, 0, 17), later, 5);
        assertNotNull(notice);
        assertEquals("00:17", notice.time);
        assertEquals("Jaume I → La Pau", notice.route);
        assertFalse(ServiceAlertPolicy.liveNoticeExpired(at(26, 0, 17), at(26, 0, 17)));
        assertTrue(ServiceAlertPolicy.liveNoticeExpired(at(26, 0, 17), at(26, 0, 18)));
    }
}
