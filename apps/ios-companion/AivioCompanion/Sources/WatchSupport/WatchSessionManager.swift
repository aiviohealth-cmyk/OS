import Foundation
import WatchConnectivity
import Combine

/// iPhone-side WatchConnectivity handler.
/// Receives Einsatz events from the Watch and forwards audio chunks to the API.
@MainActor
final class WatchSessionManager: NSObject, ObservableObject {
    static let shared = WatchSessionManager()

    @Published var lastEinsatzEvent: EinsatzWatchEvent?
    @Published var pendingChunkUploads: Int = 0

    private var cancellables = Set<AnyCancellable>()

    private override init() {
        super.init()
        guard WCSession.isSupported() else { return }
        WCSession.default.delegate = self
        WCSession.default.activate()
    }

    // MARK: - Tour push → Watch

    func pushTourData(_ tour: Tour) {
        guard WCSession.default.activationState == .activated else { return }
        guard let data = try? JSONEncoder().encode(tour) else { return }
        let context: [String: Any] = ["tourData": data]
        try? WCSession.default.updateApplicationContext(context)
    }
}

// MARK: - WCSessionDelegate (iPhone)

extension WatchSessionManager: WCSessionDelegate {
    nonisolated func session(_ session: WCSession, activationDidCompleteWith activationState: WCSessionActivationState, error: Error?) {}

    nonisolated func sessionDidBecomeInactive(_ session: WCSession) {}
    nonisolated func sessionDidDeactivate(_ session: WCSession) {
        session.activate()
    }

    nonisolated func session(_ session: WCSession, didReceiveMessage message: [String: Any]) {
        Task { @MainActor in
            self.handleMessage(message)
        }
    }

    nonisolated func session(_ session: WCSession, didReceiveUserInfo userInfo: [String: Any]) {
        guard let payloadStr = userInfo["payload"] as? String,
              let data = payloadStr.data(using: .utf8),
              let message = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else { return }
        Task { @MainActor in
            self.handleMessage(message)
        }
    }

    nonisolated func session(_ session: WCSession, didReceive file: WCSessionFile) {
        Task { @MainActor in
            await self.handleChunkTransfer(file)
        }
    }

    // MARK: - Message handling

    @MainActor
    private func handleMessage(_ message: [String: Any]) {
        guard let action = message["action"] as? String else { return }
        switch action {
        case "einsatz_started":
            guard let einsatzId = message["einsatzId"] as? String,
                  let clientId = message["clientId"] as? String,
                  let ts = message["startedAt"] as? TimeInterval else { return }
            let event = EinsatzWatchEvent(
                type: .started,
                einsatzId: einsatzId,
                clientId: clientId,
                timestamp: Date(timeIntervalSince1970: ts)
            )
            lastEinsatzEvent = event
            NotificationCenter.default.post(name: .einsatzStartedOnWatch, object: event)

        case "einsatz_ended":
            guard let einsatzId = message["einsatzId"] as? String,
                  let ts = message["endedAt"] as? TimeInterval else { return }
            let event = EinsatzWatchEvent(
                type: .ended,
                einsatzId: einsatzId,
                clientId: nil,
                timestamp: Date(timeIntervalSince1970: ts)
            )
            lastEinsatzEvent = event
            NotificationCenter.default.post(name: .einsatzEndedOnWatch, object: event)

        case "summary_released":
            guard let einsatzId = message["einsatzId"] as? String,
                  let b64 = message["summaryItems"] as? String,
                  let data = Data(base64Encoded: b64),
                  let items = try? JSONDecoder().decode([SummaryItem].self, from: data) else { return }
            NotificationCenter.default.post(
                name: .summaryReleasedOnWatch,
                object: ["einsatzId": einsatzId, "items": items]
            )

        case "requestTourData":
            NotificationCenter.default.post(name: .watchRequestedTourSync, object: nil)

        default:
            break
        }
    }

    @MainActor
    private func handleChunkTransfer(_ file: WCSessionFile) async {
        guard let einsatzId = file.metadata?["einsatzId"] as? String,
              let chunkId = file.metadata?["chunkId"] as? String,
              let chunkIndex = file.metadata?["chunkIndex"] as? Int else { return }

        let destURL = audioChunkDestination(einsatzId: einsatzId, chunkId: chunkId)
        try? FileManager.default.copyItem(at: file.fileURL, to: destURL)

        pendingChunkUploads += 1
        NotificationCenter.default.post(
            name: .audioChunkReceived,
            object: ["einsatzId": einsatzId, "chunkId": chunkId, "chunkIndex": chunkIndex, "url": destURL]
        )
        pendingChunkUploads = max(0, pendingChunkUploads - 1)
    }

    private func audioChunkDestination(einsatzId: String, chunkId: String) -> URL {
        let docs = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
        let dir = docs.appendingPathComponent("watch_chunks/\(einsatzId)", isDirectory: true)
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        return dir.appendingPathComponent("\(chunkId).m4a")
    }
}

// MARK: - Event types

struct EinsatzWatchEvent {
    enum EventType { case started, ended }
    let type: EventType
    let einsatzId: String
    let clientId: String?
    let timestamp: Date
}

extension Notification.Name {
    static let einsatzStartedOnWatch   = Notification.Name("aivio.einsatzStartedOnWatch")
    static let einsatzEndedOnWatch     = Notification.Name("aivio.einsatzEndedOnWatch")
    static let summaryReleasedOnWatch  = Notification.Name("aivio.summaryReleasedOnWatch")
    static let watchRequestedTourSync  = Notification.Name("aivio.watchRequestedTourSync")
    static let audioChunkReceived      = Notification.Name("aivio.audioChunkReceived")
}
