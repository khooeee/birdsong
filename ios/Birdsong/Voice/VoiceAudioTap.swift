import AVFAudio

/// A mono 16 kHz stream from either side of the call. The taps can have different
/// hardware sample rates and can deliver their buffers in either order.
@MainActor
final class VoiceAudioTap {
    private static let outputFormat = AVAudioFormat(standardFormatWithSampleRate: 16_000, channels: 1)!
    private let node: AVAudioNode
    private let converter: AVAudioConverter

    init?(_ node: AVAudioNode, mono: Bool = false, receive: @escaping @MainActor ([Float], Double) -> Void) {
        let format = node.outputFormat(forBus: 0)
        guard format.sampleRate > 0, format.channelCount > 0, format.isStandard,
              let input = AVAudioFormat(standardFormatWithSampleRate: format.sampleRate, channels: 1),
              let converter = AVAudioConverter(from: input, to: Self.outputFormat) else { return nil }
        self.node = node
        self.converter = converter

        // @Sendable keeps the audio queue free of main-actor assertions. The engine can
        // recycle the buffer immediately, so copy its first channel before returning.
        node.installTap(onBus: 0, bufferSize: 4096, format: mono ? input : nil) { @Sendable [weak self] buffer, time in
            guard buffer.frameLength > 0, let channel = buffer.floatChannelData?[0] else { return }
            let samples = Array(UnsafeBufferPointer(start: channel, count: Int(buffer.frameLength)))
            let end = AVAudioTime.seconds(forHostTime: time.hostTime) + Double(samples.count) / buffer.format.sampleRate
            Task { @MainActor [weak self] in
                guard let samples = self?.convert(samples) else { return }
                receive(samples, end)
            }
        }
    }

    func stop() {
        node.removeTap(onBus: 0)
    }

    private func convert(_ samples: [Float]) -> [Float]? {
        let frames = AVAudioFrameCount(samples.count)
        guard let buffer = AVAudioPCMBuffer(pcmFormat: converter.inputFormat, frameCapacity: frames),
              let input = buffer.floatChannelData?[0],
              let output = AVAudioPCMBuffer(pcmFormat: Self.outputFormat, frameCapacity: 8192) else { return nil }
        input.update(from: samples, count: samples.count)
        buffer.frameLength = frames
        var error: NSError?
        var consumed = false
        converter.convert(to: output, error: &error) { _, status in
            if consumed {
                status.pointee = .noDataNow
                return nil
            }
            consumed = true
            status.pointee = .haveData
            return buffer
        }
        guard error == nil, output.frameLength > 0, let channel = output.floatChannelData?[0] else { return nil }
        return Array(UnsafeBufferPointer(start: channel, count: Int(output.frameLength)))
    }
}
