import SwiftUI

struct EinsatzActiveView: View {
    let einsatz: Einsatz
    let onEnd: () -> Void

    @State private var elapsed: TimeInterval = 0
    @State private var micPulse = false
    private let timer = Timer.publish(every: 1, on: .main, in: .common).autoconnect()

    var body: some View {
        VStack(spacing: 12) {
            // Running mic indicator
            ZStack {
                Circle()
                    .fill(.green.opacity(0.2))
                    .frame(width: 56, height: 56)
                    .scaleEffect(micPulse ? 1.15 : 1.0)
                    .animation(.easeInOut(duration: 1.2).repeatForever(autoreverses: true), value: micPulse)

                Image(systemName: "mic.fill")
                    .font(.title2)
                    .foregroundStyle(.green)
            }

            Text(einsatz.clientName)
                .font(.headline)
                .multilineTextAlignment(.center)
                .lineLimit(2)

            Text(formattedDuration(elapsed))
                .font(.system(.title3, design: .monospaced))
                .foregroundStyle(.primary)

            Spacer(minLength: 4)

            Button(role: .destructive) {
                onEnd()
            } label: {
                Label("Einsatz beenden", systemImage: "stop.circle.fill")
                    .frame(maxWidth: .infinity, minHeight: 44)
            }
            .buttonStyle(.borderedProminent)
            .tint(.red)
        }
        .padding()
        .onAppear {
            elapsed = -einsatz.startedAt.timeIntervalSinceNow
            micPulse = true
        }
        .onReceive(timer) { _ in
            elapsed = -einsatz.startedAt.timeIntervalSinceNow
        }
    }

    private func formattedDuration(_ seconds: TimeInterval) -> String {
        let totalSeconds = max(0, Int(seconds))
        let h = totalSeconds / 3600
        let m = (totalSeconds % 3600) / 60
        let s = totalSeconds % 60
        if h > 0 {
            return String(format: "%d:%02d:%02d", h, m, s)
        }
        return String(format: "%02d:%02d", m, s)
    }
}
