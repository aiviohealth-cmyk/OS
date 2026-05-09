import WatchKit

final class HapticManager {
    static let shared = HapticManager()

    private init() {}

    func playGeofenceEntered() {
        WKInterfaceDevice.current().play(.notification)
    }

    func playEinsatzStarted() {
        WKInterfaceDevice.current().play(.success)
    }

    func playEinsatzEnded() {
        WKInterfaceDevice.current().play(.stop)
    }

    func playConfirmation() {
        WKInterfaceDevice.current().play(.click)
    }

    func playError() {
        WKInterfaceDevice.current().play(.failure)
    }
}
