import Foundation

// MARK: - Einsatz (deployment)

struct Einsatz: Identifiable, Codable {
    let id: String
    let clientId: String
    let clientName: String
    let tourEntryId: String
    var startedAt: Date
    var endedAt: Date?
    var recordingChunks: [RecordingChunk]
    var summaryItems: [SummaryItem]
    var status: EinsatzStatus

    var duration: TimeInterval {
        (endedAt ?? Date()).timeIntervalSince(startedAt)
    }
}

enum EinsatzStatus: String, Codable {
    case active
    case summaryPending
    case released
    case correcting
}

// MARK: - RecordingChunk

struct RecordingChunk: Identifiable, Codable {
    let id: String
    let einsatzId: String
    let chunkIndex: Int
    let localURL: URL
    var transferState: TransferState
    var createdAt: Date

    enum TransferState: String, Codable {
        case pending
        case transferring
        case transferred
        case failed
    }
}

// MARK: - SummaryItem

struct SummaryItem: Identifiable, Codable {
    let id: String
    let serviceCode: String
    let serviceName: String
    var status: PlannedService.ServiceStatus
    var comment: String?
    var confirmedByUser: Bool
}

// MARK: - Summary Voice Command

struct VoiceCommandResult: Codable {
    let rawTranscript: String
    var extractedExceptions: [String]
    var processedAt: Date
}
