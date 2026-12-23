import AppIntents
import SwiftUI

@main struct ElMeuServeiApp: App {
    @Environment(\.scenePhase) private var phase
    private let motor = Motor.shared
    var body: some Scene {
        WindowGroup {
            PantallaPrincipal(motor: motor)
                .onOpenURL { motor.open($0) }
                .onChange(of: phase, initial: true) { _, p in if p != .inactive { motor.sceneChanged(visible: p == .active) } }
        }
    }
}

/// Dreceres: obre l'app i reprèn el servei desat (la localització s'ha d'obrir en primer pla).
struct ReprenServei: AppIntent {
    static let title: LocalizedStringResource = "Reprèn El meu servei"
    static let openAppWhenRun = true
    func perform() async throws -> some IntentResult { .result() }
}
struct Dreceres: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(intent: ReprenServei(), phrases: ["Reprèn \(.applicationName)"], shortTitle: "Reprèn el servei", systemImageName: "tram.fill")
    }
}
