import AVFAudio
import Foundation

/// The phone's direct voice call: mic PCM up and agent speech down over one WebSocket to the
/// Mac, which runs speech-to-text and text-to-speech itself — no WebRTC, no realtime agent.
/// Binary frames are headerless PCM16 (mic up at 16 kHz, speech down at 24 kHz); JSON frames
/// carry open, activity, playback control and end.
@MainActor
final class DirectVoicePeer: VoicePeerLink {
    var onOpen: ((VoicePeerLink) -> Void)?
    var onEnded: ((VoicePeerLink, String) -> Void)?
    var onEvent: ((VoicePeerLink, String) -> Void)?
    var onRefused: ((VoicePeerLink, String?) -> Void)?

    private static let connectTimeout: Duration = .seconds(15)
    private static let micFormat = AVAudioFormat(
        commonFormat: .pcmFormatInt16, sampleRate: 16_000, channels: 1, interleaved: true
    )!
    private static let playFormat = AVAudioFormat(
        commonFormat: .pcmFormatInt16, sampleRate: 24_000, channels: 1, interleaved: true
    )!

    private let socket: URLSessionWebSocketTask
    private var receiveTask: Task<Void, Never>?
    private var connectTimer: Task<Void, Never>?
    private var engine: AVAudioEngine?
    private var player: AVAudioPlayerNode?
    private var converter: AVAudioConverter?
    private var micPaused = false
    private var finished = false

    init(url: URL) {
        socket = URLSession.shared.webSocketTask(with: url)
    }

    /// Open the socket and start listening; the Mac's "open" message marks the call live.
    func connect() {
        socket.resume()
        receiveTask = Task { [weak self] in await self?.receiveLoop() }
        connectTimer = after(Self.connectTimeout) { $0.end("The call didn't connect.") }
    }

    func setMicPaused(_ paused: Bool) {
        micPaused = paused
        send(#"{"type":"mic","paused":\#(paused)}"#)
    }

    func close() {
        finished = true
        connectTimer?.cancel()
        receiveTask?.cancel()
        socket.cancel(with: .normalClosure, reason: nil)
        engine?.stop()
        engine = nil
        player = nil
        converter = nil
    }

    // MARK: - Socket

    private func receiveLoop() async {
        while !Task.isCancelled {
            do {
                let message = try await socket.receive()
                switch message {
                case .data(let data): play(data)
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
            connectTimer?.cancel()
            guard startEngineIfNeeded() else { return }
            onOpen?(self)
        case "activity":
            if let activity = json["activity"] as? String { onEvent?(self, activity) }
        case "play":
            if json["event"] as? String == "stop" { stopPlayback() }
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

    private func sendAudio(_ data: Data) {
        socket.send(.data(data)) { _ in }
    }

    // MARK: - Endings

    private func end(_ reason: String) {
        guard !finished else { return }
        finished = true
        connectTimer?.cancel()
        receiveTask?.cancel()
        socket.cancel(with: .normalClosure, reason: nil)
        engine?.stop()
        engine = nil
        player = nil
        converter = nil
        onEnded?(self, reason)
    }

    /// The Mac refused the call (voice stopped or moved): report it, don't retry.
    private func refuse(_ message: String?) {
        guard !finished else { return }
        finished = true
        connectTimer?.cancel()
        receiveTask?.cancel()
        engine?.stop()
        engine = nil
        player = nil
        converter = nil
        socket.cancel(with: .normalClosure, reason: nil)
        onRefused?(self, message)
    }

    private func after(_ delay: Duration, _ action: @escaping @MainActor (DirectVoicePeer) -> Void) -> Task<Void, Never> {
        Task { [weak self] in
            try? await Task.sleep(for: delay)
            guard let self, !Task.isCancelled else { return }
            action(self)
        }
    }

    // MARK: - Engine: mic up, speech down

    /// Speech can arrive before "open". Keep capture and playback on one engine in either order.
    private func startEngineIfNeeded() -> Bool {
        guard !finished else { return false }
        if engine != nil { return true }
        let engine = AVAudioEngine()
        let input = engine.inputNode
        // Enable echo cancellation on both I/O nodes before reading the processed mic format.
        do {
            try input.setVoiceProcessingEnabled(true)
        } catch {
            end("Couldn't enable echo cancellation: \(error.localizedDescription)")
            return false
        }
        let output = AVAudioPlayerNode()
        engine.attach(output)
        engine.connect(output, to: engine.mainMixerNode, format: Self.playFormat)
        // Leave the voice I/O format intact. The converter receives just the first float channel.
        let format = input.outputFormat(forBus: 0)
        guard format.sampleRate > 0, format.channelCount > 0, format.isStandard,
              let mono = AVAudioFormat(standardFormatWithSampleRate: format.sampleRate, channels: 1),
              let converter = AVAudioConverter(from: mono, to: Self.micFormat) else {
            end("Couldn't configure the microphone for voice.")
            return false
        }
        // The tap runs on an audio queue. Without @Sendable it inherits MainActor and traps on entry.
        input.installTap(onBus: 0, bufferSize: 4096, format: nil) { @Sendable [weak self] buffer, _ in
            // The engine may recycle the buffer once this callback returns; copy before hopping actors.
            guard buffer.frameLength > 0, let channel = buffer.floatChannelData?[0] else { return }
            let samples = Array(UnsafeBufferPointer(start: channel, count: Int(buffer.frameLength)))
            Task { @MainActor [weak self] in self?.mic(samples) }
        }
        do {
            try engine.start()
            output.play()
        } catch {
            end("The microphone failed: \(error.localizedDescription)")
            return false
        }
        self.engine = engine
        self.player = output
        self.converter = converter
        return true
    }

    /// Convert the tap's mono float samples to 16 kHz PCM16 and send them to the Mac.
    private func mic(_ samples: [Float]) {
        guard !micPaused, let converter else { return }
        let frames = AVAudioFrameCount(samples.count)
        guard let buffer = AVAudioPCMBuffer(pcmFormat: converter.inputFormat, frameCapacity: frames),
              let input = buffer.floatChannelData?[0],
              let output = AVAudioPCMBuffer(pcmFormat: Self.micFormat, frameCapacity: 8192) else { return }
        input.update(from: samples, count: samples.count)
        buffer.frameLength = frames
        var error: NSError?
        var consumed = false
        converter.convert(to: output, error: &error) { _, status in
            if consumed {
                // The next tap continues the same stream through this converter.
                status.pointee = .noDataNow
                return nil
            }
            consumed = true
            status.pointee = .haveData
            return buffer
        }
        guard error == nil, output.frameLength > 0, let channel = output.int16ChannelData?[0] else { return }
        let bytes = Int(output.frameLength) * 2
        sendAudio(Data(bytes: UnsafeRawPointer(channel), count: bytes))
    }

    /// A PCM16 24 kHz chunk down, played back to back like the desktop's playback queue. Also plays
    /// local sounds (the voice-on chime) through the same node as the agent's voice.
    func play(_ data: Data) {
        guard data.count >= 2, startEngineIfNeeded(), let player else { return }
        // Whole frames only: an odd byte count would write past the buffer's capacity.
        let frames = data.count / 2
        guard let buffer = AVAudioPCMBuffer(
            pcmFormat: Self.playFormat, frameCapacity: AVAudioFrameCount(frames)
        ), let channel = buffer.int16ChannelData?[0] else { return }
        buffer.frameLength = AVAudioFrameCount(frames)
        data.withUnsafeBytes { bytes in
            if let base = bytes.baseAddress { memcpy(channel, base, frames * 2) }
        }
        player.scheduleBuffer(buffer)
    }

    /// Barge-in: drop everything queued, like the desktop's stopPlayback.
    private func stopPlayback() {
        player?.stop()
        player?.play()
    }
}
