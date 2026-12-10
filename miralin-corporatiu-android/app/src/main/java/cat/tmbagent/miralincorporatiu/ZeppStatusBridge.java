package cat.tmbagent.miralincorporatiu;

import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;

/** Read-only local display bridge. No credentials, no commands, no external listener. */
final class ZeppStatusBridge implements AutoCloseable {
    private final int port;
    private volatile ServerSocket server;
    private volatile boolean closed;
    private volatile String snapshot = "{\"protocol\":1,\"active\":false}";
    private volatile String display = "null";
    private volatile String board = "{\"protocol\":1,\"rows\":[]}";
    ZeppStatusBridge(int port) { this.port = port; }
    void publish(String title, String summary, long timestamp) {
        snapshot = "{\"protocol\":1,\"active\":true,\"title\":" + quote(title)
            + ",\"summary\":" + quote(summary) + ",\"timestamp\":" + timestamp + "}";
    }
    void publishDisplay(String json) { display = json; }
    void publishBoard(CorporateBoardParser.Board value, String station, long timestamp) {
        StringBuilder out = new StringBuilder("{\"protocol\":1,\"station\":");
        out.append(quote(station)).append(",\"updatedAt\":").append(timestamp).append(",\"rows\":[");
        boolean first = true;
        for (CorporateBoardParser.Track track : new CorporateBoardParser.Track[]{value.via1, value.via2}) {
            for (java.util.List<String> cells : track.rows) {
                if (!first) out.append(",");
                first = false;
                String train = cell(cells, 0), time = cell(cells, 1), gap = cell(cells, 2);
                String place = cell(cells, 3), via = cell(cells, 4);
                out.append("{\"train\":").append(quote(train)).append(",\"time\":").append(quote(time))
                    .append(",\"gap\":").append(quote(gap)).append(",\"station\":").append(quote(place))
                    .append(",\"track\":").append(quote(via.isEmpty() ? "Via " + track.number : via)).append("}");
            }
        }
        board = out.append("]}").toString();
    }
    private static String cell(java.util.List<String> cells, int index) {
        return index < cells.size() ? cells.get(index) : "";
    }
    static String attachDisplay(String legacy, String display) {
        return legacy.substring(0, legacy.length() - 1) + ",\"display\":" + display + "}";
    }
    static String displayJson(String train, String station, String track, String age,
            String activity, boolean stationWaiting, boolean waitingForTrain, String stationCode, String headway,
            boolean doubleChevron, String countdown, int projectedLaps, String clock,
            long sampledAt) {
        return "{\"train\":" + quote(train) + ",\"station\":" + quote(station)
            + ",\"track\":" + quote(track) + ",\"age\":" + quote(age)
            + ",\"activity\":" + quote(activity) + ",\"stationWaiting\":" + stationWaiting
            + ",\"waitingForTrain\":" + waitingForTrain + ",\"stationCode\":" + quote(stationCode) + ",\"headway\":" + quote(headway)
            + ",\"doubleChevron\":" + doubleChevron + ",\"countdown\":" + quote(countdown)
            + ",\"projectedLaps\":" + projectedLaps + ",\"clock\":" + quote(clock)
            + ",\"sampledAt\":" + sampledAt + "}";
    }
    static String quote(String value) {
        StringBuilder out = new StringBuilder("\"");
        for (int i = 0; i < value.length(); i++) {
            char c = value.charAt(i);
            if (c == '"' || c == '\\') out.append('\\');
            if (c < 32) out.append(String.format(java.util.Locale.ROOT, "\\u%04x", (int)c));
            else out.append(c);
        }
        return out.append('"').toString();
    }
    void start() {
        Thread thread = new Thread(this::serve, "zepp-local-status");
        thread.setDaemon(true);
        thread.start();
    }
    private void serve() {
        try (ServerSocket listener = new ServerSocket()) {
            server = listener;
            if (closed) return;
            listener.bind(new InetSocketAddress(InetAddress.getByName("127.0.0.1"), port));
            while (!closed) {
                try (Socket socket = listener.accept()) {
                    socket.setSoTimeout(2000);
                    InputStream input = socket.getInputStream();
                    ByteArrayOutputStream line = new ByteArrayOutputStream();
                    for (int i = 0; i < 1024; i++) {
                        int c = input.read();
                        if (c < 0 || c == '\n') break;
                        if (c != '\r') line.write(c);
                    }
                    // Consume bounded HTTP headers before closing the response socket.
                    int consecutiveNewlines = 1;
                    for (int i = 0; i < 8192 && consecutiveNewlines < 2; i++) {
                        int c = input.read();
                        if (c < 0) break;
                        if (c == '\r') continue;
                        consecutiveNewlines = c == '\n' ? consecutiveNewlines + 1 : 0;
                    }
                    String request = line.toString("US-ASCII");
                    boolean status = request.matches("GET /status HTTP/1\\.[01]");
                    boolean boardRequest = request.matches("GET /board HTTP/1\\.[01]");
                    boolean ok = status || boardRequest;
                    byte[] body = (status ? attachDisplay(snapshot, display)
                        : boardRequest ? board : "{\"error\":\"not found\"}").getBytes(StandardCharsets.UTF_8);
                    OutputStream output = socket.getOutputStream();
                    output.write(("HTTP/1.1 " + (ok ? "200 OK" : "404 Not Found")
                        + "\r\nContent-Type: application/json\r\nCache-Control: no-store\r\nContent-Length: "
                        + body.length + "\r\nConnection: close\r\n\r\n").getBytes(StandardCharsets.US_ASCII));
                    output.write(body);
                    output.flush();
                } catch (IOException ignored) { if (closed) break; }
            }
        } catch (IOException ignored) { /* Never interrupt the motor for bridge failure. */ }
        finally { server = null; }
    }
    @Override public void close() {
        closed = true;
        display = "null";
        snapshot = "{\"protocol\":1,\"active\":false}";
        ServerSocket listener = server;
        if (listener != null) try { listener.close(); } catch (IOException ignored) {}
    }
}
