package cat.tmbagent.miralincorporatiu;

import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;

/** Executa les classes Android ORIGINALS amb un guió i n'escriu les sortides. */
public final class Paritat {
    static String b(boolean v) { return v ? "1" : "0"; }
    static String sel(CorporateServicePlan.Selection s) {
        return s == null ? "nil" : s.train + "/" + s.stop + "/" + s.via + "/" + b(s.driving) + "/" + s.takeoverAt
            + "/" + s.kind + "/" + s.row + "/" + s.origin + "/" + s.destination + "/" + b(s.watchesTrain());
    }
    static String snap(CorporateDutyTracker.Snapshot s) {
        return s == null ? "nil" : s.photoRow + "|" + s.pickupRow + "|" + b(s.waiting) + "|" + b(s.driving) + "|" + s.train
            + "|" + s.from + "|" + s.plannedStart + "|" + s.source + "|" + b(s.preview) + "|" + sel(s.selection);
    }
    static String notice(CorporateServicePlan.Notice n) {
        return n == null ? "nil" : n.key + "|" + n.title + "|" + n.route + "|" + n.time + "|" + n.body.replace("\n", "\\n") + "|" + b(n.pickup);
    }
    static String train(CorporateTrainSelection.Train t) {
        return t == null ? "nil" : t.id + "|" + t.departure + "|" + t.previousTrainGap + "|" + t.station + "|" + t.track;
    }
    static String track(CorporateBoardParser.Track t) {
        StringBuilder s = new StringBuilder(t.number + b(t.present) + b(t.visible) + "[" + String.join("¦", t.headers) + "]");
        for (List<String> r : t.rows) s.append("{").append(String.join("¦", r)).append("}");
        return s.toString();
    }
    static CorporateBoardParser.Board board(String b64) {
        return CorporateBoardParser.parse(new String(Base64.getDecoder().decode(b64), StandardCharsets.UTF_8));
    }

    public static void main(String[] args) throws Exception {
        CorporateServicePlan plan = null;
        CorporateDutyTracker duty = null;
        CorporateBoardParser.Board board = null, other = null;
        StringBuilder out = new StringBuilder();
        for (String line : Files.readAllLines(Path.of(args[0]))) {
            String[] f = line.split("\t", -1);
            String r;
            try {
                switch (f[0]) {
                    case "C": {
                        long now = Long.parseLong(f[2]), t = OfficialDepartureCountdown.departureEpochMs(f[1], now);
                        r = t + "|" + OfficialDepartureCountdown.display(t, now) + "|" + OfficialDepartureCountdown.displayExact(t, now)
                            + "|" + OfficialDepartureCountdown.clock(t);
                        break;
                    }
                    case "P": {
                        CorporateProjection.Result p = CorporateProjection.project(Long.parseLong(f[1]), Long.parseLong(f[2]), Long.parseLong(f[3]));
                        r = p.timeMs + "|" + p.laps;
                        break;
                    }
                    case "H": board = null; board = board(f[1]);
                        r = board.mdm + "#" + board.footer + "#" + track(board.via1) + "#" + track(board.via2); break;
                    case "HO": other = null; other = board(f[1]); r = "ok"; break;
                    case "F": r = train(CorporateTrainSelection.find(board, f[1])) + "#" + train(CorporateTrainSelection.find(board, f[1], 1))
                        + "#" + train(CorporateTrainSelection.find(board, f[1], 2)); break;
                    case "M": r = b(CorporateBoardParser.exceedsMdm(f[1], f[2])); break;
                    case "S": {
                        plan = null; duty = null;
                        plan = new CorporateServicePlan(f[1], f[2]);
                        StringBuilder s = new StringBuilder(plan.webKey() + "|" + plan.identity());
                        for (int i = 0; i < plan.viewerSegments().size(); i++)
                            s.append("|").append(plan.minuteMillis(plan.viewerSegments().get(i).start)).append(b(plan.sameTrainTransfer(i))).append(b(plan.oppositeTransfer(i)));
                        r = s.toString(); break;
                    }
                    case "T": duty = null; duty = new CorporateDutyTracker(plan, f[1].equals("1")); r = "ok"; break;
                    case "R": duty.resumeAt(Long.parseLong(f[1])); r = "ok"; break;
                    case "A": r = snap(duty.at(Long.parseLong(f[1]))) + "#" + sel(plan.at(Long.parseLong(f[1]))) + "#" + plan.viewerIndex(Long.parseLong(f[1])); break;
                    case "O": r = b(duty.observe(Long.parseLong(f[1]), f[2], f[3], f[4], f[5].equals("1"), Long.parseLong(f[6]))); break;
                    case "K": r = b(duty.selectRow(Long.parseLong(f[1]), Integer.parseInt(f[2]))) + b(duty.isPreviewOnly()); break;
                    case "B": r = b(duty.confirmBoarded(Long.parseLong(f[1]), Integer.parseInt(f[2]))); break;
                    case "N": {
                        StringBuilder s = new StringBuilder();
                        for (CorporateServicePlan.Notice n : plan.noticesAt(Long.parseLong(f[1]), Integer.parseInt(f[2]))) s.append(notice(n)).append(";");
                        r = s.toString(); break;
                    }
                    case "L": {
                        long now = Long.parseLong(f[1]), received = Long.parseLong(f[2]), dep = Long.parseLong(f[3]);
                        int margin = Integer.parseInt(f[4]);
                        CorporateDutyTracker.Snapshot s = duty.at(now);
                        CorporateTrainSelection.Train t = new CorporateTrainSelection.Train(f[5], "", "", "La Pau", "Via 1");
                        StringBuilder x = new StringBuilder(notice(ServiceAlertPolicy.liveTrainNotice(plan, s, t, received, dep, now, margin))
                            + "#" + notice(ServiceAlertPolicy.liveTrainNotice(plan, s, t, received, dep, now, margin, false))
                            + "#" + b(ServiceAlertPolicy.inAlertWindow(dep, now, margin)) + b(ServiceAlertPolicy.shouldRearm(dep, now, margin))
                            + b(ServiceAlertPolicy.liveNoticeExpired(dep, now)));
                        for (int i = 0; i < 6; i++) for (String k : new String[]{"transfer-", "live-train-", "live-connection-"})
                            x.append(b(ServiceAlertPolicy.isRelevant(k + i, now, true, plan, s)));
                        r = x.toString(); break;
                    }
                    case "X": {
                        if (board == null || other == null) throw new NullPointerException();
                        StringBuilder s = new StringBuilder();
                        for (ConnectionOptions.Option o : ConnectionOptions.calculate(board, other, f[1], Integer.parseInt(f[2]),
                            Integer.parseInt(f[3]), Long.parseLong(f[4]), Long.parseLong(f[5])))
                            s.append(o.train + "/" + o.departure + "/" + o.passage + "/" + o.margin + "/" + o.previousTrainGap + ";");
                        r = s.toString(); break;
                    }
                    default: r = "?";
                }
            } catch (IllegalArgumentException e) { r = "ERR " + e.getMessage(); }
            catch (NullPointerException e) { r = "NUL"; }
            out.append(f[0]).append("\t").append(r).append("\n");
        }
        Files.writeString(Path.of(args[1]), out.toString());
    }
}
