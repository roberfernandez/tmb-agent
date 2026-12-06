package cat.tmbagent.miralincorporatiu;

/**
 * Projects a train's official SORTIDA at the selected station by whole L4 laps.
 * The corporate time is live; 77 minutes per remaining lap is a planning estimate,
 * never a measured arrival time. Manual following uses the unmodified official time.
 */
final class CorporateProjection {
    static final long LAP_MS = 77L * 60_000L;
    private CorporateProjection() {}

    static final class Result {
        final long timeMs;
        final int laps;
        Result(long timeMs, int laps) {
            this.timeMs = timeMs;
            this.laps = laps;
        }
    }

    /**
     * Pick the next whole-lap passage closest to the actual upcoming duty time.
     * Ignore already-passed passages. Keeps reacting to delays in official SORTIDA,
     * instead of anchoring future laps to a fixed timetable.
     */
    static Result project(long officialDepartureMs, long nowMs, long takeoverMs) {
        if (officialDepartureMs < 0) return new Result(-1, 0);
        if (takeoverMs <= 0) return new Result(officialDepartureMs, 0);
        long bestTime = -1, bestDistance = Long.MAX_VALUE;
        int bestLaps = 0;
        long nearest = Math.max(0, Math.round((takeoverMs - officialDepartureMs) / (double)LAP_MS));
        long firstFuture = Math.max(0, (nowMs - 60_000L - officialDepartureMs + LAP_MS - 1) / LAP_MS);
        int center = (int)Math.min(Integer.MAX_VALUE - 1, Math.max(nearest, firstFuture));
        for (int laps = Math.max(0, center - 1); laps <= center + 1; laps++) {
            long candidate = officialDepartureMs + laps * LAP_MS;
            if (candidate < nowMs - 60_000L) continue;
            long distance = Math.abs(candidate - takeoverMs);
            // Equal distances favor the earlier passage, not an invented later one.
            if (distance < bestDistance) {
                bestDistance = distance;
                bestTime = candidate;
                bestLaps = laps;
            }
        }
        return new Result(bestTime, bestLaps);
    }
}
