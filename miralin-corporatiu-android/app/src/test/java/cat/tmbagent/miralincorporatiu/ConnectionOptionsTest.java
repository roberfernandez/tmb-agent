package cat.tmbagent.miralincorporatiu;

import org.junit.Test;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import static org.junit.Assert.*;

public class ConnectionOptionsTest {
    private static CorporateBoardParser.Track track(int via, String... pairs) {
        List<List<String>> rows = new ArrayList<>();
        for (int i = 0; i < pairs.length; i += 2)
            rows.add(Arrays.asList(pairs[i], pairs[i+1], "", ""));
        return new CorporateBoardParser.Track(via, true, Collections.emptyList(), rows);
    }

    @Test public void usesAllCatchableDeparturesInBothDirections() {
        long now = Instant.parse("2026-11-22T20:00:00Z").toEpochMilli();
        for (int via : new int[]{1, 2}) {
            CorporateBoardParser.Track departures = track(via, "408","21:01","409","21:04",
                "M10","21:08","411","21:12","412","21:15","413","21:17");
            departures.rows.get(3).set(2, "05:36");
            CorporateBoardParser.Track arrivals = track(via, "408","21:16","409","21:18",
                "410","21:24","411","21:25","412","21:30");
            CorporateBoardParser.Track opposite = track(3-via, "407","21:30","413","21:25");
            CorporateBoardParser.Board origin = new CorporateBoardParser.Board(
                via == 1 ? departures : opposite, via == 1 ? opposite : departures);
            CorporateBoardParser.Board destination = new CorporateBoardParser.Board(
                via == 1 ? arrivals : opposite, via == 1 ? opposite : arrivals);
            long deadline = now + 30 * 60_000;
            List<ConnectionOptions.Option> options = ConnectionOptions.calculate(origin, destination,
                "407", 417, via, deadline, now);
            assertEquals(4, options.size());
            assertEquals("408", options.get(0).train);
            assertEquals("409", options.get(1).train);
            assertEquals("410", options.get(2).train);
            assertEquals(6 * 60_000, options.get(2).margin);
            assertEquals(" · Marge de 6 min", options.get(2).marginSuffix());
            assertEquals("411", options.get(3).train);
            assertEquals("05:36", options.get(3).previousTrainGap);
            assertEquals(5 * 60_000, options.get(3).margin);
            assertEquals(now + 12 * 60_000, options.get(3).departure);
            assertTrue(ConnectionOptions.calculate(origin, destination, "407", 417, via, deadline,
                now + 13 * 60_000).isEmpty());
            assertTrue(ConnectionOptions.calculate(origin, destination, "407", 417, via,
                deadline + CorporateProjection.LAP_MS, now).isEmpty());
        }
    }

    @Test public void sameTrainOutboundCanConnectToItsReturnButFourMinutesIsTooShort() {
        long now = Instant.parse("2026-12-28T20:54:00Z").toEpochMilli();
        CorporateBoardParser.Board origin = new CorporateBoardParser.Board(
            track(1), track(2, "408","22:29","409","22:33"));
        CorporateBoardParser.Track outbound = track(2, "408","22:46","409","22:50");
        long planned = now + 76 * 60_000L;
        CorporateBoardParser.Board destination = new CorporateBoardParser.Board(
            track(1, "408","22:54"), outbound);
        List<ConnectionOptions.Option> options = ConnectionOptions.calculate(
            origin, destination, "408", 423, 2, planned, now);
        assertEquals(1, options.size());
        assertEquals("408", options.get(0).train);
        assertEquals(8 * 60_000L, options.get(0).margin);
        assertEquals("", options.get(0).marginSuffix());
        destination.via1.rows.get(0).set(1, "22:55");
        options = ConnectionOptions.calculate(origin, destination, "408", 423, 2, planned, now);
        assertEquals(2, options.size());
        assertEquals("409", options.get(1).train);
        assertEquals(" · Marge de 5 min", options.get(1).marginSuffix());
        destination.via1.rows.get(0).set(1, "22:51");
        options = ConnectionOptions.calculate(origin, destination, "408", 423, 2, planned, now);
        assertEquals(5 * 60_000L, options.get(0).margin);
        assertEquals("", options.get(0).marginSuffix());
        destination.via1.rows.get(0).set(1, "22:50");
        options = ConnectionOptions.calculate(origin, destination, "408", 423, 2, planned, now);
        assertEquals(1, options.size());
        assertEquals("408", options.get(0).train);
        assertEquals(4 * 60_000L, options.get(0).margin);
        destination.via1.rows.get(0).set(1, "22:46");
        assertTrue(ConnectionOptions.calculate(origin, destination, "408", 423, 2, planned, now).isEmpty());
    }

    @Test public void terminalHeadingsDoNotChangeTheTransferDirection() {
        long now = Instant.parse("2026-12-14T18:20:00Z").toEpochMilli();
        for (int via : new int[]{1, 2}) {
            int terminal = via == 1 ? 413 : 434;
            CorporateBoardParser.Track published = track(3-via, "415","19:24","416","19:27","417","19:31");
            CorporateBoardParser.Track hidden = track(via, "415","19:22");
            hidden.visible = false;
            CorporateBoardParser.Board origin = new CorporateBoardParser.Board(
                via == 1 ? hidden : published, via == 1 ? published : hidden);
            CorporateBoardParser.Track arrivals = track(via, "415","19:32","416","19:33","417","19:38");
            CorporateBoardParser.Track relay = track(3-via, "420","19:38");
            CorporateBoardParser.Board destination = new CorporateBoardParser.Board(
                via == 1 ? arrivals : relay, via == 1 ? relay : arrivals);
            long planned = now + 17 * 60_000L;
            List<ConnectionOptions.Option> options = ConnectionOptions.calculate(
                origin, destination, "420", terminal, via, planned, now);
            assertEquals(2, options.size());
            assertEquals("415", options.get(0).train);
            assertEquals(now + 4 * 60_000L, options.get(0).departure);
            assertEquals(now + 12 * 60_000L, options.get(0).passage);
            assertEquals(6 * 60_000L, options.get(0).margin);
            assertEquals(5 * 60_000L, options.get(1).margin);
            hidden.visible = true;
            assertEquals(1, ConnectionOptions.calculate(origin, destination, "420",
                terminal, via, planned, now).size());
        }
    }

    @Test public void manualTransferStillChecksTheOppositePlatform() {
        CorporateServicePlan plan = new CorporateServicePlan("2026-12-14",
            "1126,1158,EST,413,413,,,;1158,1177,TRA,413,417,,,;1177,1286,CON,417,413,420,2,RET");
        CorporateDutyTracker duty = new CorporateDutyTracker(plan);
        long now = plan.minuteMillis(1160);
        duty.selectRow(now, 1);
        CorporateDutyTracker.Snapshot snapshot = duty.at(now);
        assertEquals(1, snapshot.photoRow);
        assertEquals(CorporateServicePlan.Selection.CONNECTION, snapshot.selection.kind);
        assertEquals(1, snapshot.selection.via);
        assertEquals(417, snapshot.selection.destination);
        assertEquals("420", snapshot.selection.train);
    }

    @Test public void pendingConnectionShowsPrintedTimesAndOppositeRelay() {
        CorporateServicePlan plan = new CorporateServicePlan("2026-12-28",
            "1196,1360,EST,423,423,,,;1360,1390,TRA,423,414,,,;1390,1485,CON,414,413,408,1,RET");
        CorporateDutyTracker duty = new CorporateDutyTracker(plan);
        CorporateServicePlan.Selection selection = duty.at(plan.minuteMillis(1259)).selection;
        assertEquals(CorporateServicePlan.Selection.CONNECTION, selection.kind);
        assertEquals("Trasllat a Besòs · 22:40 · segons servei", plan.scheduledTransfer(selection.row));
        assertEquals("Relleu 408 · V1 · 23:10", plan.scheduledRelay(selection.row));
        assertEquals("", plan.scheduledRelay(-1));
        long now = plan.minuteMillis(1259);
        long transfer = plan.pendingTransferStart(selection.row, now);
        assertEquals("1h41", OfficialDepartureCountdown.displayExact(transfer, now));
        assertEquals("22:40", OfficialDepartureCountdown.clock(transfer));
        assertEquals(-1L, plan.pendingTransferStart(selection.row, transfer));
        assertEquals(-1L, plan.pendingTransferStart(0, now));
    }

    @Test public void stationBeforeAnOppositeTrackRelayPollsBothStops() {
        CorporateServicePlan plan = new CorporateServicePlan("2026-11-22",
            "1200,1260,EST,413,413,,,;1260,1290,TRA,413,428,,,;1290,1340,CON,428,413,407,2,RET");
        CorporateDutyTracker duty = new CorporateDutyTracker(plan);
        CorporateDutyTracker.Snapshot snapshot = duty.at(plan.minuteMillis(1250));
        assertEquals(0, snapshot.photoRow);
        assertEquals(CorporateServicePlan.Selection.CONNECTION, snapshot.selection.kind);
        assertTrue(snapshot.selection.watchesTrain());
        assertEquals(413, snapshot.selection.origin);
        assertEquals(428, snapshot.selection.destination);
        assertEquals("407", snapshot.selection.train);
    }
}
