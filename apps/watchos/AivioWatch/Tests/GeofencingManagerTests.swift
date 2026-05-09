import XCTest
import CoreLocation
@testable import AivioWatch

final class GeofencingManagerTests: XCTestCase {

    func test_geofenceRegion_usesCorrectRadius() {
        let client = Client(
            id: "c1",
            name: "Max Mustermann",
            address: "Musterstraße 1, 50667 Köln",
            latitude: 50.938361,
            longitude: 6.959974,
            plannedServices: [],
            tourEntryId: "t1"
        )
        let region = client.geofenceRegion()
        XCTAssertEqual(region.radius, 80)
        XCTAssertEqual(region.identifier, "geofence_c1")
        XCTAssertTrue(region.notifyOnEntry)
        XCTAssertFalse(region.notifyOnExit)
    }

    func test_multipleClientsAtSameAddress_allDetected() {
        let coord = (lat: 50.938361, lon: 6.959974)
        let clients = [
            Client(id: "c1", name: "A", address: "Str 1", latitude: coord.lat, longitude: coord.lon, plannedServices: [], tourEntryId: "t1"),
            // ~1.1 m north — well within the 10 m same-address threshold
            Client(id: "c2", name: "B", address: "Str 1", latitude: coord.lat + 0.00001, longitude: coord.lon, plannedServices: [], tourEntryId: "t2"),
            // ~1.1 km north — outside the 10 m threshold, must NOT appear
            Client(id: "c3", name: "C", address: "Str 2", latitude: coord.lat + 0.01, longitude: coord.lon, plannedServices: [], tourEntryId: "t3")
        ]
        let reference = CLLocation(latitude: coord.lat, longitude: coord.lon)
        let sameLocation = clients.filter { client in
            CLLocation(latitude: client.latitude, longitude: client.longitude).distance(from: reference) < 10
        }
        XCTAssertEqual(sameLocation.count, 2)
        XCTAssertTrue(sameLocation.contains { $0.id == "c1" })
        XCTAssertTrue(sameLocation.contains { $0.id == "c2" })
        XCTAssertFalse(sameLocation.contains { $0.id == "c3" })
    }
}

final class EinsatzStoreTests: XCTestCase {

    func test_startEinsatz_setsActiveEinsatz() {
        let store = EinsatzStore()
        let client = makeClient()
        let einsatz = store.startEinsatz(client: client)
        XCTAssertNotNil(store.activeEinsatz)
        XCTAssertEqual(store.activeEinsatz?.clientId, client.id)
        XCTAssertEqual(einsatz.status, .active)
    }

    func test_endEinsatz_movesToPendingSummary() {
        let store = EinsatzStore()
        _ = store.startEinsatz(client: makeClient())
        store.endEinsatz()
        XCTAssertNil(store.activeEinsatz)
        XCTAssertNotNil(store.pendingSummary)
        XCTAssertEqual(store.pendingSummary?.status, .summaryPending)
    }

    func test_confirmAll_setsAllItemsConfirmed() {
        let store = EinsatzStore()
        _ = store.startEinsatz(client: makeClientWithServices())
        store.endEinsatz()
        store.confirmAll()
        store.pendingSummary?.summaryItems.forEach { item in
            XCTAssertEqual(item.status, .confirmed)
        }
    }

    private func makeClient() -> Client {
        Client(id: "c1", name: "Test", address: "Str 1", latitude: 0, longitude: 0, plannedServices: [], tourEntryId: "t1")
    }

    private func makeClientWithServices() -> Client {
        let services = [
            PlannedService(id: "s1", code: "LK1", name: "Körperpflege", scheduledMinutes: 30, status: .unconfirmed),
            PlannedService(id: "s2", code: "LK2", name: "Medikamente", scheduledMinutes: 10, status: .unconfirmed)
        ]
        return Client(id: "c1", name: "Test", address: "Str 1", latitude: 0, longitude: 0, plannedServices: services, tourEntryId: "t1")
    }
}
