package cat.tmbagent.miralincorporatiu;

import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.os.Handler;
import java.io.*;
import java.lang.reflect.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;

/** Executa CorporateEyeService.java original amb Android simulat i rellotge virtual. */
public final class ParitatMotor {
    static final Map<String, String> html = new HashMap<>();
    static final Map<String, CorporateBoardParser.Board> parsed = new HashMap<>();
    static final ArrayDeque<String[]> reads = new ArrayDeque<>();
    static CorporateEyeService service;
    static Method notifyM, renderM; static Field pollF, dutyF, kindF;

    static CorporateBoardParser.Board fetch(int stop) throws IOException {
        String[] f = reads.poll();
        if (f == null || Long.parseLong(f[1]) != Handler.now || Integer.parseInt(f[2]) != stop)
            throw new Error("CONSULTA DIVERGENT a " + Handler.now + " parada " + stop + ", Swift: " + Arrays.toString(f));
        if (f[3].equals("denied")) throw new CorporateMiralinClient.AccessDenied();
        if (f[3].equals("offline")) throw new IOException("sense xarxa");
        return parsed.computeIfAbsent(f[3], k -> CorporateBoardParser.parse(
            new String(Base64.getDecoder().decode(html.get(k)), StandardCharsets.UTF_8)));
    }
    static void start(Intent i) {
        if (service == null) { service = new CorporateEyeService(); service.onCreate(); }
        service.onStartCommand(i, 0, 0);
    }
    static void action(String[] f) {
        Context ctx = new Context();
        switch (f[2]) {
            case "service": start(new Intent().put("mode", "service").put("serviceDate", f[3]).put("schedule", f[4]).put("previewMode", f[5].equals("1"))); break;
            case "manual": start(new Intent().put("mode", "manual").put("train", f[3]).put("stop", Integer.parseInt(f[4])).put("targetVia", Integer.parseInt(f[5]))); break;
            case "row": if (service != null) service.onStartCommand(new Intent("SELECT_SERVICE_ROW").put("pickupRow", Integer.parseInt(f[3])).put("planKey", f[4]), 0, 0); break;
            case "stop": if (service != null) service.onStartCommand(new Intent("STOP"), 0, 0); break;
            case "alerts":
                ctx.getSharedPreferences("", 0).edit().putBoolean("enabled", f[3].equals("1")).putInt("margin", Integer.parseInt(f[4])).apply();
                if (service != null) service.onStartCommand(new Intent("UPDATE_ALERTS"), 0, 0); break;
            case "dismiss": NotificationManager.I.shown.clear(); break;
        }
    }
    static void drain() throws Exception {
        // Si la consulta ja tocava, va abans del tic de pantalla: el mateix ordre que a l'arnés Swift.
        if (service != null) {
            Object poll = pollF.get(service);
            Handler.Item first = Handler.Q.stream().filter(i -> i.r() == poll && i.at() <= Handler.now).findFirst().orElse(null);
            if (first != null) { Handler.Q.remove(first); first.r().run(); }
        }
        for (Handler.Item i; (i = Handler.next()) != null; ) {
            Handler.Q.remove(i); i.r().run();
            if (service != null && service.dead) { service = null; Handler.Q.clear(); }
        }
    }
    static String line() throws Exception {
        NotificationManager m = NotificationManager.I;
        String text = "aturat";
        if (service != null) {
            notifyM.invoke(service); renderM.invoke(service);
            CorporateDutyTracker d = (CorporateDutyTracker) dutyF.get(service);
            CorporateDutyTracker.Snapshot s = d == null ? null : d.at(Handler.now);
            // En un enllaç, render() surt abans d'actualitzar el codi d'estació i hi queda el del
            // dibuix anterior: depèn de l'historial i no és cap regla. És l'única exclusió.
            if (kindF.getInt(service) == CorporateServicePlan.Selection.CONNECTION) TrainEyeView.waiting = "";
            String duty = s == null ? "" : s.photoRow + "," + s.pickupRow + "," + s.waiting + "," + s.preview + "," + s.source;
            text = String.join("¦", CorporateEyeService.nativeMode(), m.ongoing.title, m.ongoing.text, m.ongoing.big, TrainEyeView.train, TrainEyeView.station,
                TrainEyeView.track, TrainEyeView.countdown, TrainEyeView.label, TrainEyeView.clock, TrainEyeView.headway, "" + TrainEyeView.twice,
                "" + TrainEyeView.laps, TrainEyeView.waiting, duty);
        }
        List<String> shown = new ArrayList<>();
        m.shown.forEach((k, n) -> shown.add(String.join("¦", k, n.title, n.text, n.big, "" + n.extras.getLong("local.alertPassageAt", -1))));
        Collections.sort(shown);
        String r = text + "\t" + String.join("‖", shown) + "\t" + String.join(",", m.log);
        m.log.clear();
        return r.replace("\n", "\\n");
    }
    public static void main(String[] a) throws Exception {
        Class<?> c = CorporateEyeService.class;
        notifyM = c.getDeclaredMethod("startForegroundNotification"); renderM = c.getDeclaredMethod("render");
        pollF = c.getDeclaredField("poll"); dutyF = c.getDeclaredField("duty"); kindF = c.getDeclaredField("selectionKind");
        for (AccessibleObject o : new AccessibleObject[]{notifyM, renderM, pollF, dutyF, kindF}) o.setAccessible(true);
        List<String[]> lines = new ArrayList<>();
        for (String l : Files.readAllLines(Path.of(a[0]))) {
            String[] f = l.split("\t", -1);
            if (f[0].equals("H")) html.put(f[1], f[2]); else lines.add(f);
        }
        try (PrintWriter out = new PrintWriter(new OutputStreamWriter(new FileOutputStream(a[1]), StandardCharsets.UTF_8))) {
            for (int i = 0; i < lines.size(); ) {
                String[] d = lines.get(i++);
                List<String[]> actions = new ArrayList<>(); reads.clear();
                for (; i < lines.size() && !lines.get(i)[0].equals("D"); i++) (lines.get(i)[0].equals("A") ? actions : reads).add(lines.get(i));
                Context.resetPrefs(); Handler.Q.clear(); NotificationManager.I = new NotificationManager(); service = null;
                new Context().getSharedPreferences("", 0).edit().putBoolean("enabled", d[3].equals("1")).putInt("margin", Integer.parseInt(d[4])).apply();
                int k = 0; long end = Long.parseLong(d[2]);
                for (Handler.now = Long.parseLong(d[1]); Handler.now <= end; Handler.now += 1000) {
                    try {
                        while (k < actions.size() && Long.parseLong(actions.get(k)[1]) == Handler.now) {
                            action(actions.get(k++));
                            // stopSelf() és asíncron: es completa abans de l'acció següent.
                            if (actions.get(k - 1)[2].equals("stop")) drainStop();
                        }
                        drain();
                    } catch (Error e) { out.flush(); System.err.println(e.getMessage()); System.exit(3); }
                    out.println(Handler.now + "\t" + line());
                }
                if (!reads.isEmpty()) { out.flush(); System.err.println("Consultes de més a Swift: " + Arrays.toString(reads.peek())); System.exit(3); }
            }
        }
    }
    static void drainStop() {
        if (service == null) return;
        Handler.Item last = Handler.Q.get(Handler.Q.size() - 1);
        last.r().run(); service = null; Handler.Q.clear();
    }
}
