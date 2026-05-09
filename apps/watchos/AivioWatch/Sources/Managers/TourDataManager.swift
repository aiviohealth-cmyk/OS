import Foundation
import Combine

@MainActor
final class TourDataManager: ObservableObject {
    @Published var todayTour: Tour?
    @Published var isLoading = false
    @Published var lastSyncedAt: Date?

    private static let tourStorageKey = "aivio_today_tour"
    private var cancellables = Set<AnyCancellable>()

    init() {
        loadFromDisk()
        observeTourContext()
    }

    func clients(nearCoordinate latitude: Double, longitude: Double, withinMeters: Double = 10) -> [Client] {
        guard let tour = todayTour else { return [] }
        let targetLoc = CLLocationMock(latitude: latitude, longitude: longitude)
        return tour.clients.filter { client in
            let dist = targetLoc.distance(to: CLLocationMock(latitude: client.latitude, longitude: client.longitude))
            return dist <= withinMeters
        }
    }

    func client(forRegionId regionId: String) -> Client? {
        let clientId = regionId.hasPrefix("geofence_") ? String(regionId.dropFirst("geofence_".count)) : regionId
        return todayTour?.clients.first { $0.id == clientId }
    }

    // MARK: - Private

    private func observeTourContext() {
        NotificationCenter.default
            .publisher(for: .tourContextUpdated)
            .sink { [weak self] notification in
                guard let self,
                      let context = notification.object as? [String: Any],
                      let data = context["tourData"] as? Data else { return }
                Task { @MainActor in
                    self.ingestTourData(data)
                }
            }
            .store(in: &cancellables)
    }

    private func ingestTourData(_ data: Data) {
        guard let tour = try? JSONDecoder().decode(Tour.self, from: data) else { return }
        guard Calendar.current.isDateInToday(tour.date) else { return }
        todayTour = tour
        lastSyncedAt = Date()
        saveToDisk(tour)
    }

    private func saveToDisk(_ tour: Tour) {
        guard let data = try? JSONEncoder().encode(tour) else { return }
        UserDefaults.standard.set(data, forKey: Self.tourStorageKey)
    }

    private func loadFromDisk() {
        guard let data = UserDefaults.standard.data(forKey: Self.tourStorageKey),
              let tour = try? JSONDecoder().decode(Tour.self, from: data) else { return }
        // Only restore if it's today's tour
        let calendar = Calendar.current
        if calendar.isDateInToday(tour.date) {
            todayTour = tour
            lastSyncedAt = tour.syncedAt
        }
    }
}

// Minimal distance helper (avoids importing CoreLocation in manager tests)
private struct CLLocationMock {
    let latitude: Double
    let longitude: Double

    func distance(to other: CLLocationMock) -> Double {
        let latDiff = (other.latitude - latitude) * 111_320
        let lonDiff = (other.longitude - longitude) * 111_320 * cos(latitude * .pi / 180)
        return sqrt(latDiff * latDiff + lonDiff * lonDiff)
    }
}
