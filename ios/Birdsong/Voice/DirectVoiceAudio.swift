import AVFAudio
import Foundation

/// One duplex engine per audio route. Keep mic conversion and speaker playback together so
/// voice processing can use the speaker signal to cancel echo.
@MainActor
final class DirectVoiceAudio {
    private static let micFormat = AVAudioFormat(
        commonFormat: .pcmFormatInt16, sampleRate: 16_000, channels: 1, interleaved: true
    )!
    private static let playFormat = AVAudioFormat(
        commonFormat: .pcmFormatInt16, sampleRate: 24_000, channels: 1, interleaved: true
    )!

    var onMic: ((Data) -> Void)?
    var onStopped: (() -> Void)?

    private let engine = AVAudioEngine()
    private let player = AVAudioPlayerNode()
    private var converter: AVAudioConverter?
    private var configurationObserver: NSObjectProtocol?
    private var playbackReady = false

    func start(processing: Bool) throws {
        if processing { try engine.inputNode.setVoiceProcessingEnabled(true) }
        let input = engine.inputNode
        let format = input.outputFormat(forBus: 0)
        guard format.sampleRate > 0, format.channelCount > 0, format.isStandard,
              let mono = AVAudioFormat(standardFormatWithSampleRate: format.sampleRate, channels: 1),
              let converter = AVAudioConverter(from: mono, to: Self.micFormat) else {
            throw VoiceCall.Failure(errorDescription: "Couldn't configure the microphone for voice.")
        }
        self.converter = converter
        engine.attach(player)
        engine.connect(player, to: engine.mainMixerNode, format: Self.playFormat)
        // The tap runs on an audio queue. Without @Sendable it inherits MainActor and traps on entry.
        input.installTap(onBus: 0, bufferSize: 4096, format: processing ? nil : mono) { @Sendable [weak self] buffer, _ in
            // The engine may recycle the buffer once this callback returns; copy before hopping actors.
            guard buffer.frameLength > 0, let channel = buffer.floatChannelData?[0] else { return }
            let samples = Array(UnsafeBufferPointer(start: channel, count: Int(buffer.frameLength)))
            Task { @MainActor [weak self] in self?.mic(samples) }
        }

        // A hardware format change can stop the whole engine even after start() succeeded.
        configurationObserver = NotificationCenter.default.addObserver(
            forName: .AVAudioEngineConfigurationChange, object: engine, queue: nil
        ) { [weak self] _ in
            Task { @MainActor [weak self] in
                guard let self, !engine.isRunning else { return }
                onStopped?()
            }
        }
        // Render 10 ms of silence before the chime. A running engine alone doesn't tell us
        // whether the speaker path has started, and waiting for audible speech would deadlock.
        let frames = AVAudioFrameCount(Self.playFormat.sampleRate / 100)
        guard let silence = AVAudioPCMBuffer(pcmFormat: Self.playFormat, frameCapacity: frames),
              let samples = silence.int16ChannelData?[0] else {
            throw VoiceCall.Failure(errorDescription: "Couldn't prepare voice playback.")
        }
        silence.frameLength = frames
        samples.update(repeating: 0, count: Int(frames))
        player.scheduleBuffer(silence, completionCallbackType: .dataRendered) { @Sendable [weak self] _ in
            Task { @MainActor [weak self] in self?.playbackReady = true }
        }
        try engine.start()
        player.play()
    }

    func stop() {
        if let configurationObserver { NotificationCenter.default.removeObserver(configurationObserver) }
        configurationObserver = nil
        onMic = nil
        onStopped = nil
        engine.stop()
        if converter != nil { engine.inputNode.removeTap(onBus: 0) }
        converter = nil
    }

    /// Convert the tap's mono float samples to 16 kHz PCM16 and send them to the Mac.
    private func mic(_ samples: [Float]) {
        guard playbackReady, engine.isRunning, let converter else { return }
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
        onMic?(Data(bytes: UnsafeRawPointer(channel), count: bytes))
    }

    /// A PCM16 24 kHz chunk down, played back to back like the desktop's playback queue. Also plays
    /// local sounds (the voice-on chime) through the same node as the agent's voice.
    func play(_ data: Data) {
        guard data.count >= 2, engine.isRunning else { return }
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
    func stopPlayback() {
        guard playbackReady, engine.isRunning else { return }
        player.stop()
        player.play()
    }
}
