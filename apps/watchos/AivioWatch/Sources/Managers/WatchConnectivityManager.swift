import Foundation
import WatchConnectivity

@MainActor
final class WatchConnectivityManager: NSObject, ObservableObject {
    @Published var isReachable = false
    @Published var pendingTransferCount = 0

    private var session: WCSession?
    private var transferQueue: [RecordingChunk] = []

    private static let transferQueueKey = "aivio_wc_transfer_queue"

    override init() {
        super.init()
        restoreTransferQueue()
        guard WCSession.isSupported() else { return }
        let session = WCSession.default
        session.delegate = self
        session.activate()
        self.session = session
    }

    // MARK: - Tour sync from iPhone → Watch

    func requestTourSync() {
        guard let session, session.activationState == .activated else { return }
        session.sendMessage(["action": "requestTourData"], replyHandler: nil)
    }

    // MARK: - Einsatz status → iPhone

    func sendEinsatzStarted(einsatzId: String, clientId: String, startedAt: Date) {
        let payload: [String: Any] = [
            "action": "einsatz_started",
            "einsatzId": einsatzId,
            "clientId": clientId,
            "startedAt": startedAt.timeIntervalSince1970
        ]
        sendOrQueue(payload)
    }

    func sendEinsatzEnded(einsatzId: String, endedAt: Date) {
        let payload: [String: Any] = [
            "action": "einsatz_ended",
            "einsatzId": einsatzId,
            "endedAt": endedAt.timeIntervalSince1970
        ]
        sendOrQueue(payload)
    }

    func sendSummaryReleased(einsatzId: String, summaryItems: [SummaryItem]) {
        guard let data = try? JSONEncoder().encode(summaryItems) else { return }
        let payload: [String: Any] = [
            "action": "summary_released",
            "einsatzId": einsatzId,
            "summaryItems": data.base64EncodedString()
        ]
        sendOrQueue(payload)
    }

    // MARK: - Audio chunk transfer

    func transferChunk(_ chunk: RecordingChunk) {
        guard FileManager.default.fileExists(atPath: chunk.localURL.path) else { return }
        guard let session, session.activationState == .activated else {
            transferQueue.append(chunk)
            persistTransferQueue()
            return
        }

        let metadata: [String: Any] = [
            "einsatzId": chunk.einsatzId,
            "chunkId": chunk.id,
            "chunkIndex": chunk.chunkIndex
        ]
        session.transferFile(chunk.localURL, metadata: metadata)
        pendingTransferCount += 1
    }

    func flushPendingTransfers() {
        let toFlush = transferQueue
        transferQueue.removeAll()
        persistTransferQueue()
        toFlush.forEach { transferChunk($0) }
    }

    // MARK: - Private helpers

    private func persistTransferQueue() {
        if let data = try? JSONEncoder().encode(transferQueue) {
            UserDefaults.standard.set(data, forKey: Self.transferQueueKey)
        }
    }

    private func restoreTransferQueue() {
        guard let data = UserDefaults.standard.data(forKey: Self.transferQueueKey),
              let chunks = try? JSONDecoder().decode([RecordingChunk].self, from: data) else { return }
        transferQueue = chunks
    }

    private func sendOrQueue(_ message: [String: Any]) {
        guard let session, session.activationState == .activated else { return }
        if session.isReachable {
            session.sendMessage(message, replyHandler: nil)
        } else {
            // Background transfer for non-real-time data
            if let data = try? JSONSerialization.data(withJSONObject: message),
               let str = String(data: data, encoding: .utf8) {
                session.transferUserInfo(["payload": str])
            }
        }
    }
}

// MARK: - WCSessionDelegate

extension WatchConnectivityManager: WCSessionDelegate {
    nonisolated func session(_ session: WCSession, activationDidCompleteWith activationState: WCSessionActivationState, error: Error?) {
        Task { @MainActor in
            self.isReachable = session.isReachable
            if activationState == .activated {
                self.flushPendingTransfers()
            }
        }
    }

    nonisolated func sessionReachabilityDidChange(_ session: WCSession) {
        Task { @MainActor in
            self.isReachable = session.isReachable
            if session.isReachable {
                self.flushPendingTransfers()
            }
        }
    }

    nonisolated func session(_ session: WCSession, didReceiveApplicationContext applicationContext: [String: Any]) {
        // Receive updated tour data pushed from iPhone
        Task { @MainActor in
            NotificationCenter.default.post(name: .tourContextUpdated, object: applicationContext)
        }
    }

    nonisolated func session(_ session: WCSession, didFinish fileTransfer: WCSessionFileTransfer, error: Error?) {
        Task { @MainActor in
            self.pendingTransferCount = max(0, self.pendingTransferCount - 1)
        }
    }
}

extension Notification.Name {
    static let tourContextUpdated = Notification.Name("aivio.tourContextUpdated")
}
