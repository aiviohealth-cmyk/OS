import Foundation
import Combine

@MainActor
final class EinsatzStore: ObservableObject {
    @Published var activeEinsatz: Einsatz?
    @Published var pendingSummary: Einsatz?

    private static let activeKey = "aivio_active_einsatz"

    init() {
        restoreActiveEinsatz()
    }

    func startEinsatz(client: Client) -> Einsatz {
        let einsatz = Einsatz(
            id: UUID().uuidString,
            clientId: client.id,
            clientName: client.name,
            tourEntryId: client.tourEntryId,
            startedAt: Date(),
            endedAt: nil,
            recordingChunks: [],
            summaryItems: client.plannedServices.map { service in
                SummaryItem(
                    id: UUID().uuidString,
                    serviceCode: service.code,
                    serviceName: service.name,
                    status: .unconfirmed,
                    comment: nil,
                    confirmedByUser: false
                )
            },
            status: .active
        )
        activeEinsatz = einsatz
        persist(einsatz)
        return einsatz
    }

    func endEinsatz() {
        guard var einsatz = activeEinsatz else { return }
        einsatz.endedAt = Date()
        einsatz.status = .summaryPending
        pendingSummary = einsatz
        activeEinsatz = nil
        persist(einsatz)
    }

    func releaseSummary(einsatz: Einsatz) {
        var released = einsatz
        released.status = .released
        persist(released)
        pendingSummary = nil
    }

    func updateSummaryItem(id: String, status: PlannedService.ServiceStatus, comment: String? = nil) {
        guard var einsatz = pendingSummary else { return }
        if let idx = einsatz.summaryItems.firstIndex(where: { $0.id == id }) {
            einsatz.summaryItems[idx].status = status
            einsatz.summaryItems[idx].comment = comment
            einsatz.summaryItems[idx].confirmedByUser = true
        }
        pendingSummary = einsatz
        persist(einsatz)
    }

    func confirmAll() {
        guard var einsatz = pendingSummary else { return }
        for idx in einsatz.summaryItems.indices {
            if einsatz.summaryItems[idx].status != .notPerformed {
                einsatz.summaryItems[idx].status = .confirmed
                einsatz.summaryItems[idx].confirmedByUser = true
            }
        }
        pendingSummary = einsatz
    }

    // MARK: - Persistence (survives BLE drop / Watch restart mid-Einsatz)

    private func persist(_ einsatz: Einsatz) {
        guard let data = try? JSONEncoder().encode(einsatz) else { return }
        UserDefaults.standard.set(data, forKey: Self.activeKey)
    }

    private func clearActiveFromDisk() {
        UserDefaults.standard.removeObject(forKey: Self.activeKey)
    }

    private func restoreActiveEinsatz() {
        guard let data = UserDefaults.standard.data(forKey: Self.activeKey),
              var einsatz = try? JSONDecoder().decode(Einsatz.self, from: data) else { return }
        switch einsatz.status {
        case .active:
            activeEinsatz = einsatz
        case .summaryPending:
            pendingSummary = einsatz
        case .released:
            // WC transferUserInfo already queued delivery — just clear from disk
            clearActiveFromDisk()
        default:
            clearActiveFromDisk()
        }
    }
}
