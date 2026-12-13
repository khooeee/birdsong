import AVFAudio
@preconcurrency import CallKit

/// Live voice as an iOS call, so the lock screen, Dynamic Island, Control Center and AirPods can end or mute it.
/// One call at a time, with no hold (a phone call offers End & Accept), kept out of Recents. CallKit owns the audio
/// session, so voice's audio runs only while the call is up.
@MainActor
final class VoiceCall: NSObject {
    struct Failure: LocalizedError {
        let errorDescription: String?
    }

    /// The system ended the call: its End button, AirPods, or End & Accept for a phone call.
    var onEnd: (() -> Void)?
    /// The system's mute button. Return false to refuse it, and the button springs back.
    var onMute: ((Bool) -> Bool)?
    /// CallKit can activate audio before or after the Mac accepts the call.
    var onAudioChange: (() -> Void)?
    private(set) var audioActive = false {
        didSet {
            if audioActive != oldValue { onAudioChange?() }
        }
    }

    private let provider: CXProvider
    private let controller = CXCallController()
    private var uuid: UUID? {
        didSet {
            if uuid == nil {
                audioActive = false
                mirrored.removeAll()
            }
        }
    }
    private var muted = false
    private var connected = false
    /// Mute actions this app asked for to mirror the mic, so they don't count as presses.
    private var mirrored: Set<UUID> = []

    override init() {
        let config = CXProviderConfiguration()
        config.supportsVideo = false
        config.maximumCallGroups = 1
        config.maximumCallsPerCallGroup = 1
        config.supportedHandleTypes = [.generic]
        config.includesCallsInRecents = false
        provider = CXProvider(configuration: config)
        super.init()
        provider.setDelegate(self, queue: nil)
    }

    /// Start the call under a session's title, or rename the call when voice moves to another session.
    func start(name: String) async throws {
        if let uuid { return report(uuid, name: name) }
        let uuid = UUID()
        self.uuid = uuid
        muted = false
        connected = false
        do {
            try await controller.request(CXTransaction(action: CXStartCallAction(call: uuid, handle: handle(name))))
        } catch {
            if self.uuid == uuid { self.uuid = nil }
            throw Failure(errorDescription: "iOS didn't start the call. \(error.localizedDescription)")
        }
        report(uuid, name: name)
    }

    /// Voice is live; reconnects after this keep the call as it is.
    func didConnect() {
        guard let uuid, !connected else { return }
        connected = true
        provider.reportOutgoingCall(with: uuid, connectedAt: nil)
    }

    /// Chat mode lowers playback when the engine falls back to plain I/O.
    /// Only change mode between engines. CallKit still owns activation and routing.
    func configureMode(processing: Bool) {
        let session = AVAudioSession.sharedInstance()
        let mode: AVAudioSession.Mode = processing ? .voiceChat : .default
        if session.mode != mode { try? session.setMode(mode) }
    }

    /// Voice stopped here: hang up through the system. Pass a reason when voice stopped by itself instead.
    func end(reason: CXCallEndedReason? = nil) {
        guard let uuid else { return }
        self.uuid = nil
        if let reason { return provider.reportCall(with: uuid, endedAt: nil, reason: reason) }
        let controller = controller, provider = provider
        Task {
            do {
                try await controller.request(CXTransaction(action: CXEndCallAction(call: uuid)))
            } catch {
                provider.reportCall(with: uuid, endedAt: nil, reason: .remoteEnded)
            }
        }
    }

    /// Mirror the mic's pause on the system's mute button.
    func showMuted(_ paused: Bool) {
        guard let uuid, paused != muted else { return }
        let action = CXSetMutedCallAction(call: uuid, muted: paused)
        mirrored.insert(action.uuid)
        let controller = controller
        Task { try? await controller.request(CXTransaction(action: action)) }
    }

    private func report(_ uuid: UUID, name: String) {
        let update = CXCallUpdate()
        update.remoteHandle = handle(name)
        update.localizedCallerName = name
        update.hasVideo = false
        update.supportsHolding = false
        update.supportsGrouping = false
        update.supportsUngrouping = false
        update.supportsDTMF = false
        provider.reportCall(with: uuid, updated: update)
    }

    private func handle(_ name: String) -> CXHandle {
        CXHandle(type: .generic, value: name)
    }

    private func perform(_ action: CXEndCallAction) {
        if action.callUUID == uuid { reset() }
        action.fulfill()
    }

    private func perform(_ action: CXSetMutedCallAction) {
        guard action.callUUID == uuid else { return action.fail() }
        if mirrored.remove(action.uuid) != nil || onMute?(action.isMuted) == true {
            muted = action.isMuted
            action.fulfill()
        } else {
            action.fail()
        }
    }

    private func reset() {
        guard uuid != nil else { return }
        uuid = nil
        onEnd?()
    }
}

// The provider calls these on the main queue (no queue given).
extension VoiceCall: CXProviderDelegate {
    nonisolated func providerDidReset(_ provider: CXProvider) {
        MainActor.assumeIsolated { reset() }
    }

    nonisolated func provider(_ provider: CXProvider, perform action: CXStartCallAction) {
        // CallKit activates the session. The voice engine handles echo cancellation.
        try? AVAudioSession.sharedInstance().setCategory(
            .playAndRecord, mode: .voiceChat, options: [.defaultToSpeaker, .allowBluetoothHFP]
        )
        action.fulfill()
        provider.reportOutgoingCall(with: action.callUUID, startedConnectingAt: nil)
    }

    nonisolated func provider(_ provider: CXProvider, perform action: CXEndCallAction) {
        MainActor.assumeIsolated { perform(action) }
    }

    nonisolated func provider(_ provider: CXProvider, perform action: CXSetMutedCallAction) {
        MainActor.assumeIsolated { perform(action) }
    }

    nonisolated func provider(_ provider: CXProvider, didActivate audioSession: AVAudioSession) {
        MainActor.assumeIsolated { audioActive = uuid != nil }
    }

    nonisolated func provider(_ provider: CXProvider, didDeactivate audioSession: AVAudioSession) {
        MainActor.assumeIsolated { audioActive = false }
    }
}
