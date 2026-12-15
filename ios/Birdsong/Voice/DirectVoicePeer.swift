import AVFAudio
import Foundation

/// The phone's direct voice call: mic PCM up and agent speech down over one WebSocket to the
/// Mac, which handles speech recognition and synthesis.
/// Binary frames are headerless PCM16 (mic up at 16 kHz, speech down at 24 kHz); JSON frames
/// carry open, activity, mic pause, playback control and end.
@MainActor
final class DirectVoicePeer {
    var onOpen: ((DirectVoicePeer) -> Void)?
    var onEnded: ((DirectVoicePeer, String) -> Void)?
    var onEvent: ((DirectVoicePeer, String) -> Void)?
    var onRefused: ((DirectVoicePeer, String?) -> Void)?
    /// The user asked by voice to pause the mic.
    var onMicPaused: ((DirectVoicePeer, Bool) -> Void)?

    private static let connectTimeout: Duration = .seconds(15)
    private let call: VoiceCall
    private let socket: URLSessionWebSocketTask
    private var receiveTask: Task<Void, Never>?
    private var connectTimer: Task<Void, Never>?
    private var audio: DirectVoiceAudio?
    private var audioTimer: Task<Void, Never>?
    private var queuedPlayback: [(data: Data, id: Int?, offset: Int)] = []
    private var speakerActive = false
    private var playbackID: Int?
    private var receivedFrames = 0
    private var socketOpen = false
    private var opened = false
    private var micPaused: Bool
    private var finished = false

    init(url: URL, call: VoiceCall, micPaused: Bool) {
        self.call = call
        self.micPaused = micPaused
        socket = URLSession.shared.webSocketTask(with: url)
    }

    func connect() {
        call.onAudioChange = { [weak self] in self?.syncAudio() }
        socket.resume()
        receiveTask = Task { [weak self] in await self?.receiveLoop() }
        connectTimer = after(Self.connectTimeout) { $0.end("The call didn't connect.") }
    }

    func setMicPaused(_ paused: Bool) {
        // A buffer captured while muted must never be sent after unmuting.
        audio?.discardPendingMic()
        micPaused = paused
        send(#"{"type":"mic","paused":\#(paused)}"#)
    }

    func close() {
        finished = true
        connectTimer?.cancel()
        receiveTask?.cancel()
        socket.cancel(with: .normalClosure, reason: nil)
        stopAudio()
        queuedPlayback.removeAll()
    }

    // MARK: - Socket

    private func receiveLoop() async {
        while !Task.isCancelled {
            do {
                let message = try await socket.receive()
                switch message {
                case .data(let data):
                    play(data, id: playbackID, offset: receivedFrames)
                    receivedFrames += data.count / 2
                case .string(let text): control(text)
                @unknown default: break
                }
            } catch {
                if !finished { end("The connection closed.") }
                return
            }
        }
    }

    private func control(_ text: String) {
        guard let data = text.data(using: .utf8),
              let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
              let type = json["type"] as? String else { return }
        switch type {
        case "open":
            socketOpen = true
            syncAudio()
        case "activity":
            if let activity = json["activity"] as? String { onEvent?(self, activity) }
        case "mic":
            if let paused = json["paused"] as? Bool { onMicPaused?(self, paused) }
        case "play":
            switch json["event"] as? String {
            case "start":
                playbackID = json["id"] as? Int
                receivedFrames = 0
            case "end":
                playbackID = nil
            case "stop":
                playbackID = nil
                queuedPlayback.removeAll()
                audio?.stopPlayback()
            default: break
            }
        case "ended":
            end(json["reason"] as? String ?? "The call ended.")
        case "error":
            let message = json["message"] as? String ?? "Voice failed."
            if json["conflict"] as? Bool == true { refuse(message) } else { end(message) }
        default:
            break
        }
    }

    private func send(_ text: String) {
        socket.send(.string(text)) { _ in }
    }

    // MARK: - Endings

    private func end(_ reason: String) {
        guard !finished else { return }
        close()
        onEnded?(self, reason)
    }

    /// The Mac refused the call (voice stopped or moved): report it, don't retry.
    private func refuse(_ message: String?) {
        guard !finished else { return }
        close()
        onRefused?(self, message)
    }

    private func after(_ delay: Duration, _ action: @escaping @MainActor (DirectVoicePeer) -> Void) -> Task<Void, Never> {
        Task { [weak self] in
            try? await Task.sleep(for: delay)
            guard let self, !Task.isCancelled else { return }
            action(self)
        }
    }

    // MARK: - Call audio

    /// The socket and CallKit can become ready in either order. Only CallKit owns activation.
    private func syncAudio() {
        guard !finished, socketOpen else { return }
        guard call.audioActive else {
            stopAudio()
            if opened { queuedPlayback.removeAll() }
            return
        }
        guard audio == nil else { return }
        startAudio(processing: true)
    }

    private func stopAudio() {
        audioTimer?.cancel()
        audioTimer = nil
        audio?.stop()
        audio = nil
        if !finished { reportSpeaker(false) }
    }

    private func startAudio(processing: Bool) {
        call.configureMode(processing: processing)
        let audio = DirectVoiceAudio()
        self.audio = audio
        audio.onMic = { [weak self] data in self?.mic(data) }
        audio.onStopped = { [weak self] in
            guard let self, audioTimer == nil else { return }
            stopAudio()
            syncAudio()
        }
        do {
            try audio.start(processing: processing)
        } catch {
            audioFailed(error.localizedDescription, processing: processing)
            return
        }
        // A successful start alone doesn't mean the engine is delivering audio.
        audioTimer = after(.seconds(2)) { peer in
            peer.audioFailed("Call audio didn't start.", processing: processing)
        }
    }

    /// Give a stalled voice processor one retry on the original plain audio path.
    private func audioFailed(_ reason: String, processing: Bool) {
        stopAudio()
        if processing { startAudio(processing: false) } else { end(reason) }
    }

    private func reportSpeaker(_ active: Bool) {
        guard speakerActive != active else { return }
        speakerActive = active
        audio?.playback.setSpeaker(active)
        send(#"{"type":"speaker","active":\#(active)}"#)
    }

    private func mic(_ data: Data) {
        guard audio != nil else { return }
        reportSpeaker(AVAudioSession.sharedInstance().currentRoute.outputs.contains { $0.portType == .builtInSpeaker })
        if audioTimer != nil {
            audioTimer?.cancel()
            audioTimer = nil
            if !opened {
                opened = true
                connectTimer?.cancel()
                onOpen?(self)
            }
            queuedPlayback.forEach { play($0.data, id: $0.id, offset: $0.offset) }
            queuedPlayback.removeAll()
        }
        if !micPaused { socket.send(.data(data)) { _ in } }
    }

    func play(_ data: Data, id: Int? = nil, offset: Int = 0) {
        guard !finished, !opened || call.audioActive else { return }
        // Hold early replies until the engine is ready for the startup chime.
        guard let audio, audioTimer == nil else {
            queuedPlayback.append((data, id, offset))
            return
        }
        guard let id else { return audio.play(data) }
        // A network chunk can contain seconds of speech. Report playback at least
        // every 250 ms so recognition can finish before the whole chunk plays.
        for start in stride(from: 0, to: data.count, by: 12_000) {
            let end = min(start + 12_000, data.count)
            let frames = offset + end / 2
            audio.play(data.subdata(in: start..<end)) { [weak self] in
                guard let self, !finished, speakerActive else { return }
                send(#"{"type":"played","id":\#(id),"frames":\#(frames)}"#)
            }
        }
    }
}
