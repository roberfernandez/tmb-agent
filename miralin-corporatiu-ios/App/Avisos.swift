import Foundation
import ServeiMotorCore
import UserNotifications

/// Avisos locals. Un avís amb el mateix identificador en substitueix l'anterior.
@MainActor final class Avisos: NSObject, @preconcurrency NoticeSink, @preconcurrency UNUserNotificationCenterDelegate {
    private static let watchdog = "seguiment-aturat"
    private let center = UNUserNotificationCenter.current()
    private var watchdogSetAt = Date.distantPast
    private(set) var active: [ActiveNotice] {
        didSet { UserDefaults.standard.set(try? JSONEncoder().encode(active), forKey: "avisosVisibles") }
    }

    override init() {
        active = UserDefaults.standard.data(forKey: "avisosVisibles").flatMap { try? JSONDecoder().decode([ActiveNotice].self, from: $0) } ?? []
        super.init()
        center.delegate = self
    }
    func requestPermission() async -> Bool { (try? await center.requestAuthorization(options: [.alert, .sound])) ?? false }

    func post(_ n: ActiveNotice, silent: Bool) -> Bool {
        let c = UNMutableNotificationContent()
        c.title = n.title
        c.body = n.body
        c.threadIdentifier = "servei"
        c.interruptionLevel = silent ? .passive : .active
        c.sound = silent ? nil : .default
        center.add(UNNotificationRequest(identifier: n.tag, content: c, trigger: nil))
        active = active.filter { $0.tag != n.tag } + [n]
        return true
    }
    func cancel(tag: String) {
        center.removeDeliveredNotifications(withIdentifiers: [tag])
        center.removePendingNotificationRequests(withIdentifiers: [tag])
        active.removeAll { $0.tag == tag }
    }
    /// Si l'usuari ha descartat un avís, una actualització no el fa tornar.
    /// `known`: els que ja eren visibles abans de l'última consulta.
    func forgetDismissed(_ known: Set<String>) async {
        let shown = Set(await center.deliveredNotifications().map(\.request.identifier))
        let gone = known.subtracting(shown)
        if active.contains(where: { gone.contains($0.tag) }) { active.removeAll { gone.contains($0.tag) } }
    }

    /// Avís que l'app ajorna mentre és viva: si iOS l'atura, acaba sonant.
    func armWatchdog(_ at: Date?) {
        guard let at else {
            watchdogSetAt = .distantPast
            return center.removePendingNotificationRequests(withIdentifiers: [Self.watchdog])
        }
        guard Date.now.timeIntervalSince(watchdogSetAt) > 30 else { return }
        watchdogSetAt = .now
        let c = UNMutableNotificationContent()
        c.title = "Seguiment aturat"
        c.body = "iOS ha aturat El meu servei. Obre l'aplicació per continuar rebent avisos."
        c.sound = .default
        center.removeDeliveredNotifications(withIdentifiers: [Self.watchdog])
        center.add(UNNotificationRequest(identifier: Self.watchdog, content: c,
            trigger: UNTimeIntervalNotificationTrigger(timeInterval: max(60, at.timeIntervalSinceNow), repeats: false)))
    }

    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent n: UNNotification) async -> UNNotificationPresentationOptions {
        n.request.content.sound == nil ? [.list] : [.banner, .list, .sound]
    }
}
