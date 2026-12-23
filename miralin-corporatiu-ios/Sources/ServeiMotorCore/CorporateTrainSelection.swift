/// Tria un tren de la taula oficial. Els valors es copien tal com es publiquen.
public enum CorporateTrainSelection {
    public struct Train: Equatable, Sendable {
        /// `departure`: previsió a l'estació consultada.
        /// `station` i `track`: posició actual del tren.
        public let id, departure, previousTrainGap, station, track: String
        public init(id: String, departure: String, previousTrainGap: String, station: String, track: String) {
            self.id = id; self.departure = departure; self.previousTrainGap = previousTrainGap
            self.station = station; self.track = track
        }
    }

    public static func find(_ board: CorporateBoardParser.Board, _ id: String) -> Train? {
        let sought = JavaCompat.trim(id).uppercased()
        if sought.isEmpty { return nil }
        return findOnTrack(board.via1, sought) ?? findOnTrack(board.via2, sought)
    }

    /// Un mateix tren pot constar a les DUES taules amb hores diferents.
    public static func find(_ board: CorporateBoardParser.Board, _ id: String, via: Int) -> Train? {
        let sought = JavaCompat.trim(id).uppercased()
        guard via == 1 || via == 2, !sought.isEmpty else { return nil }
        return findOnTrack(via == 1 ? board.via1 : board.via2, sought)
    }

    /// M16, P16 i M416 són el tren 416.
    public static func canonicalId(_ id: String) -> String {
        if JavaCompat.matches(id, "[MP]4[0-9]{2}") { return String(id.dropFirst()) }
        if JavaCompat.matches(id, "[MP][0-9]{2}") { return "4" + id.dropFirst() }
        return id
    }

    private static func findOnTrack(_ track: CorporateBoardParser.Track, _ sought: String) -> Train? {
        guard track.present else { return nil }
        let canonical = canonicalId(sought)
        var alias: Train?
        for cells in track.rows where cells.count >= 4 {
            let id = JavaCompat.trim(cells[0]).uppercased()
            guard canonicalId(id) == canonical else { continue }
            let via = cells.count > 4 && !JavaCompat.trim(cells[4]).isEmpty ? JavaCompat.trim(cells[4]) : "Via \(track.number)"
            let match = Train(id: id, departure: cells[1], previousTrainGap: cells[2], station: cells[3], track: via)
            if id == sought { return match }
            if alias == nil { alias = match }
        }
        return alias
    }
}
