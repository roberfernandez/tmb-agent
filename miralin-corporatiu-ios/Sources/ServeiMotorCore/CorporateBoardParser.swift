import Foundation
import SwiftSoup

/// Lector de l'HTML que TMB genera avui per a la taula d'estació de Miralín.
/// No és cap API pública: si el format canvia, ha de fallar de manera visible.
public enum CorporateBoardParser {
    public struct ParseError: Error, Equatable, CustomStringConvertible, Sendable {
        public let description: String
    }

    public struct Track: Equatable, Sendable {
        public let number: Int
        public let present: Bool
        public var visible = true
        public let headers: [String]
        public var rows: [[String]]
        public init(number: Int, present: Bool, visible: Bool = true, headers: [String] = [], rows: [[String]] = []) {
            self.number = number; self.present = present; self.visible = visible
            self.headers = headers; self.rows = rows
        }
    }

    public struct Board: Equatable, Sendable {
        public var via1: Track, via2: Track
        public let mdm: String
        public var footer = "|||"
        public init(_ via1: Track, _ via2: Track, mdm: String = "") {
            self.via1 = via1; self.via2 = via2; self.mdm = mdm
        }
    }

    public static func parse(_ html: String?) throws -> Board {
        guard let html, !JavaCompat.trim(html).isEmpty else { throw ParseError(description: "Resposta HTML buida.") }
        let doc = try SwiftSoup.parse(html)
        let via1 = try parseTrack(doc, "indexForm:tableArrivals1", 1)
        let via2 = try parseTrack(doc, "indexForm:tableArrivals2", 2)
        guard via1.present || via2.present else {
            throw ParseError(description: "No s'han trobat les taules del Miralín corporatiu. Pot haver canviat la pàgina o la sessió.")
        }
        var board = Board(via1, via2, mdm: try readMdm(doc))
        let text = try doc.text()
        // En Java, (?i) només afecta lletres ASCII: la «í» es manté literal.
        board.footer = ["(?i)\\b(?:DESCONNECTADA|CONNECTADA)\\b", "(?i)L(?:i|(?-i:í))nia\\s+(?:OK|KO)",
                        "(?i)Trens\\s*:\\s*[0-9]+", "(?i)Ind\\.?\\s*Reg\\.?\\s*:\\s*[0-9]+"]
            .map { JavaCompat.groups($0, text)?[0] ?? "" }.joined(separator: "|")
        return board
    }

    public static func exceedsMdm(_ headway: String?, _ mdm: String?) -> Bool {
        let threshold = intervalSeconds(mdm)
        return threshold > 0 && intervalSeconds(headway) > threshold
    }

    private static func intervalSeconds(_ value: String?) -> Int {
        guard let value else { return -1 }
        let v = JavaCompat.trim(value)
        guard JavaCompat.matches(v, "[0-9]{1,3}:[0-5][0-9]") else { return -1 }
        let p = v.split(separator: ":").compactMap { Int($0) }
        return p[0] * 60 + p[1]
    }

    private static func readMdm(_ doc: Document) throws -> String {
        if let g = JavaCompat.groups("(?i)\\bMDM\\s*:?\\s*([0-9]{1,3}:[0-5][0-9])(?![:0-9])", try doc.text()) { return g[1] }
        for cell in try doc.select("th, td") {
            guard JavaCompat.matches(try cell.text(), "(?i)MDM\\s*:?"), let table = closestTable(cell) else { continue }
            let row = cell.parent(), index = try cell.elementSiblingIndex()
            for data in try table.select("tr") {
                let cells = data.children().array()
                if data === row || cells.count <= index { continue }
                let value = try cells[index].text()
                if closestTable(data) === table, JavaCompat.matches(value, "[0-9]{1,3}:[0-5][0-9]") { return value }
            }
        }
        return ""
    }

    private static func closestTable(_ element: Element) -> Element? {
        var e: Element? = element
        while let current = e, current.tagName().lowercased() != "table" { e = current.parent() }
        return e
    }

    private static func parseTrack(_ doc: Document, _ id: String, _ number: Int) throws -> Track {
        guard let root = try doc.getElementById(id) ?? doc.getElementById(id + "_data") else {
            return Track(number: number, present: false)
        }
        var visible = true
        var ancestor: Element? = root
        while let a = ancestor {
            let style = try a.attr("style").filter { !$0.isWhitespace }.lowercased()
            let ariaHidden = try a.attr("aria-hidden") == "true"
            if a.hasAttr("hidden") || a.hasClass("ui-helper-hidden") || ariaHidden || style.contains("display:none") {
                visible = false
                break
            }
            ancestor = a.parent()
        }

        var table: Element? = root.tagName().lowercased() == "table" ? root : try root.select("table").first()
        if table == nil {
            // PrimeFaces de vegades posa l'ID *_data directament al tbody.
            guard root.tagName().lowercased() == "tbody" else {
                throw ParseError(description: "L'estructura de la taula de la via \(number) ha canviat.")
            }
            table = root.parent()
        }
        guard let table else { throw ParseError(description: "Taula de la via \(number) no disponible.") }

        var headers: [String] = []
        if let head = try table.select("thead").first() {
            for th in try head.select("th") {
                let label = try cleanText(th)
                headers.append(label.isEmpty ? " " : label)
            }
        }
        guard let body = try table.select("tbody").first() else {
            throw ParseError(description: "La taula de la via \(number) no conté files de dades.")
        }
        var rows: [[String]] = []
        for tr in try body.select("tr") {
            var cells: [String] = []
            var empty = tr.hasClass("ui-datatable-empty-message")
            // Cel·les directes, no les de taules niades.
            for td in tr.children() where td.tagName().lowercased() == "td" {
                if td.hasClass("ui-datatable-empty-message") { empty = true }
                cells.append(try cleanText(td))
            }
            if empty { continue }
            if cells.contains(where: { !$0.isEmpty }) { rows.append(cells) }
            if rows.count > 150 { throw ParseError(description: "Taula de la via \(number) massa gran.") }
        }
        return Track(number: number, present: true, visible: visible, headers: headers, rows: rows)
    }

    private static func cleanText(_ element: Element) throws -> String {
        let copy = element.copy() as! Element
        try copy.select("script, style, .ui-column-title, .ui-helper-hidden, [aria-hidden=true]").remove()
        let words = try copy.text().replacingOccurrences(of: "\u{a0}", with: " ")
            .split(whereSeparator: { " \t\n\u{0B}\u{0C}\r".contains($0) || $0 == "\r\n" })
        let result = JavaCompat.trim(words.joined(separator: " "))
        return result.utf16.count > 220 ? (result as NSString).substring(to: 220) : result
    }
}
