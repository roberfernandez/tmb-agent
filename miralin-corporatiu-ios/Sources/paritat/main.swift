import Foundation
import ServeiMotorCore

// Mateix guió i mateix format de sortida que paritat-java/Paritat.java.
func b(_ v: Bool) -> String { v ? "1" : "0" }
func sel(_ s: CorporateServicePlan.Selection?) -> String {
    guard let s else { return "nil" }
    return "\(s.train)/\(s.stop)/\(s.via)/\(b(s.driving))/\(s.takeoverAt)/\(s.kind.rawValue)/\(s.row)/\(s.origin)/\(s.destination)/\(b(s.watchesTrain))"
}
func snap(_ s: CorporateDutyTracker.Snapshot?) -> String {
    guard let s else { return "nil" }
    return "\(s.photoRow)|\(s.pickupRow)|\(b(s.waiting))|\(b(s.driving))|\(s.train)|\(s.from)|\(s.plannedStart)|\(s.source)|\(b(s.preview))|\(sel(s.selection))"
}
func notice(_ n: CorporateServicePlan.Notice?) -> String {
    guard let n else { return "nil" }
    return "\(n.key)|\(n.title)|\(n.route)|\(n.time)|\(n.body.replacingOccurrences(of: "\n", with: "\\n"))|\(b(n.pickup))"
}
func train(_ t: CorporateTrainSelection.Train?) -> String {
    guard let t else { return "nil" }
    return "\(t.id)|\(t.departure)|\(t.previousTrainGap)|\(t.station)|\(t.track)"
}
func track(_ t: CorporateBoardParser.Track) -> String {
    "\(t.number)\(b(t.present))\(b(t.visible))[\(t.headers.joined(separator: "¦"))]" + t.rows.map { "{\($0.joined(separator: "¦"))}" }.joined()
}
struct Missing: Error {}

let args = CommandLine.arguments
var plan: CorporateServicePlan?, duty: CorporateDutyTracker?
var board: CorporateBoardParser.Board?, other: CorporateBoardParser.Board?
func need<T>(_ v: T?) throws -> T { guard let v else { throw Missing() }; return v }
func parse(_ b64: String) throws -> CorporateBoardParser.Board {
    try CorporateBoardParser.parse(String(decoding: Data(base64Encoded: b64)!, as: UTF8.self))
}

@MainActor func run(_ f: [String]) throws -> String {
    func n(_ i: Int) -> Int { Int(f[i])! }
    switch f[0] {
    case "C":
        let t = OfficialDepartureCountdown.departureEpochMs(f[1], n(2))
        return "\(t)|\(OfficialDepartureCountdown.display(t, n(2)))|\(OfficialDepartureCountdown.displayExact(t, n(2)))|\(OfficialDepartureCountdown.clock(t))"
    case "P":
        let p = CorporateProjection.project(n(1), n(2), n(3))
        return "\(p.timeMs)|\(p.laps)"
    case "H":
        board = nil
        let p = try parse(f[1])
        board = p
        return "\(p.mdm)#\(p.footer)#\(track(p.via1))#\(track(p.via2))"
    case "HO": other = nil; other = try parse(f[1]); return "ok"
    case "F":
        guard let board else { return "nil#nil#nil" }
        return [CorporateTrainSelection.find(board, f[1]), CorporateTrainSelection.find(board, f[1], via: 1),
                CorporateTrainSelection.find(board, f[1], via: 2)].map(train).joined(separator: "#")
    case "M": return b(CorporateBoardParser.exceedsMdm(f[1], f[2]))
    case "S":
        plan = nil; duty = nil
        let p = try CorporateServicePlan(date: f[1], schedule: f[2])
        plan = p
        return ([p.webKey, p.identity] + p.segments.indices.map {
            "\(p.minuteMillis(p.segments[$0].start))\(b(p.sameTrainTransfer($0)))\(b(p.oppositeTransfer($0)))"
        }).joined(separator: "|")
    case "T": duty = nil; duty = CorporateDutyTracker(try need(plan), previewOnly: f[1] == "1"); return "ok"
    case "R": try need(duty).resumeAt(n(1)); return "ok"
    case "A": return try snap(need(duty).at(n(1))) + "#" + sel(need(plan).at(n(1))) + "#\(need(plan).viewerIndex(n(1)))"
    case "O": return b(try need(duty).observe(n(1), f[2], f[3], f[4], f[5] == "1", n(6)))
    case "K": let d = try need(duty); return b(d.selectRow(n(1), n(2))) + b(d.isPreviewOnly)
    case "B": return b(try need(duty).confirmBoarded(n(1), n(2)))
    case "N": return try need(plan).noticesAt(n(1), margin: n(2)).map { notice($0) + ";" }.joined()
    case "L":
        let p = try need(plan), s = try need(duty).at(n(1))
        let t = CorporateTrainSelection.Train(id: f[5], departure: "", previousTrainGap: "", station: "La Pau", track: "Via 1")
        func live(_ w: Bool) -> String {
            notice(ServiceAlertPolicy.liveTrainNotice(p, s, t, receivedAt: n(2), departureAt: n(3), now: n(1), margin: n(4), requireWindow: w))
        }
        var x = live(true) + "#" + live(false) + "#" + b(ServiceAlertPolicy.inAlertWindow(n(3), n(1), n(4)))
            + b(ServiceAlertPolicy.shouldRearm(n(3), n(1), n(4))) + b(ServiceAlertPolicy.liveNoticeExpired(n(3), n(1)))
        for i in 0..<6 { for k in ["transfer-", "live-train-", "live-connection-"] {
            x += b(ServiceAlertPolicy.isRelevant(k + String(i), n(1), true, p, s))
        } }
        return x
    case "X":
        return try ConnectionOptions.calculate(origin: need(board), destination: need(other), relay: f[1], originStop: n(2),
                                               via: n(3), plannedRelay: n(4), now: n(5))
            .map { "\($0.train)/\($0.departure)/\($0.passage)/\($0.margin)/\($0.previousTrainGap);" }.joined()
    default: return "?"
    }
}

var out = ""
let input = try String(contentsOfFile: args[1], encoding: .utf8)
for line in input.split(separator: "\n", omittingEmptySubsequences: true) {
    let f = line.split(separator: "\t", omittingEmptySubsequences: false).map(String.init)
    let r: String
    do { r = try run(f) }
    catch let e as CorporateBoardParser.ParseError { r = "ERR " + e.description }
    catch let e as CorporateServicePlan.PlanError { r = "ERR " + e.description }
    catch is Missing { r = "NUL" }
    out += f[0] + "\t" + r + "\n"
}
try out.write(toFile: args[2], atomically: true, encoding: .utf8)
