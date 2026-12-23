/// Casa les sortides publicades del mateix tren a les dues estacions d'un enllaç.
public enum ConnectionOptions {
    public struct Option: Equatable, Sendable {
        public let train: String
        public let departure, passage, margin: Int
        public let previousTrainGap: String
    }

    public static func calculate(origin: CorporateBoardParser.Board, destination: CorporateBoardParser.Board,
                                 relay: String, originStop: Int, via: Int, plannedRelay: Int, now: Int) -> [Option] {
        guard let handover = CorporateTrainSelection.find(destination, relay, via: 3 - via) else { return [] }
        let deadline = OfficialDepartureCountdown.departureEpochMs(handover.departure, now)
        if deadline <= now || CorporateProjection.project(deadline, now, plannedRelay).laps != 0 { return [] }
        let platform = via == 1 ? destination.via1 : destination.via2
        guard platform.present, platform.visible else { return [] }
        var options: [Option] = [], seen = Set<String>()
        for cells in platform.rows where cells.count >= 4 {
            let id = CorporateTrainSelection.canonicalId(JavaCompat.trim(cells[0]).uppercased())
            guard CorporateServicePlan.validTrain(id), seen.insert(id).inserted, id != relay else { continue }
            let start = CorporateServicePlan.terminal(originStop) ? terminalDeparture(origin, id)
                : CorporateTrainSelection.find(origin, id, via: via)
            guard let start, let end = CorporateTrainSelection.find(destination, id, via: via) else { continue }
            let departure = OfficialDepartureCountdown.departureEpochMs(start.departure, now)
            let passage = OfficialDepartureCountdown.departureEpochMs(end.departure, now)
            if departure > now && passage > departure && passage < deadline {
                options.append(Option(train: id, departure: departure, passage: passage,
                                      margin: deadline - passage, previousTrainGap: start.previousTrainGap))
            }
        }
        // Ordenació estable, com List.sort de Java.
        return options.enumerated().sorted {
            ($0.element.departure, $0.offset) < ($1.element.departure, $1.offset)
        }.map(\.element)
    }

    private static func terminalDeparture(_ board: CorporateBoardParser.Board, _ id: String) -> CorporateTrainSelection.Train? {
        let first = board.via1.visible ? CorporateTrainSelection.find(board, id, via: 1) : nil
        let second = board.via2.visible ? CorporateTrainSelection.find(board, id, via: 2) : nil
        guard let first else { return second }
        guard let second, first.departure != second.departure else { return first }
        return nil
    }
}
