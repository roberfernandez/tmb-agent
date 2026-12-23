import ActivityKit
import AppIntents
import Foundation

/// El que es veu a la pantalla de bloqueig, la Dynamic Island i el Watch.
struct ActivitatServei: ActivityAttributes {
    struct ContentState: Codable, Hashable {
        var train = "", station = "", track = "", label = "", clock = "", headway = "", summary = ""
        var target: Date?
        /// `true` si l'hora ve de l'horari i no d'una previsió del Miralín.
        var exact = false
        var exceedsMdm = false
        var laps = 0
    }
    var demo: Bool
}

/// Els botons s'executen dins del procés de l'app, que hi connecta les accions.
@MainActor enum AccionsActivitat {
    static var atura: () -> Void = {}
    static var renova: () async -> Void = {}
}

struct AturaSeguiment: LiveActivityIntent {
    static let title: LocalizedStringResource = "Atura el seguiment"
    @MainActor func perform() async throws -> some IntentResult {
        AccionsActivitat.atura()
        return .result()
    }
}

/// iOS tanca una activitat en directe al cap de 8 hores: aquest botó en comença una altra.
struct RenovaActivitat: LiveActivityIntent {
    static let title: LocalizedStringResource = "Renova la pantalla de bloqueig"
    @MainActor func perform() async throws -> some IntentResult {
        await AccionsActivitat.renova()
        return .result()
    }
}
