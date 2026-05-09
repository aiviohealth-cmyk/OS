import Foundation
import AVFoundation
import WatchKit

@MainActor
final class AudioRecordingManager: NSObject, ObservableObject {
    @Published var isRecording = false
    @Published var currentChunkIndex = 0
    @Published var recordingError: RecordingError?

    private var audioSession: AVAudioSession = .sharedInstance()
    private var audioRecorder: AVAudioRecorder?
    private var chunkTimer: Timer?
    private var currentEinsatzId: String?
    private var pendingChunks: [RecordingChunk] = []

    static let chunkDurationSeconds: TimeInterval = 5 * 60  // 5 minutes

    enum RecordingError: Error, LocalizedError {
        case sessionSetupFailed(Error)
        case recorderSetupFailed(Error)
        case permissionDenied
        case storageUnavailable

        var errorDescription: String? {
            switch self {
            case .sessionSetupFailed(let e): return "Audio-Session Fehler: \(e.localizedDescription)"
            case .recorderSetupFailed(let e): return "Aufnahme-Fehler: \(e.localizedDescription)"
            case .permissionDenied: return "Mikrofon-Zugriff verweigert"
            case .storageUnavailable: return "Speicher nicht verfügbar"
            }
        }
    }

    func startRecording(einsatzId: String) async {
        currentEinsatzId = einsatzId
        currentChunkIndex = 0
        pendingChunks = []
        restoreRecordingState()
        await startChunk()
    }

    func stopRecording() async -> [RecordingChunk] {
        chunkTimer?.invalidate()
        chunkTimer = nil
        audioRecorder?.stop()
        audioRecorder = nil
        isRecording = false
        try? audioSession.setActive(false)
        persistRecordingState()
        let chunks = pendingChunks
        return chunks
    }

    func getUnsentChunks() -> [RecordingChunk] {
        pendingChunks.filter { $0.transferState == .pending || $0.transferState == .failed }
    }

    // MARK: - Private

    private func startChunk() async {
        guard let einsatzId = currentEinsatzId else { return }

        do {
            try audioSession.setCategory(.record, mode: .default, options: [.allowBluetooth])
            try audioSession.setActive(true)
        } catch {
            recordingError = .sessionSetupFailed(error)
            return
        }

        guard audioSession.recordPermission == .granted else {
            recordingError = .permissionDenied
            return
        }

        let chunkId = UUID().uuidString
        guard let url = chunkURL(einsatzId: einsatzId, chunkId: chunkId) else {
            recordingError = .storageUnavailable
            return
        }

        let settings: [String: Any] = [
            AVFormatIDKey: Int(kAudioFormatMPEG4AAC),
            AVSampleRateKey: 16000,
            AVNumberOfChannelsKey: 1,
            AVEncoderAudioQualityKey: AVAudioQuality.medium.rawValue
        ]

        do {
            let recorder = try AVAudioRecorder(url: url, settings: settings)
            recorder.delegate = self
            recorder.record()
            audioRecorder = recorder
            isRecording = true
        } catch {
            recordingError = .recorderSetupFailed(error)
            return
        }

        let chunk = RecordingChunk(
            id: chunkId,
            einsatzId: einsatzId,
            chunkIndex: currentChunkIndex,
            localURL: url,
            transferState: .pending,
            createdAt: Date()
        )
        pendingChunks.append(chunk)
        persistRecordingState()

        chunkTimer = Timer.scheduledTimer(withTimeInterval: Self.chunkDurationSeconds, repeats: false) { [weak self] _ in
            Task { @MainActor [weak self] in
                await self?.rotateChunk()
            }
        }
    }

    private func rotateChunk() async {
        audioRecorder?.stop()
        currentChunkIndex += 1
        await startChunk()
    }

    private func chunkURL(einsatzId: String, chunkId: String) -> URL? {
        guard let docsURL = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask).first else {
            return nil
        }
        let dir = docsURL.appendingPathComponent("recordings/\(einsatzId)", isDirectory: true)
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        return dir.appendingPathComponent("\(chunkId).m4a")
    }

    // Persist recording state so it survives BLE interruptions / watch relaunch
    private func persistRecordingState() {
        guard let einsatzId = currentEinsatzId else { return }
        let stateKey = "recording_state_\(einsatzId)"
        if let data = try? JSONEncoder().encode(pendingChunks) {
            UserDefaults.standard.set(data, forKey: stateKey)
        }
        UserDefaults.standard.set(currentChunkIndex, forKey: "chunk_index_\(einsatzId)")
    }

    private func restoreRecordingState() {
        guard let einsatzId = currentEinsatzId else { return }
        let stateKey = "recording_state_\(einsatzId)"
        if let data = UserDefaults.standard.data(forKey: stateKey),
           let chunks = try? JSONDecoder().decode([RecordingChunk].self, from: data) {
            pendingChunks = chunks
            currentChunkIndex = UserDefaults.standard.integer(forKey: "chunk_index_\(einsatzId)")
        }
    }
}

// MARK: - AVAudioRecorderDelegate

extension AudioRecordingManager: AVAudioRecorderDelegate {
    nonisolated func audioRecorderDidFinishRecording(_ recorder: AVAudioRecorder, successfully flag: Bool) {
        if !flag {
            Task { @MainActor in
                // Mark the failed chunk so corrupt files are never transferred
                if let lastIdx = self.pendingChunks.indices.last {
                    self.pendingChunks[lastIdx].transferState = .failed
                    self.persistRecordingState()
                }
                await self.startChunk()
            }
        }
    }
}
