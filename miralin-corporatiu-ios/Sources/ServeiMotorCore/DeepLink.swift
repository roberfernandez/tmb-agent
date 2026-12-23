import Foundation

/// Els mateixos enllaços `miralincorp://` que ja genera la PWA per a Android.
public enum DeepLink: Equatable, Sendable {
    public struct AlertOptions: Equatable, Sendable {
        public var enabled: Bool?
        public var margin: Int?
    }
    public struct Service: Equatable, Codable, Sendable {
        public var date, schedule: String
        public init(date: String, schedule: String) { self.date = date; self.schedule = schedule }
    }
    case service(Service, AlertOptions)
    case manual(train: String, stop: Int, via: Int, viewer: Service?, AlertOptions)
    case row(plan: String, index: Int)
    case alerts(AlertOptions)
    case stop, login

    public struct LinkError: Error, Equatable, CustomStringConvertible, Sendable { public let description: String }

    public static func parse(_ url: URL) throws -> DeepLink {
        guard url.scheme?.lowercased() == "miralincorp", var c = URLComponents(url: url, resolvingAgainstBaseURL: false) else {
            throw LinkError(description: "Enllaç desconegut.")
        }
        // Android llegeix «+» com un espai.
        c.percentEncodedQuery = c.percentEncodedQuery?.replacingOccurrences(of: "+", with: "%20")
        func q(_ k: String) -> String? { c.queryItems?.first { $0.name == k }?.value }
        let flag = q("alerts") ?? q("enabled")
        let options = AlertOptions(enabled: flag == "1" ? true : flag == "0" ? false : nil,
                                   margin: q("margin").flatMap { Int32($0) }.map { max(1, min(120, Int($0))) })
        switch url.host {
        case "stop": return .stop
        case "login": return .login
        case "alerts": return .alerts(options)
        case "row", "pickup":
            guard let plan = q("plan"), JavaCompat.matches(plan, "[0-9a-f]{1,8}"),
                  let row = q("row"), JavaCompat.matches(row, "[0-9]{1,3}"), Int(row)! < 140 else {
                throw LinkError(description: "Fila del servei incorrecta.")
            }
            return .row(plan: plan, index: Int(row)!)
        case "watch": break
        default: throw LinkError(description: "Enllaç desconegut.")
        }
        func service(_ date: String?, _ schedule: String?) throws -> Service {
            _ = try CorporateServicePlan(date: date ?? "", schedule: schedule ?? "")
            return Service(date: date!, schedule: schedule!)
        }
        switch q("mode") {
        case "service":
            do { return .service(try service(q("date"), q("schedule")), options) }
            catch let e as CorporateServicePlan.PlanError { throw LinkError(description: e.description) }
        case "manual":
            guard let train = q("train"), CorporateServicePlan.validTrain(train),
                  let s = q("stop"), CorporateServicePlan.validStop(s) else {
                throw LinkError(description: "Tren o estació incorrectes.")
            }
            let stop = Int(s)!, via = q("via") ?? ""
            guard CorporateServicePlan.terminal(stop) || CorporateServicePlan.validVia(via) else {
                throw LinkError(description: "Cal seleccionar la via.")
            }
            return .manual(train: train, stop: stop, via: CorporateServicePlan.terminal(stop) ? 0 : Int(via)!,
                           viewer: try? service(q("viewerDate"), q("viewerSchedule")), options)
        default: throw LinkError(description: "Mode de seguiment desconegut.")
        }
    }
}
