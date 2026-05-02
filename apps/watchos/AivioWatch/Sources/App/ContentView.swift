import SwiftUI

struct ContentView: View {
    @EnvironmentObject var geofencingManager: GeofencingManager
    @EnvironmentObject var einsatzStore: EinsatzStore
    @EnvironmentObject var audioRecordingManager: AudioRecordingManager
    @EnvironmentObject var watchConnectivity: WatchConnectivityManager
    @EnvironmentObject var tourDataManager: TourDataManager

    @State private var showGeofencePrompt = false
    @State private var showSummaryCorrection = false

    var body: some View {
        Group {
            if let einsatz = einsatzStore.activeEinsatz {
                EinsatzActiveView(einsatz: einsatz) {
                    endEinsatz()
                }
            } else if var summary = einsatzStore.pendingSummary {
                SummaryView(
                    einsatz: Binding(
                        get: { einsatzStore.pendingSummary ?? summary },
                        set: { einsatzStore.pendingSummary = $0 }
                    ),
                    onRelease: {
                        releaseAll()
                    },
                    onRequestCorrection: {
                        showSummaryCorrection = true
                    }
                )
                .sheet(isPresented: $showSummaryCorrection) {
                    VoiceSummaryView(
                        einsatz: Binding(
                            get: { einsatzStore.pendingSummary ?? summary },
                            set: { einsatzStore.pendingSummary = $0 }
                        )
                    ) {
                        showSummaryCorrection = false
                        releaseAll()
                    }
                }
            } else {
                IdleView()
            }
        }
        .sheet(isPresented: $showGeofencePrompt) {
            GeofencingPromptView(
                clients: geofencingManager.pendingClients,
                onStart: { client in
                    showGeofencePrompt = false
                    startEinsatz(client: client)
                },
                onDismiss: {
                    showGeofencePrompt = false
                    geofencingManager.pendingClients = []
                }
            )
        }
        .onChange(of: geofencingManager.pendingClients) { _, newClients in
            if !newClients.isEmpty && einsatzStore.activeEinsatz == nil {
                showGeofencePrompt = true
            }
        }
        .task {
            geofencingManager.requestAuthorization()
            watchConnectivity.requestTourSync()
        }
        .onChange(of: tourDataManager.todayTour) { _, tour in
            if let tour {
                geofencingManager.registerClients(tour.clients)
            }
        }
    }

    // MARK: - Actions

    private func startEinsatz(client: Client) {
        let einsatz = einsatzStore.startEinsatz(client: client)
        HapticManager.shared.playEinsatzStarted()
        watchConnectivity.sendEinsatzStarted(
            einsatzId: einsatz.id,
            clientId: client.id,
            startedAt: einsatz.startedAt
        )
        Task {
            await audioRecordingManager.startRecording(einsatzId: einsatz.id)
        }
    }

    private func endEinsatz() {
        guard let einsatz = einsatzStore.activeEinsatz else { return }
        HapticManager.shared.playEinsatzEnded()
        watchConnectivity.sendEinsatzEnded(einsatzId: einsatz.id, endedAt: Date())
        einsatzStore.endEinsatz()
        Task {
            let chunks = await audioRecordingManager.stopRecording()
            chunks.forEach { watchConnectivity.transferChunk($0) }
        }
    }

    private func releaseAll() {
        einsatzStore.confirmAll()
        guard let einsatz = einsatzStore.pendingSummary else { return }
        watchConnectivity.sendSummaryReleased(einsatzId: einsatz.id, summaryItems: einsatz.summaryItems)
        einsatzStore.releaseSummary(einsatz: einsatz)
        HapticManager.shared.playConfirmation()
    }
}

// MARK: - Idle state

private struct IdleView: View {
    @EnvironmentObject var tourDataManager: TourDataManager

    var body: some View {
        VStack(spacing: 8) {
            Image(systemName: "person.wave.2.fill")
                .font(.title)
                .foregroundStyle(.green)

            Text("Bereit")
                .font(.headline)

            if let syncedAt = tourDataManager.lastSyncedAt {
                Text("Tour geladen")
                    .font(.caption2)
                    .foregroundStyle(.secondary)
            } else {
                Text("Kein Tourenplan")
                    .font(.caption2)
                    .foregroundStyle(.orange)
            }
        }
        .padding()
    }
}
