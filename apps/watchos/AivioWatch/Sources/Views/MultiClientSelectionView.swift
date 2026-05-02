import SwiftUI

struct MultiClientSelectionView: View {
    let clients: [Client]
    let onStart: (Client) -> Void
    let onDismiss: () -> Void

    var body: some View {
        NavigationStack {
            List {
                Section {
                    ForEach(clients) { client in
                        Button {
                            onStart(client)
                        } label: {
                            VStack(alignment: .leading, spacing: 2) {
                                Text(client.name)
                                    .font(.body)
                                    .foregroundStyle(.primary)
                                Text("\(client.plannedServices.count) Leistungen")
                                    .font(.caption2)
                                    .foregroundStyle(.secondary)
                            }
                            .frame(maxWidth: .infinity, alignment: .leading)
                            .padding(.vertical, 4)
                        }
                        .buttonStyle(.plain)
                    }
                } header: {
                    Text("Mehrere Klienten")
                        .font(.caption2)
                }
            }
            .navigationTitle("Einsatz beginnen")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Abbrechen", action: onDismiss)
                }
            }
        }
    }
}
