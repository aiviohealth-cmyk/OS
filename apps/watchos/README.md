# AivioWatch — watchOS 11+ App

Apple Watch app for ambulatory caregivers. Handles geofence-triggered deployments, ambient audio recording, and post-deployment summary confirmation.

## Requirements

- Xcode 16+
- watchOS 11+ deployment target (Apple Watch Series 9+ primary target)
- iOS 17+ companion app (required for WatchConnectivity)
- Swift 5.10+

## Project Setup (Xcode)

This directory contains the Swift sources. To build:

1. Create a new Xcode project with two targets:
   - **AivioWatch** (watchOS App, SwiftUI lifecycle)
   - **AivioCompanion** (iOS App, required for WatchConnectivity)
2. Add all files from `AivioWatch/Sources/` to the AivioWatch target
3. Add `apps/ios-companion/AivioCompanion/Sources/WatchSupport/` to the AivioCompanion target
4. Enable the following capabilities on **AivioWatch**:
   - Background Modes → Location updates
   - Background Modes → Audio (for background recording)
   - WatchKit App
5. Enable on **AivioCompanion**:
   - Background Modes → Background fetch
   - WatchKit Companion App

## Architecture

```
Watch App
├── GeofencingManager      CoreLocation 80m radius monitoring
├── AudioRecordingManager  AVAudioSession, 5-min M4A chunks
├── WatchConnectivityManager  BLE transfer to iPhone
├── TourDataManager        Tour/client data, persisted to UserDefaults
└── EinsatzStore           Deployment state machine, crash-resilient

iPhone Companion
└── WatchSessionManager    Receives chunks + events, notifies iOS app layer
```

## State Persistence

All critical state (active deployment, pending chunks) is persisted to `UserDefaults` on every change so the watch app survives:

- BLE interruptions mid-recording
- Watch relaunch during a deployment
- Background eviction

## Geofencing

- Radius: 80 metres
- Trigger: `CLLocationManager.startMonitoring(for: CLCircularRegion)`
- Multiple clients at the same address (within 10m of each other) trigger a selection sheet
- Authorization required: `.authorizedAlways`

## Audio Recording

- Format: AAC-LC, 16 kHz mono (optimised for speech)
- Chunk duration: 5 minutes
- Transfer: `WCSession.transferFile` (background, survives disconnection)
- Storage: `Documents/recordings/{einsatzId}/{chunkId}.m4a`

## Battery Budget

Target: ≤ 30% battery per 8-hour shift across all deployments.
Mitigation:

- `pausesLocationUpdatesAutomatically = false` only during active monitoring
- Audio session deactivated between deployments
- BLE file transfer deferred until reachable
