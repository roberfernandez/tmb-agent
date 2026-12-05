package cat.tmbagent.miralincorporatiu;
import org.junit.Test;
import static org.junit.Assert.*;
public class ZeppStatusBridgeTest {
    @Test public void quotesControlCharactersAndSeparators() {
        assertEquals("\"EST · La Pau\"", ZeppStatusBridge.quote("EST · La Pau"));
        assertEquals("\"a\\\"b\\\\c\\u000a\"", ZeppStatusBridge.quote("a\"b\\c\n"));
    }
    @Test public void richDisplayKeepsLegacyProtocolAndExactFields() {
        String display = ZeppStatusBridge.displayJson("403", "Llacuna", "2", "8s",
            "", false, false, "421", "5′11″", true, "~8′43″", 1, "≈12:02", 1000);
        String response = ZeppStatusBridge.attachDisplay("{\"protocol\":1,\"active\":true}", display);
        assertTrue(response.startsWith("{\"protocol\":1,\"active\":true,\"display\":{"));
        assertTrue(response.contains("\"doubleChevron\":true"));
        assertTrue(response.contains("\"waitingForTrain\":false"));
        assertTrue(response.contains("\"countdown\":\"~8′43″\""));
        assertTrue(response.contains("\"projectedLaps\":1"));
        assertTrue(response.contains("\"clock\":\"≈12:02\""));
    }
}
