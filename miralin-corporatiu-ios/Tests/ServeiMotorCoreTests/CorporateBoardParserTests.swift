import Foundation
import XCTest
@testable import ServeiMotorCore

// Port de CorporateBoardParserTest.java: mateixos casos i mateixos valors.
final class CorporateBoardParserTest: XCTestCase {
    func testManual407UsesItsOwnIntervalAtTheSelectedStation() throws {
        let html = "<table id='indexForm:tableArrivals2'><tbody>" + "<tr><td>405</td><td>23:10</td><td>05:00</td><td>La Pau</td></tr>" + "<tr><td>407</td><td>23:17</td><td>06:07</td><td>Jaume I</td></tr>" + "</tbody></table><div>MDM: 06:06</div>"
        let board = try CorporateBoardParser.parse(html)
        let train = try XCTUnwrap(CorporateTrainSelection.find(board, "407", via: 2))
        XCTAssertTrue(CorporateBoardParser.exceedsMdm(train.previousTrainGap, board.mdm))
    }

    func testComparesTrainIntervalWithThePublishedMdmToTheSecond() throws {
        let board = "<table id='indexForm:tableArrivals2'><tbody></tbody></table>"
        let mdm = try CorporateBoardParser.parse(board + "<div>MDM: <span>06:06</span></div> Ind.Reg.: 74").mdm
        XCTAssertEqual("06:06", mdm)
        XCTAssertFalse(CorporateBoardParser.exceedsMdm("06:05", mdm))
        XCTAssertFalse(CorporateBoardParser.exceedsMdm("06:06", mdm))
        XCTAssertTrue(CorporateBoardParser.exceedsMdm("06:07", mdm))
        XCTAssertFalse(CorporateBoardParser.exceedsMdm("06:46", try CorporateBoardParser.parse(board).mdm))
        XCTAssertEqual(mdm, try CorporateBoardParser.parse(board + "<table><tr><th>MDM:</th><th>Ind.Reg.:</th></tr><tr><td>06:06</td><td>74</td></tr></table>").mdm)
    }

    func testReadsBothPrimefacesTablesWithoutChangingSortida() throws {
        let html = "<html><body>" + "<div id='indexForm:tableArrivals1'><table><thead><tr><th>PROP.TREN</th><th>SORTIDA</th></tr></thead>" + "<tbody><tr><td>413</td><td>00:18</td></tr></tbody></table></div>" + "<div id='indexForm:tableArrivals2'><table><thead><tr><th>Tren</th><th>Antelació</th></tr></thead>" + "<tbody><tr><td>409</td><td>4 min</td></tr></tbody></table></div></body></html>"
        let board = try CorporateBoardParser.parse(html)
        XCTAssertEqual("SORTIDA", board.via1.headers[1])
        XCTAssertEqual("00:18", board.via1.rows[0][1])
        XCTAssertEqual("409", board.via2.rows[0][0])
        XCTAssertEqual("4 min", board.via2.rows[0][1])
    }

    func testTablePresentButEmptyIsNotMissing() throws {
        let html = "<table id='indexForm:tableArrivals1'><tbody>" + "<tr class='ui-datatable-empty-message'><td colspan='2'>No records</td></tr>" + "</tbody></table>" + "<table id='indexForm:tableArrivals2'><tbody></tbody></table>"
        let board = try CorporateBoardParser.parse(html)
        XCTAssertTrue(board.via1.present)
        XCTAssertTrue(board.via2.present)
        XCTAssertTrue(board.via1.rows.isEmpty)
        XCTAssertTrue(board.via2.rows.isEmpty)
    }

    func testMissingSecondTableNotMisreportedEmpty() throws {
        let html = "<div id='indexForm:tableArrivals1'><table><tbody><tr><td>408</td></tr>" + "</tbody></table></div>"
        let board = try CorporateBoardParser.parse(html)
        XCTAssertTrue(board.via1.present)
        XCTAssertFalse(board.via2.present)
    }

    func testLoginOrUnrecognizedHtmlIsErrorNotNoTrains() {
        XCTAssertThrowsError(try CorporateBoardParser.parse("<html><h1>Inicia sessió</h1></html>"))
    }

    func testIgnoresHiddenPrimeFacesTitlesAndKeepsLiteralTime() throws {
        let html = "<div id='indexForm:tableArrivals1'><table><tbody><tr><td>" + "<span class='ui-column-title'>Tren</span>413</td><td>" + "<span class='ui-column-title'>Sortida</span>00:18:00</td></tr>" + "</tbody></table></div>"
        XCTAssertEqual("00:18:00", try CorporateBoardParser.parse(html).via1.rows[0][1])
    }
}
