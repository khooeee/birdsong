import AVFAudio
import Accelerate
import Foundation

/// One duplex engine per audio route. Keep mic conversion and speaker playback together so
/// voice processing can use the speaker signal to cancel echo.
@MainActor
final class DirectVoiceAudio {
    private static let playFormat = AVAudioFormat(
        commonFormat: .pcmFormatInt16, sampleRate: 24_000, channels: 1, interleaved: true
    )!

    var onMic: ((Data) -> Void)?
    var onStopped: (() -> Void)?

    private let engine = AVAudioEngine()
    private let player = AVAudioPlayerNode()
    private var micTap: VoiceAudioTap?
    private var speakerTap: VoiceAudioTap?
    private var echo = VoiceEchoFilter()
    private var renderedThrough = 0.0
    private var pendingMic: [Float]?
    private var configurationObserver: NSObjectProtocol?
    private var playbackReady = false
    private var playbackGeneration = 0

    func start(processing: Bool) throws {
        if processing { try engine.inputNode.setVoiceProcessingEnabled(true) }
        engine.attach(player)
        engine.connect(player, to: engine.mainMixerNode, format: Self.playFormat)
        micTap = VoiceAudioTap(engine.inputNode, mono: !processing) { [weak self] samples, end in
            self?.capture(samples, through: end)
        }
        guard micTap != nil else {
            throw VoiceCall.Failure(errorDescription: "Couldn't configure the microphone for voice.")
        }
        // Tap the mixer after rate conversion. Queued speech may be seconds ahead of
        // the speaker, or may never play if the user interrupts.
        speakerTap = VoiceAudioTap(engine.mainMixerNode) { [weak self] samples, end in
            guard let self else { return }
            renderedThrough = end
            echo.rendered(samples)
            flushMic()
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
        playbackGeneration += 1
        if let configurationObserver { NotificationCenter.default.removeObserver(configurationObserver) }
        configurationObserver = nil
        onMic = nil
        onStopped = nil
        engine.stop()
        micTap?.stop()
        speakerTap?.stop()
        micTap = nil
        speakerTap = nil
        pendingMic = nil
    }

    func discardPendingMic() {
        pendingMic = nil
    }

    /// If the mic wins the race, allow the matching mixer buffer to arrive. Never wait
    /// longer than one mic buffer or hold up call startup for the reference tap.
    private func capture(_ samples: [Float], through end: Double) {
        guard playbackReady, engine.isRunning else { return }
        // If the mixer stopped delivering buffers, retire its stale half-second of audio.
        if renderedThrough > 0, end - renderedThrough > 0.5 {
            renderedThrough = 0
            echo = VoiceEchoFilter()
        }
        flushMic()
        pendingMic = samples
        if renderedThrough == 0 || renderedThrough >= end { flushMic() }
    }

    private func flushMic() {
        guard let pendingMic, engine.isRunning else { return }
        self.pendingMic = nil
        let samples = echo.clean(pendingMic)
        var pcm = [Int16](repeating: 0, count: samples.count)
        let scaled = vDSP.clip(vDSP.multiply(32_768, samples), to: -32_768...32_767)
        vDSP_vfixr16(scaled, 1, &pcm, 1, vDSP_Length(samples.count))
        onMic?(pcm.withUnsafeBytes { Data($0) })
    }

    /// A PCM16 24 kHz chunk down, played back to back like the desktop's playback queue. Also plays
    /// local sounds (the voice-on chime) through the same node as the agent's voice.
    func play(_ data: Data, played: (@MainActor () -> Void)? = nil) {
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
        guard let played else { return player.scheduleBuffer(buffer) }
        let generation = playbackGeneration
        player.scheduleBuffer(buffer, completionCallbackType: .dataPlayedBack) { @Sendable [weak self] _ in
            Task { @MainActor [weak self] in
                // Stopping the player also completes all its discarded buffers.
                guard self?.playbackGeneration == generation else { return }
                played()
            }
        }
    }

    /// Barge-in: drop everything queued, like the desktop's stopPlayback.
    func stopPlayback() {
        guard playbackReady, engine.isRunning else { return }
        playbackGeneration += 1
        player.stop()
        player.play()
    }
}
