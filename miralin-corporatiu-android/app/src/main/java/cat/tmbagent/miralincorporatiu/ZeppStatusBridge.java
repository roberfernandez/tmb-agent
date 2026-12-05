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
    ZeppStatusBridge(int port) { this.port = port; }
    void publish(String title, String summary, long timestamp) {
        snapshot = "{\"protocol\":1,\"active\":true,\"title\":" + quote(title)
            + ",\"summary\":" + quote(summary) + ",\"timestamp\":" + timestamp + "}";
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
                    boolean ok = line.toString("US-ASCII").matches("GET /status HTTP/1\\.[01]");
                    byte[] body = (ok ? snapshot : "{\"error\":\"not found\"}").getBytes(StandardCharsets.UTF_8);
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
        snapshot = "{\"protocol\":1,\"active\":false}";
        ServerSocket listener = server;
        if (listener != null) try { listener.close(); } catch (IOException ignored) {}
    }
}
