import Foundation
import CoreLocation
import WatchKit

@MainActor
final class GeofencingManager: NSObject, ObservableObject {
    @Published var pendingClients: [Client] = []
    @Published var authorizationStatus: CLAuthorizationStatus = .notDetermined

    private let locationManager = CLLocationManager()
    private var registeredClients: [String: Client] = [:]

    override init() {
        super.init()
        locationManager.delegate = self
        locationManager.desiredAccuracy = kCLLocationAccuracyBest
        locationManager.allowsBackgroundLocationUpdates = true
        locationManager.pausesLocationUpdatesAutomatically = false
    }

    func requestAuthorization() {
        locationManager.requestAlwaysAuthorization()
    }

    func registerClients(_ clients: [Client]) {
        // Clear old regions for clients no longer on tour
        let newIds = Set(clients.map(\.id))
        let toRemove = locationManager.monitoredRegions.filter { region in
            guard let geoId = extractClientId(from: region.identifier) else { return false }
            return !newIds.contains(geoId)
        }
        toRemove.forEach { locationManager.stopMonitoring(for: $0) }

        // Register new geofences
        for client in clients {
            guard CLLocationManager.isMonitoringAvailable(for: CLCircularRegion.self) else { break }
            let region = client.geofenceRegion()
            locationManager.startMonitoring(for: region)
            registeredClients[client.id] = client
        }
    }

    func stopMonitoringAll() {
        locationManager.monitoredRegions.forEach { locationManager.stopMonitoring(for: $0) }
        registeredClients.removeAll()
    }

    nonisolated private func extractClientId(from identifier: String) -> String? {
        guard identifier.hasPrefix("geofence_") else { return nil }
        return String(identifier.dropFirst("geofence_".count))
    }
}

// MARK: - CLLocationManagerDelegate

extension GeofencingManager: CLLocationManagerDelegate {
    nonisolated func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        Task { @MainActor in
            self.authorizationStatus = manager.authorizationStatus
        }
    }

    nonisolated func locationManager(_ manager: CLLocationManager, didEnterRegion region: CLRegion) {
        guard let clientId = extractClientId(from: region.identifier) else { return }
        Task { @MainActor in
            guard let client = self.registeredClients[clientId] else { return }

            // Collect all clients at the same approximate address (within 10m)
            let sameLocation = self.registeredClients.values.filter { other in
                let otherCoord = CLLocation(latitude: other.latitude, longitude: other.longitude)
                let thisCoord = CLLocation(latitude: client.latitude, longitude: client.longitude)
                return otherCoord.distance(from: thisCoord) < 10
            }

            self.pendingClients = Array(sameLocation)
            HapticManager.shared.playGeofenceEntered()
        }
    }

    nonisolated func locationManager(_ manager: CLLocationManager, monitoringDidFailFor region: CLRegion?, withError error: Error) {
        // Silently log; geofencing is best-effort on Watch
    }
}
