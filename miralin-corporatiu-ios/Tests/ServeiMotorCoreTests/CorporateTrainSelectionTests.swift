import Foundation
import XCTest
@testable import ServeiMotorCore

// Port de CorporateTrainSelectionTest.java: mateixos casos i mateixos valors.
final class CorporateTrainSelectionTest: XCTestCase {
    func testReadsOfficialValuesUnchanged() throws {
        let via1 = track(1, true, [], [])
        let via2 = track(2, true, [], [ ["406", "09:32", "04:21", "La Pau", "Via 2"], ["407", "09:36", "04:04", "El Maresme | Fòrum", "Via 2"], ["416", "10:04", "03:53", "Via Júlia", "Via 1"]])
        let board = CorporateBoardParser.Board(via1, via2)
        let train = try XCTUnwrap(CorporateTrainSelection.find(board, " 406 "))
        XCTAssertNotNil(train)
        XCTAssertEqual("La Pau", train.station)
        XCTAssertEqual("Via 2", train.track)
        XCTAssertEqual("04:21", train.previousTrainGap)
        XCTAssertEqual("09:32", train.departure)
        XCTAssertEqual("Via 1", CorporateTrainSelection.find(board, "416")!.track)
        XCTAssertNil(CorporateTrainSelection.find(board, "999"))
    }

    func testFollows416AcrossCorporatePrefixesOnTheRequestedTrack() throws {
        for id in ["416", "M16", "P16"] {
            let via1 = track(1, true, [], [])
            let via2 = track(2, true, [], [ ["P11", "02:21", "16:43", "Besòs", "Via 2"], [id, "02:32", "04:22", "Barceloneta", "Via 2"], ["M18", "02:38", "01:59", "Girona", "Via 2"]])
            let board = CorporateBoardParser.Board(via1, via2)
            XCTAssertEqual(id, CorporateTrainSelection.find(board, "416")!.id)
            let match = try XCTUnwrap(CorporateTrainSelection.find(board, "416", via: 2))
            XCTAssertEqual("Barceloneta", match.station)
            XCTAssertEqual("02:32", match.departure)
            XCTAssertNil(CorporateTrainSelection.find(board, "416", via: 1))
            XCTAssertNil(CorporateTrainSelection.find(board, "516", via: 2))
        }
    }

    func testSameTrainHasDifferentDepartureInEachViaBoard() throws {
        let via1 = track(1, true, [], [ ["406", "10:57", "03:52", "Maragall", "Via 2"]])
        let via2 = track(2, true, [], [ ["406", "10:39", "03:52", "Maragall", "Via 2"]])
        let board = CorporateBoardParser.Board(via1, via2)
        XCTAssertEqual("10:57", CorporateTrainSelection.find(board, "406", via: 1)!.departure)
        XCTAssertEqual("10:39", CorporateTrainSelection.find(board, "406", via: 2)!.departure)
        XCTAssertNil(CorporateTrainSelection.find(board, "999", via: 2))
    }
}
