import Foundation
import CoreLocation

// MARK: - Client

struct Client: Identifiable, Codable, Hashable {
    let id: String
    let name: String
    let address: String
    let latitude: Double
    let longitude: Double
    var plannedServices: [PlannedService]
    var tourEntryId: String

    var coordinate: CLLocationCoordinate2D {
        CLLocationCoordinate2D(latitude: latitude, longitude: longitude)
    }

    func geofenceRegion(radius: Double = 80) -> CLCircularRegion {
        let region = CLCircularRegion(
            center: coordinate,
            radius: radius,
            identifier: "geofence_\(id)"
        )
        region.notifyOnEntry = true
        region.notifyOnExit = false
        return region
    }
}

// MARK: - PlannedService

struct PlannedService: Identifiable, Codable, Hashable {
    let id: String
    let code: String
    let name: String
    let scheduledMinutes: Int
    var status: ServiceStatus

    enum ServiceStatus: String, Codable {
        case confirmed       // ✅
        case extra           // ⚡ additional detected
        case unconfirmed     // ❓
        case notPerformed    // ❌
    }
}

// MARK: - Tour

struct Tour: Codable {
    let id: String
    let date: Date
    let caregiverId: String
    var clients: [Client]
    var syncedAt: Date
}

// MARK: - Serialisable CLLocationCoordinate2D wrapper

struct SerializableCoordinate: Codable {
    let latitude: Double
    let longitude: Double

    init(_ coordinate: CLLocationCoordinate2D) {
        self.latitude = coordinate.latitude
        self.longitude = coordinate.longitude
    }
}
