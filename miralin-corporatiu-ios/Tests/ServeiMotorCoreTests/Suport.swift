import Foundation
@testable import ServeiMotorCore

func moment(_ y: Int, _ mo: Int, _ d: Int, _ h: Int, _ mi: Int, _ s: Int) -> Int {
    var c = Calendar(identifier: .gregorian)
    c.timeZone = TimeZone(identifier: "Europe/Madrid")!
    return Int(c.date(from: DateComponents(year: y, month: mo, day: d, hour: h, minute: mi, second: s))!.timeIntervalSince1970) * 1000
}
func at(_ day: Int, _ hour: Int, _ minute: Int) -> Int { moment(2026, 11, day, hour, minute, 0) }
func makePlan(_ date: String, _ schedule: String) throws -> CorporateServicePlan { try .init(date: date, schedule: schedule) }
func train(_ id: String, _ departure: String, _ gap: String, _ station: String, _ track: String) -> CorporateTrainSelection.Train {
    .init(id: id, departure: departure, previousTrainGap: gap, station: station, track: track)
}
func track(_ n: Int, _ present: Bool, _ headers: [String], _ rows: [[String]]) -> CorporateBoardParser.Track {
    .init(number: n, present: present, headers: headers, rows: rows)
}

// Mateix ordre d'arguments que a Java, per no tocar els casos portats.
extension ServiceAlertPolicy {
    static func liveTrainNotice(_ plan: CorporateServicePlan, _ s: CorporateDutyTracker.Snapshot?, _ live: CorporateTrainSelection.Train?,
                                _ receivedAt: Int, _ departureAt: Int, _ now: Int, _ margin: Int) -> CorporateServicePlan.Notice? {
        liveTrainNotice(plan, s, live, receivedAt: receivedAt, departureAt: departureAt, now: now, margin: margin)
    }
}
extension ConnectionOptions {
    static func calculate(_ o: CorporateBoardParser.Board, _ d: CorporateBoardParser.Board, _ relay: String, _ stop: Int,
                          _ via: Int, _ planned: Int, _ now: Int) -> [Option] {
        calculate(origin: o, destination: d, relay: relay, originStop: stop, via: via, plannedRelay: planned, now: now)
    }
}
