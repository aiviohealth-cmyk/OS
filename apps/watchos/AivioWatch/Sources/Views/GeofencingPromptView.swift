import SwiftUI

struct GeofencingPromptView: View {
    let clients: [Client]
    let onStart: (Client) -> Void
    let onDismiss: () -> Void

    var body: some View {
        if clients.count == 1 {
            SingleClientPrompt(client: clients[0], onStart: onStart, onDismiss: onDismiss)
        } else {
            MultiClientSelectionView(clients: clients, onStart: onStart, onDismiss: onDismiss)
        }
    }
}

// MARK: - Single client prompt

private struct SingleClientPrompt: View {
    let client: Client
    let onStart: (Client) -> Void
    let onDismiss: () -> Void

    var body: some View {
        VStack(spacing: 8) {
            Image(systemName: "mappin.circle.fill")
                .font(.title2)
                .foregroundStyle(.green)

            Text(client.name)
                .font(.headline)
                .multilineTextAlignment(.center)
                .lineLimit(2)

            Text("Einsatz beginnen?")
                .font(.footnote)
                .foregroundStyle(.secondary)

            HStack(spacing: 12) {
                Button {
                    onDismiss()
                } label: {
                    Image(systemName: "xmark")
                        .frame(maxWidth: .infinity, minHeight: 44)
                }
                .buttonStyle(.bordered)
                .tint(.red)

                Button {
                    onStart(client)
                } label: {
                    Image(systemName: "checkmark")
                        .frame(maxWidth: .infinity, minHeight: 44)
                }
                .buttonStyle(.borderedProminent)
                .tint(.green)
            }
        }
        .padding()
    }
}
