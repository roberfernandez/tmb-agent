package cat.tmbagent.miralincorporatiu;

/** Pure alert rules shared by the service and regression tests. */
final class ServiceAlertPolicy {
    static final String TAG_PREFIX = "service-";
    static final int NOTIFICATION_ID = 9414;
    private static final long FRESH_MS = 60_000L;
    private static final long PASS_GRACE_MS = 60_000L;

    private ServiceAlertPolicy() {}

    // A02: only the ten-second polling tolerance, never a late catch-up.
    static boolean inAlertWindow(long eventAt, long now, int marginMinutes) {
        long remaining = eventAt - now;
        long margin = Math.max(1, Math.min(120, marginMinutes)) * 60_000L;
        return remaining <= margin && remaining >= margin - 10_000L;
    }

    static boolean shouldRearm(long eventAt, long now, int marginMinutes) {
        return eventAt - now > Math.max(1, Math.min(120, marginMinutes)) * 60_000L + 10_000L;
    }

    static CorporateServicePlan.Notice liveTrainNotice(CorporateServicePlan plan,
            CorporateDutyTracker.Snapshot snapshot, CorporateTrainSelection.Train liveTrain,
            long receivedAt, long departureAt, long now, int marginMinutes) {
        return liveTrainNotice(plan, snapshot, liveTrain, receivedAt, departureAt, now, marginMinutes, true);
    }

    static CorporateServicePlan.Notice liveTrainNotice(CorporateServicePlan plan,
            CorporateDutyTracker.Snapshot snapshot, CorporateTrainSelection.Train liveTrain,
            long receivedAt, long departureAt, long now, int marginMinutes, boolean requireWindow) {
        if (plan == null || snapshot == null || liveTrain == null || !snapshot.waiting
            || snapshot.driving || snapshot.selection == null || snapshot.preview
            || "transfer-aboard".equals(snapshot.source)) return null;
        int kind = snapshot.selection.kind;
        if (kind != CorporateServicePlan.Selection.PICKUP
            && kind != CorporateServicePlan.Selection.TRANSFER_PICKUP) return null;
        if (departureAt < plan.minuteMillis(plan.viewerSegments().get(0).start)) return null;
        if (receivedAt <= 0 || now - receivedAt > FRESH_MS || departureAt <= 0) return null;
        // The same train passes the boarding platform repeatedly. Only alert
        // for the live passage corresponding to the upcoming duty, not a prior lap.
        CorporateProjection.Result plannedPassage = CorporateProjection.project(
            departureAt, now, snapshot.selection.takeoverAt);
        if (plannedPassage.timeMs != departureAt || plannedPassage.laps != 0) return null;
        long margin = Math.max(1, Math.min(120, marginMinutes)) * 60_000L;
        if (requireWindow && !inAlertWindow(departureAt, now, marginMinutes)) return null;
        if (liveNoticeExpired(departureAt, now)) return null;
        int row = snapshot.pickupRow;
        if (row < 0 || row >= plan.viewerSegments().size()) return null;
        CorporateServicePlan.Segment driving = plan.viewerSegments().get(row);
        if (!driving.driving() || !driving.train.equals(snapshot.train)) return null;

        String origin = CorporateServicePlan.stationName(driving.from);
        String destination = CorporateServicePlan.stationName(driving.to);
        boolean transferPickup = kind == CorporateServicePlan.Selection.TRANSFER_PICKUP;
        // For a same-train transfer, the actionable boarding station is the
        // station where the worker is waiting, not the station where the
        // driving piece starts. The live train must therefore be located at
        // the transfer origin (the selection origin), so the alert fires before
        // boarding and not again on arrival at the driving station.
        String boardingStation = transferPickup
            ? CorporateServicePlan.stationName(Integer.toString(snapshot.selection.origin))
            : origin;
        // The board's Hora is the forecast at the queried stop/platform.
        // Estació and Via in the train row describe its current position.
        // The caller supplies departureAt only for the matching platform board.
        if (!CorporateTrainSelection.canonicalId(liveTrain.id)
            .equals(CorporateTrainSelection.canonicalId(snapshot.train))) return null;
        String route = transferPickup ? boardingStation + " → " + origin
            : origin + (snapshot.selection.via > 0 ? " · Via " + snapshot.selection.via : "");
        String time = OfficialDepartureCountdown.clock(departureAt);
        String details = "Previsió de Miralín corporatiu " + time;
        return new CorporateServicePlan.Notice(liveTrainKey(row), "TREN " + snapshot.train,
            route, time, details, true);
    }

    static boolean liveNoticeExpired(long passageAt, long now) {
        return passageAt <= 0 || now >= passageAt + PASS_GRACE_MS;
    }

    static String liveTrainKey(int row) { return "live-train-" + row; }

    static String connectionKey(int row) { return "live-connection-" + row; }

    static String tag(String planIdentity, String key) {
        return TAG_PREFIX + planIdentity + "-" + key;
    }

    static String keyFromTag(String planIdentity, String tag) {
        String prefix = TAG_PREFIX + planIdentity + "-";
        return tag != null && tag.startsWith(prefix) ? tag.substring(prefix.length()) : null;
    }

    static boolean isRelevant(String key, long now, boolean alertsEnabled,
            CorporateServicePlan plan, CorporateDutyTracker.Snapshot snapshot) {
        if (!alertsEnabled || plan == null || key == null || snapshot == null || snapshot.driving) return false;
        if (key.startsWith("transfer-")) {
            int row = suffix(key, "transfer-");
            if (row < 0 || row >= plan.viewerSegments().size()) return false;
            CorporateServicePlan.Segment segment = plan.viewerSegments().get(row);
            return "TRA".equals(segment.type) && now < plan.minuteMillis(segment.end)
                && snapshot != null && snapshot.selection != null && snapshot.selection.kind == CorporateServicePlan.Selection.TRANSFER
                && snapshot.selection.row == row;
        }
        if (key.startsWith("live-train-")) {
            int row = suffix(key, "live-train-");
            return snapshot != null && snapshot.waiting && !snapshot.driving
                && snapshot.pickupRow == row
                && !"transfer-aboard".equals(snapshot.source);
        }
        if (key.startsWith("live-connection-")) {
            int row = suffix(key, "live-connection-");
            return snapshot != null && snapshot.waiting && !snapshot.driving
                && snapshot.pickupRow == row;
        }
        return false;
    }

    private static int suffix(String key, String prefix) {
        try { return Integer.parseInt(key.substring(prefix.length())); }
        catch (RuntimeException ignored) { return -1; }
    }
}
