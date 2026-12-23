import CoreLocation
import Foundation

/// Manté l'app en execució amb la pantalla bloquejada mentre dura el servei.
///
/// HIPÒTESI pendent de provar en un iPhone real. La sessió de localització és
/// l'únic mecanisme públic que permet consultar cada 10 s sense servidor, però
/// Apple no considera vàlid fer-la servir només per mantenir una connexió: no
/// és apte per a l'App Store. Les coordenades es descarten.
@MainActor final class MantenidorActiu: NSObject, @preconcurrency CLLocationManagerDelegate {
    private let manager = CLLocationManager()
    private var session: CLBackgroundActivitySession?
    private var wanted = false
    var onChange: (String) -> Void = { _ in }

    override init() {
        super.init()
        manager.delegate = self
        // Condicions perquè iOS 16.4+ no suspengui l'app: precisió de 100 m o
        // millor, sense filtre de distància, i indicador visible.
        manager.desiredAccuracy = kCLLocationAccuracyHundredMeters
        manager.pausesLocationUpdatesAutomatically = false
        manager.showsBackgroundLocationIndicator = true
    }
    var denied: Bool { [.denied, .restricted].contains(manager.authorizationStatus) }

    /// S'ha de cridar amb l'app en primer pla.
    func start() {
        wanted = true
        switch manager.authorizationStatus {
        case .notDetermined: manager.requestWhenInUseAuthorization()
        case .authorizedAlways, .authorizedWhenInUse:
            guard session == nil else { return }
            manager.allowsBackgroundLocationUpdates = true
            session = CLBackgroundActivitySession()
            manager.startUpdatingLocation()
            onChange("segon pla activat")
        default: onChange("ubicació denegada: només en primer pla")
        }
    }
    func stop() {
        wanted = false
        manager.stopUpdatingLocation()
        session?.invalidate()
        session = nil
    }
    func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) { if wanted { start() } }
    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {}
    func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        onChange("ubicació: error \((error as NSError).code)")
    }
}
