import AVFAudio
import CallKit
import UIKit

/// One session at a time. The Mac runs speech recognition and synthesis over a socket.
/// CallKit keeps the call and its system controls active while the socket reconnects.
@MainActor
final class VoiceController {
    enum State: Equatable {
        case off, connecting, live(VoiceActivity)
    }

    static let didChange = Notification.Name("VoiceController.didChange")
    /// Calls in a row that end or never open before voice gives up.
    private static let maxFailures = 5

    private(set) var state: State = .off {
        didSet {
            if state != oldValue { NotificationCenter.default.post(name: Self.didChange, object: self) }
        }
    }
    /// Why voice last stopped by itself; cleared on the next start.
    private(set) var error: String?
    /// The session voice is on (kept after it stops, so its mic can show the last error).
    private(set) var sessionId: String?

    private(set) var micPaused = false {
        didSet { call.showMuted(micPaused) }
    }
    private let client: VoiceClient
    private let call: VoiceCall
    /// The call's name: the session's title.
    private var title = ""
    private var peer: DirectVoicePeer?
    private var task: Task<Void, Never>?
    /// Opened at least once since start, so drops resume instead of failing.
    private var opened = false
    /// The voice-on sound played since voice turned on, so moves and reconnects stay quiet.
    private var chimed = false
    private var failures = 0
    private var backgroundTask: UIBackgroundTaskIdentifier = .invalid

    init(client: BirdsongClient, call: VoiceCall) {
        self.client = VoiceClient(config: client.config)
        self.call = call
        call.onEnd = { [weak self] in self?.stop() }
        call.onMute = { [weak self] muted in self?.callMuted(muted) ?? false }
    }

    func toggleListening(sessionId: String) {
        guard self.sessionId == sessionId, case .live = state else { return }
        setMicPaused(!micPaused)
    }

    /// The call's mute button, held to the same rules as the listening button.
    private func callMuted(_ muted: Bool) -> Bool {
        if muted == micPaused { return true }
        guard case .live = state else { return false }
        setMicPaused(muted)
        return true
    }

    private func setMicPaused(_ paused: Bool) {
        guard paused != micPaused else { return }
        micPaused = paused
        peer?.setMicPaused(paused)
        NotificationCenter.default.post(name: Self.didChange, object: self)
    }

    /// A session's mic: stop voice on that session, else start it there.
    func toggle(sessionId: String, title: String) {
        if isOn(sessionId: sessionId) { stop() } else { start(sessionId: sessionId, title: title) }
    }

    func isOn(sessionId: String) -> Bool {
        state != .off && self.sessionId == sessionId
    }

    /// The user opened a session: voice that is on another one moves here.
    func follow(sessionId: String, title: String) {
        if state != .off { start(sessionId: sessionId, title: title) }
    }

    /// Start on a session. Voice on another one moves here with its mic state: the call stays up under the new title,
    /// and the Mac starts this session fresh.
    func start(sessionId: String, title: String) {
        guard !isOn(sessionId: sessionId) else { return }
        let wasConnecting = state == .connecting
        // No stop request: it could land after the new start and stop the new session's voice.
        if state == .off { chimed = false } else { closePeer() }
        self.sessionId = sessionId
        self.title = title
        error = nil
        opened = false
        failures = 0
        connect(resume: false)
        // A move while still connecting leaves `state` as it was, so it announces nothing itself.
        if wasConnecting { NotificationCenter.default.post(name: Self.didChange, object: self) }
    }

    func stop() {
        guard state != .off else { return }
        finish(error: nil)
        let client = client
        Task { try? await client.stop() }
    }

    private func connect(resume: Bool, after delay: Duration = .zero) {
        task?.cancel()
        state = .connecting
        task = Task { [weak self] in
            try? await Task.sleep(for: delay)
            guard !Task.isCancelled else { return }
            await self?.attempt(resume: resume)
        }
    }

    private func attempt(resume: Bool) async {
        guard let sessionId else { return }
        do {
            if !resume {
                let allowed = await AVAudioApplication.requestRecordPermission()
                try Task.checkCancellation()
                guard allowed else {
                    return finish(error: "Microphone access is off. Allow Birdsong in Settings → Privacy & Security → Microphone.")
                }
                try await call.start(name: title)
                try Task.checkCancellation()
            }
            guard let socket = client.directVoiceSocket(sessionId: sessionId, resume: resume, micPaused: micPaused) else {
                return finish(error: "Couldn’t create the voice connection URL.", ended: .failed)
            }
            let peer = DirectVoicePeer(socket: socket, call: call, micPaused: micPaused)
            adopt(peer, resume: resume)
            peer.connect()
        } catch is CancellationError {
            // Stopped, or superseded by a newer attempt.
        } catch {
            if !Task.isCancelled { failed(error.localizedDescription) }
        }
    }

    private func adopt(_ next: DirectVoicePeer, resume: Bool) {
        peer?.close()
        peer = next
        next.onOpen = { [weak self] peer in self?.peerOpened(peer) }
        next.onEnded = { [weak self] peer, reason in
            guard let self, peer === self.peer, state != .off else { return }
            failed(reason)
        }
        next.onEvent = { [weak self] peer, type in
            guard let self, peer === self.peer, case .live = state, let activity = VoiceActivity(rawValue: type) else { return }
            state = .live(activity)
        }
        next.onMicPaused = { [weak self] peer, paused in
            guard let self, peer === self.peer, case .live = state else { return }
            setMicPaused(paused)
        }
        next.onRefused = { [weak self] peer, message in
            guard let self, peer === self.peer, state != .off else { return }
            // Voice stopped or moved while reconnecting.
            finish(error: resume ? nil : message, ended: .remoteEnded)
        }
    }

    private func peerOpened(_ peer: DirectVoicePeer) {
        guard peer === self.peer, state != .off else { return }
        if !chimed { peer.play(VoiceOnChime.pcm) }
        chimed = true
        opened = true
        call.didConnect()
        failures = 0
        state = .live(.idle)
        endBackgroundTask()
    }

    private func failed(_ reason: String) {
        failures += 1
        guard opened, failures <= Self.maxFailures else { return finish(error: reason, ended: .failed) }
        beginBackgroundTask()
        // At once the first time (usually a network switch), then back off.
        let delay: Duration = failures == 1 ? .zero : .seconds(1 << (failures - 2))
        connect(resume: true, after: delay)
    }

    /// Voice is off. With no reason, the user stopped it and the call hangs up; otherwise the call reports why it ended.
    private func finish(error: String?, ended reason: CXCallEndedReason? = nil) {
        call.end(reason: reason)
        closePeer()
        micPaused = false
        self.error = error
        state = .off
    }

    /// Ends this session's voice but not the call, which voice keeps when it moves.
    private func closePeer() {
        task?.cancel()
        task = nil
        peer?.close()
        peer = nil
        endBackgroundTask()
    }

    /// Time to reconnect if the old peer's audio stopped and iOS would otherwise suspend the app.
    private func beginBackgroundTask() {
        guard backgroundTask == .invalid else { return }
        backgroundTask = UIApplication.shared.beginBackgroundTask(withName: "Voice reconnect") { [weak self] in
            MainActor.assumeIsolated { self?.endBackgroundTask() }
        }
    }

    private func endBackgroundTask() {
        guard backgroundTask != .invalid else { return }
        UIApplication.shared.endBackgroundTask(backgroundTask)
        backgroundTask = .invalid
    }
}
