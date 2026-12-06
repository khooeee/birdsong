import AVFAudio
import Foundation

/// The desktop's voice-on sound: two soft rising sine notes (a fifth apart) that confirm voice is listening. Played
/// through the call's audio session, so it comes out wherever the agent's voice does (speaker or AirPods).
@MainActor
enum VoiceOnChime {
    private static let sampleRate = 48_000
    /// Each note's pitch and start, in seconds; the same shape as the desktop's Web Audio chime.
    private static let notes: [(hz: Double, at: Double)] = [(660, 0), (990, 0.09)]
    private static let attack = 0.015
    private static let length = 0.3
    private static let peak = 0.1
    private static let floor = 0.0001
    /// The desktop's shape, 8× (about 18 dB) louder: iOS turns the app's other audio far down during a voice call.
    /// Both notes together peak near 0.86, under full scale.
    private static let boost = 8.0
    private static let wav = makeWav()
    /// Held until the next chime so playback isn't cut short.
    private static var player: AVAudioPlayer?

    static func play() {
        player = try? AVAudioPlayer(data: wav)
        player?.play()
    }

    private static func makeWav() -> Data {
        let frames = Int((notes.last!.at + length) * Double(sampleRate))
        var pcm = Data(capacity: frames * 2)
        for frame in 0..<frames {
            let t = Double(frame) / Double(sampleRate)
            let sample = boost * notes.reduce(0) { $0 + tone(hz: $1.hz, t: t - $1.at) }
            append(&pcm, Int16(sample * Double(Int16.max)))
        }
        return header(dataBytes: pcm.count) + pcm
    }

    /// One note `t` seconds in: a 15 ms fade-in to `peak`, then an exponential fall to near silence at `length`.
    private static func tone(hz: Double, t: Double) -> Double {
        guard t >= 0, t < length else { return 0 }
        let gain = t < attack ? peak * t / attack : peak * pow(floor / peak, (t - attack) / (length - attack))
        return gain * sin(2 * .pi * hz * t)
    }

    /// A 16-bit mono PCM WAV header.
    private static func header(dataBytes: Int) -> Data {
        var data = Data("RIFF".utf8)
        append(&data, UInt32(36 + dataBytes))
        data += Data("WAVEfmt ".utf8)
        append(&data, UInt32(16))
        append(&data, UInt16(1))
        append(&data, UInt16(1))
        append(&data, UInt32(sampleRate))
        append(&data, UInt32(sampleRate * 2))
        append(&data, UInt16(2))
        append(&data, UInt16(16))
        data += Data("data".utf8)
        append(&data, UInt32(dataBytes))
        return data
    }

    private static func append<T: FixedWidthInteger>(_ data: inout Data, _ value: T) {
        withUnsafeBytes(of: value.littleEndian) { data.append(contentsOf: $0) }
    }
}
