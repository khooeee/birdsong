import AVFAudio
import Accelerate
import Foundation

/// Exercise the real playback graph offline, including a route change with speech still queued.
@main
enum CheckVoicePlayback {
    @MainActor
    static func main() throws {
        for rate in [24_000, 44_100, 48_000] {
            let plain = try render(rate, speaker: false, speech: true)
            let speech = try render(rate, speaker: true, speech: true)
            let chime = try render(rate, speaker: true, speech: false)
            let start = (rate / 4)..<(rate * 3 / 4)
            let end = (2 * rate + rate / 4)..<(2 * rate + rate * 3 / 4)
            func gain(_ output: [Float], _ range: Range<Int>) -> Float {
                10 * log10(vDSP.sumOfSquares(output[range]) / vDSP.sumOfSquares(plain[range]))
            }
            precondition(abs(gain(speech, start) - 8) < 0.05)
            precondition(abs(gain(chime, start)) < 0.05)
            precondition(abs(gain(speech, end)) < 0.05)
            precondition(vDSP.maximumMagnitude(speech) <= 1)
            print("Passed voice playback at \(rate) Hz")
        }
    }

    @MainActor
    private static func render(_ rate: Int, speaker: Bool, speech: Bool) throws -> [Float] {
        let engine = AVAudioEngine()
        let format = AVAudioFormat(standardFormatWithSampleRate: Double(rate), channels: 1)!
        try engine.enableManualRenderingMode(.offline, format: format, maximumFrameCount: 512)
        let playback = VoicePlayback()
        playback.connect(to: engine)
        try engine.start()
        defer { engine.stop() }
        playback.setSpeaker(speaker)
        // One second each of quiet speech-level audio, near-full-scale peaks, then quiet audio.
        for amplitude in [5_000.0, 32_760, 5_000] {
            let tone = (0..<24_000).map { Int16(amplitude * sin(Double($0) * .pi / 12)) }
            let pcm = tone.withUnsafeBytes { Data($0) }
            let buffer = playback.buffer(pcm, speech: speech)!
            precondition(buffer.frameLength == 24_000)
            playback.player.scheduleBuffer(buffer)
        }
        playback.player.play()
        let output = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: 512)!
        var samples: [Float] = []
        for seconds in [2, 3] {
            while samples.count < rate * seconds {
                let status = try engine.renderOffline(512, to: output)
                precondition(status == .success && output.frameLength > 0)
                let frames = UnsafeBufferPointer(start: output.floatChannelData![0], count: Int(output.frameLength))
                samples.append(contentsOf: frames)
            }
            playback.setSpeaker(false)
        }
        return samples
    }
}
