package cat.tmbagent.miralincorporatiu;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/** Match published departures of the same train at both stations. */
final class ConnectionOptions {
    private static final long MIN_TRANSFER_MS = 5 * 60_000L;

    static final class Option {
        final String train, previousTrainGap;
        final long departure, passage, margin;
        final boolean sameTrain;

        String marginSuffix() {
            if (sameTrain) return "";
            return " · Marge de " + margin / 60_000L + " min";
        }

        Option(String train, long departure, long passage, long margin, String previousTrainGap, boolean sameTrain) {
            this.sameTrain = sameTrain;
            this.train = train;
            this.departure = departure;
            this.passage = passage;
            this.margin = margin;
            this.previousTrainGap = previousTrainGap;
        }
    }

    static List<Option> calculate(CorporateBoardParser.Board origin, CorporateBoardParser.Board destination,
                                  String relay, int originStop, int via, long plannedRelay, long now) {
        List<Option> options = new ArrayList<>();
        CorporateTrainSelection.Train handover = CorporateTrainSelection.find(destination, relay, 3 - via);
        if (handover == null) return options;
        long deadline = OfficialDepartureCountdown.departureEpochMs(handover.departure, now);
        if (deadline <= now || CorporateProjection.project(deadline, now, plannedRelay).laps != 0)
            return options;
        // The intermediate stop fixes the direction even when a terminal
        // publishes its only departures under the opposite heading.
        CorporateBoardParser.Track platform = via == 1 ? destination.via1 : destination.via2;
        if (platform == null || !platform.present || !platform.visible) return options;
        String relayId = CorporateTrainSelection.canonicalId(relay);
        Set<String> seen = new HashSet<>();
        for (List<String> cells : platform.rows) {
            if (cells.size() < 4) continue;
            String id = CorporateTrainSelection.canonicalId(cells.get(0).trim().toUpperCase(Locale.ROOT));
            if (!CorporateServicePlan.validTrain(id) || !seen.add(id)) continue;
            CorporateTrainSelection.Train start = CorporateServicePlan.terminal(originStop)
                ? terminalDeparture(origin, id) : CorporateTrainSelection.find(origin, id, via);
            CorporateTrainSelection.Train end = CorporateTrainSelection.find(destination, id, via);
            if (start == null || end == null) continue;
            long departure = OfficialDepartureCountdown.departureEpochMs(start.departure, now);
            long passage = OfficialDepartureCountdown.departureEpochMs(end.departure, now);
            // The same train can return on the opposite track after turning back.
            boolean staysOnBoard = id.equals(relayId);
            if (departure > now && passage > departure && passage < deadline
                    && (staysOnBoard || deadline - passage >= MIN_TRANSFER_MS))
                options.add(new Option(id, departure, passage, deadline - passage, start.previousTrainGap, staysOnBoard));
        }
        options.sort(Comparator.comparingLong(option -> option.departure));
        return options;
    }

    private static CorporateTrainSelection.Train terminalDeparture(CorporateBoardParser.Board board, String id) {
        CorporateTrainSelection.Train first = board.via1 != null && board.via1.visible
            ? CorporateTrainSelection.find(board, id, 1) : null;
        CorporateTrainSelection.Train second = board.via2 != null && board.via2.visible
            ? CorporateTrainSelection.find(board, id, 2) : null;
        if (first == null) return second;
        if (second == null || first.departure.equals(second.departure)) return first;
        return null;
    }
}
