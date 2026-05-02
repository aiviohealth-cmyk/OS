import SwiftUI

@main
struct AivioWatchApp: App {
    @StateObject private var geofencingManager = GeofencingManager()
    @StateObject private var watchConnectivityManager = WatchConnectivityManager()
    @StateObject private var tourDataManager = TourDataManager()
    @StateObject private var audioRecordingManager = AudioRecordingManager()
    @StateObject private var einsatzStore = EinsatzStore()

    var body: some Scene {
        WindowGroup {
            ContentView()
                .environmentObject(geofencingManager)
                .environmentObject(watchConnectivityManager)
                .environmentObject(tourDataManager)
                .environmentObject(audioRecordingManager)
                .environmentObject(einsatzStore)
        }
    }
}
