package cat.tmbagent.miralincorporatiu;
import org.junit.Test;
import static org.junit.Assert.*;
public class ZeppStatusBridgeTest {
    @Test public void quotesControlCharactersAndSeparators() {
        assertEquals("\"EST · La Pau\"", ZeppStatusBridge.quote("EST · La Pau"));
        assertEquals("\"a\\\"b\\\\c\\u000a\"", ZeppStatusBridge.quote("a\"b\\c\n"));
    }
}
