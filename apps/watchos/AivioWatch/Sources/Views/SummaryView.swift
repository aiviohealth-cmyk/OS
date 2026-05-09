import SwiftUI

struct SummaryView: View {
    @Binding var einsatz: Einsatz
    let onRelease: () -> Void
    let onRequestCorrection: () -> Void

    var body: some View {
        NavigationStack {
            ScrollView {
                LazyVStack(spacing: 0) {
                    ForEach($einsatz.summaryItems) { $item in
                        SummaryItemRow(item: $item)
                        Divider()
                    }

                    VStack(spacing: 10) {
                        Button {
                            onRelease()
                        } label: {
                            Label("Alle freigeben", systemImage: "checkmark.circle.fill")
                                .frame(maxWidth: .infinity, minHeight: 44)
                        }
                        .buttonStyle(.borderedProminent)
                        .tint(.green)

                        Button {
                            onRequestCorrection()
                        } label: {
                            Label("Korrigieren", systemImage: "pencil.circle")
                                .frame(maxWidth: .infinity, minHeight: 44)
                        }
                        .buttonStyle(.bordered)
                        .tint(.orange)
                    }
                    .padding(.top, 8)
                }
                .padding(.horizontal, 4)
            }
            .navigationTitle("Zusammenfassung")
            .navigationBarTitleDisplayMode(.inline)
        }
    }
}

// MARK: - SummaryItemRow

private struct SummaryItemRow: View {
    @Binding var item: SummaryItem

    var body: some View {
        HStack(spacing: 8) {
            Text(statusIcon(item.status))
                .font(.body)

            VStack(alignment: .leading, spacing: 1) {
                Text(item.serviceName)
                    .font(.footnote)
                    .foregroundStyle(.primary)
                    .lineLimit(2)

                if let comment = item.comment, !comment.isEmpty {
                    Text(comment)
                        .font(.caption2)
                        .foregroundStyle(.secondary)
                        .lineLimit(1)
                }
            }

            Spacer(minLength: 0)
        }
        .padding(.vertical, 6)
        .contentShape(Rectangle())
        .onTapGesture {
            cycleStatus()
        }
    }

    private func statusIcon(_ status: PlannedService.ServiceStatus) -> String {
        switch status {
        case .confirmed:    return "✅"
        case .extra:        return "⚡"
        case .unconfirmed:  return "❓"
        case .notPerformed: return "❌"
        }
    }

    private func cycleStatus() {
        switch item.status {
        case .confirmed:    item.status = .notPerformed
        case .extra:        item.status = .confirmed
        case .unconfirmed:  item.status = .confirmed
        case .notPerformed: item.status = .confirmed
        }
        item.confirmedByUser = true
        HapticManager.shared.playConfirmation()
    }
}

// MARK: - Voice-driven correction summary

struct VoiceSummaryView: View {
    @Binding var einsatz: Einsatz
    let onDone: () -> Void

    @State private var isRecordingVoice = false
    @State private var voiceHint = "\"Alles korrekt, außer …\""

    var body: some View {
        VStack(spacing: 12) {
            Image(systemName: isRecordingVoice ? "waveform.circle.fill" : "mic.circle")
                .font(.system(size: 44))
                .foregroundStyle(isRecordingVoice ? .green : .secondary)
                .onTapGesture {
                    isRecordingVoice.toggle()
                    if isRecordingVoice {
                        HapticManager.shared.playEinsatzStarted()
                    }
                }

            Text(voiceHint)
                .font(.caption)
                .foregroundStyle(.secondary)
                .multilineTextAlignment(.center)

            Button("Fertig", action: onDone)
                .buttonStyle(.borderedProminent)
                .frame(maxWidth: .infinity, minHeight: 44)
        }
        .padding()
        .navigationTitle("Spracheingabe")
    }
}
