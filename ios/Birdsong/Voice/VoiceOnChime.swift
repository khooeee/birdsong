import Foundation

/// The desktop's voice-on sound: two soft rising sine notes (a fifth apart) that confirm voice is listening.
/// Headerless PCM16 mono at the call's playback rate, so the peer plays it like the agent's voice — an
/// AVAudioPlayer here is "other audio" to iOS during the call and comes out barely audible.
enum VoiceOnChime {
    private static let sampleRate = 24_000
    /// Each note's pitch and start, in seconds; the same shape as the desktop's Web Audio chime.
    private static let notes: [(hz: Double, at: Double)] = [(660, 0), (990, 0.09)]
    private static let attack = 0.015
    private static let length = 0.3
    private static let peak = 0.1
    private static let floor = 0.0001
    /// Loud enough to hear on a phone speaker; both notes together peak near 0.86, under full scale.
    private static let boost = 8.0
    static let pcm = makePcm()

    private static func makePcm() -> Data {
        let frames = Int((notes.last!.at + length) * Double(sampleRate))
        var pcm = Data(capacity: frames * 2)
        for frame in 0..<frames {
            let t = Double(frame) / Double(sampleRate)
            let sample = boost * notes.reduce(0) { $0 + tone(hz: $1.hz, t: t - $1.at) }
            var value = Int16(sample * Double(Int16.max)).littleEndian
            withUnsafeBytes(of: &value) { pcm.append(contentsOf: $0) }
        }
        return pcm
    }

    /// One note `t` seconds in: a 15 ms fade-in to `peak`, then an exponential fall to near silence at `length`.
    private static func tone(hz: Double, t: Double) -> Double {
        guard t >= 0, t < length else { return 0 }
        let gain = t < attack ? peak * t / attack : peak * pow(floor / peak, (t - attack) / (length - attack))
        return gain * sin(2 * .pi * hz * t)
    }
}
