package cat.tmbagent.miralincorporatiu;
import org.junit.Test;
import static org.junit.Assert.*;
public class ZeppStationBoardTest {
    @Test public void visibleTrackAndFooterAreExported() {
        String table = "<table id='indexForm:tableArrivals%d'><tbody><tr><td>413</td><td>10:29</td></tr></tbody></table>";
        CorporateBoardParser.Board b = CorporateBoardParser.parse("<div hidden>" + String.format(table,1) + "</div>" + String.format(table,2) + "<p>CONNECTADA MDM: 04:10 Línia OK Trens: 16 Ind. Reg: 85</p>");
        String json = ZeppStatusBridge.boardJson(b,"La Pau",1);
        assertTrue(json.contains("\"section\":2"));
        assertFalse(json.contains("\"section\":1"));
        assertTrue(json.contains("Trens: 16"));
        assertTrue(json.contains("04:10"));
    }
}
