import AVFAudio
import CallKit
import UIKit

/// Voice on the phone, on one session at a time. Whoever starts voice holds the mic, so starting here takes it over
/// from the Mac (or moves it from another session), whose agent still drives the call. This keeps the phone's peer connected: after a drop (network change, dead spot) it resumes
/// with a new call, keeping the old peer's audio running until the new one opens so the app stays alive in the
/// background. Voice runs as an iOS call (`VoiceCall`), so the system's End and Mute buttons reach it too.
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
    private let micEvents: EventSubscription
    private var micId: String?
    private var micWrite: Task<Void, Never>?
    private let client: VoiceClient
    private let call: VoiceCall
    /// The call's name: the session's title.
    private var title = ""
    private var peer: VoicePeerLink?
    /// Ended peers, closed once the next one opens.
    private var retired: [VoicePeerLink] = []
    private var task: Task<Void, Never>?
    /// Opened at least once since start, so drops resume instead of failing.
    private var opened = false
    private var failures = 0
    /// Whether the Mac takes direct voice; checked once per start (nil = not yet asked).
    private var directVoice: Bool?
    /// The attempt in flight was a resume, so a refusal ends quietly like a 409.
    private var resumeAttempt = false
    private var backgroundTask: UIBackgroundTaskIdentifier = .invalid

    init(client: BirdsongClient, call: VoiceCall) {
        self.client = VoiceClient(config: client.config)
        self.call = call
        micEvents = EventSubscription(client: client, path: ["voice", "events"])
        micEvents.onEvent = { [weak self] event in
            guard let self, case .voiceMic(let mic) = event, let id = mic.id, id == micId, mic.paused, !micPaused else { return }
            updateMic(paused: true)
        }
        call.onEnd = { [weak self] in self?.stop() }
        call.onMute = { [weak self] muted in self?.callMuted(muted) ?? false }
    }

    /// Mute locally right away. Only a tap can re-enable the track, after the Mac is ready for speech.
    func toggleListening(sessionId: String) {
        guard self.sessionId == sessionId, case .live = state, micWrite == nil else { return }
        updateMic(paused: !micPaused)
    }

    /// The call's mute button, held to the same rules as the listening button.
    private func callMuted(_ muted: Bool) -> Bool {
        if muted == micPaused { return true }
        guard case .live = state, micWrite == nil else { return false }
        updateMic(paused: muted)
        return true
    }

    private func updateMic(paused: Bool) {
        guard let id = micId else { return setMicPaused(paused) }
        if paused { setMicPaused(true) }
        micWrite = Task {
            do {
                try await client.setMic(VoiceMic(id: id, paused: paused))
                guard !Task.isCancelled else { return }
                micWrite = nil
                if !paused { setMicPaused(false) }
            } catch {
                if !Task.isCancelled { failed(error.localizedDescription) }
            }
        }
    }

    private func setMicPaused(_ paused: Bool) {
        guard paused != micPaused else { return }
        micPaused = paused
        peer?.setMicPaused(paused)
        NotificationCenter.default.post(name: Self.didChange, object: self)
    }

    private func stopMicUpdates() {
        micWrite?.cancel()
        micWrite = nil
        micEvents.stop()
        micId = nil
    }

    /// A session's mic: stop voice on that session, else start it there.
    func toggle(sessionId: String, title: String) {
        if isOn(sessionId: sessionId) { stop() } else { start(sessionId: sessionId, title: title) }
    }

    func isOn(sessionId: String) -> Bool {
        state != .off && self.sessionId == sessionId
    }

    /// Start on a session. Voice on another one moves here: the call stays up under the new title, and the Mac starts
    /// this session fresh.
    func start(sessionId: String, title: String) {
        guard !isOn(sessionId: sessionId) else { return }
        // No stop request: it could land after the new start and stop the new session's voice.
        if state != .off { closePeers() }
        self.sessionId = sessionId
        self.title = title
        error = nil
        opened = false
        failures = 0
        directVoice = nil
        connect(resume: false, reason: nil)
    }

    func stop() {
        guard state != .off else { return }
        finish(error: nil)
        let client = client
        Task { try? await client.stop() }
    }

    private func connect(resume: Bool, reason: String?, after delay: Duration = .zero) {
        task?.cancel()
        stopMicUpdates()
        peer?.setMicPaused(true)
        state = .connecting
        task = Task { [weak self] in
            try? await Task.sleep(for: delay)
            guard !Task.isCancelled else { return }
            await self?.attempt(resume: resume, reason: reason)
        }
    }

    private func attempt(resume: Bool, reason: String?) async {
        guard let sessionId else { return }
        resumeAttempt = resume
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
            if directVoice == nil { directVoice = await client.supportsDirectVoice() }
            try Task.checkCancellation()
            if directVoice == true,
               let url = client.directVoiceURL(sessionId: sessionId, resume: resume, micPaused: micPaused) {
                // The socket itself starts (or resumes) the call on the Mac.
                let peer = DirectVoicePeer(url: url, call: call, micPaused: micPaused)
                adopt(peer)
                peer.connect()
                return
            }
            let start = try await client.start(sessionId: sessionId, resume: resume, micPaused: micPaused, reason: reason)
            try Task.checkCancellation()
            micId = start.mic?.id
            if start.mic?.paused == true { micPaused = true }
            let peer = try VoicePeer(iceServers: start.iceServers, micPaused: micPaused)
            adopt(peer)
            if micId != nil { micEvents.start() }
            let offer = try await peer.offer()
            try Task.checkCancellation()
            let answer = try await client.answer(offer: offer)
            try Task.checkCancellation()
            try await peer.accept(answer: answer)
        } catch is CancellationError {
            // Stopped, or superseded by a newer attempt.
        } catch let error as ServerError where error.status == 409 {
            // Voice was stopped meanwhile (on the Mac, by its idle timer, or by the agent) or moved to another session.
            finish(error: resume ? nil : error.message, ended: .remoteEnded)
        } catch {
            if !Task.isCancelled { failed(error.localizedDescription) }
        }
    }

    private func adopt(_ next: VoicePeerLink) {
        if let peer { retired.append(peer) }
        peer = next
        next.onOpen = { [weak self] peer in self?.peerOpened(peer) }
        next.onEnded = { [weak self] peer, reason in
            guard let self, peer === self.peer, state != .off else { return }
            failed(reason)
        }
        next.onEvent = { [weak self] peer, type in
            guard let self, peer === self.peer, case .live = state, let activity = VoiceActivity(eventType: type) else { return }
            state = .live(activity)
        }
        next.onRefused = { [weak self] peer, message in
            guard let self, peer === self.peer, state != .off else { return }
            // Like a 409 on the realtime path: voice stopped or moved, so end without retrying.
            finish(error: resumeAttempt ? nil : message, ended: .remoteEnded)
        }
    }

    private func peerOpened(_ peer: VoicePeerLink) {
        guard peer === self.peer, state != .off else { return }
        // Once per start, like the desktop: reconnects stay quiet.
        if !opened { peer.play(VoiceOnChime.pcm) }
        opened = true
        call.didConnect()
        failures = 0
        state = .live(.idle)
        closeRetired()
        endBackgroundTask()
        let client = client
        Task {
            // Until the Mac hears this it holds back notices, so try a few times.
            for _ in 0..<3 {
                if (try? await client.opened()) != nil { return }
                try? await Task.sleep(for: .seconds(1))
            }
        }
    }

    private func failed(_ reason: String) {
        failures += 1
        guard opened, failures <= Self.maxFailures else { return finish(error: reason, ended: .failed) }
        beginBackgroundTask()
        // At once the first time (usually a network switch), then back off.
        let delay: Duration = failures == 1 ? .zero : .seconds(1 << (failures - 2))
        connect(resume: true, reason: reason, after: delay)
    }

    /// Voice is off. With no reason, the user stopped it and the call hangs up; otherwise the call reports why it ended.
    private func finish(error: String?, ended reason: CXCallEndedReason? = nil) {
        call.end(reason: reason)
        closePeers()
        self.error = error
        state = .off
    }

    /// Ends this session's voice but not the call, which voice keeps when it moves.
    private func closePeers() {
        task?.cancel()
        task = nil
        stopMicUpdates()
        micPaused = false
        peer?.close()
        peer = nil
        closeRetired()
        endBackgroundTask()
    }

    private func closeRetired() {
        retired.forEach { $0.close() }
        retired.removeAll()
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
