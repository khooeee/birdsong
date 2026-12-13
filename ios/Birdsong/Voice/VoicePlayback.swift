import AVFAudio
import Accelerate
import AudioToolbox

/// Keep the call's single playback queue and apply speaker gain before the echo reference tap.
@MainActor
final class VoicePlayback {
    static let format = AVAudioFormat(standardFormatWithSampleRate: 24_000, channels: 1)!
    private static let boostDB: Float = 8
    let player = AVAudioPlayerNode()
    private var limiter: AVAudioUnitEffect?
    private var chimeScale: Float = 1

    func connect(to engine: AVAudioEngine) {
        engine.attach(player)
        let output = engine.mainMixerNode
        let rate = engine.outputNode.outputFormat(forBus: 0).sampleRate
        var description = AudioComponentDescription(
            componentType: kAudioUnitType_Effect, componentSubType: kAudioUnitSubType_PeakLimiter,
            componentManufacturer: kAudioUnitManufacturer_Apple, componentFlags: 0, componentFlagsMask: 0
        )
        guard rate > 0, let format = AVAudioFormat(standardFormatWithSampleRate: rate, channels: 1),
              AudioComponentFindNext(nil, &description) != nil else {
            engine.connect(player, to: output, format: Self.format)
            return
        }
        // Rate conversion can introduce new peaks. Limit at the output rate.
        let converter = AVAudioMixerNode()
        let limiter = AVAudioUnitEffect(audioComponentDescription: description)
        self.limiter = limiter
        engine.attach(converter)
        engine.attach(limiter)
        engine.connect(player, to: converter, format: Self.format)
        engine.connect(converter, to: limiter, format: format)
        engine.connect(limiter, to: output, format: format)
    }

    /// Change gain at render time so moving an in-progress reply to headphones drops the boost.
    func setSpeaker(_ active: Bool) {
        guard let limiter else { return }
        let gain = active ? Self.boostDB : 0
        let status = AudioUnitSetParameter(limiter.audioUnit, kLimiterParam_PreGain, kAudioUnitScope_Global, 0, gain, 0)
        // The startup and acknowledgement tones already have their own playback levels.
        chimeScale = status == noErr ? pow(10, -gain / 20) : 1
    }

    /// Convert whole PCM16 frames to float at the original rate to preserve playback timestamps.
    func buffer(_ data: Data, speech: Bool) -> AVAudioPCMBuffer? {
        let count = data.count / 2
        guard count > 0,
              let buffer = AVAudioPCMBuffer(pcmFormat: Self.format, frameCapacity: AVAudioFrameCount(count)),
              let samples = buffer.floatChannelData?[0] else { return nil }
        buffer.frameLength = buffer.frameCapacity
        data.withUnsafeBytes { bytes in
            let pcm = bytes.bindMemory(to: Int16.self)
            vDSP_vflt16(pcm.baseAddress!, 1, samples, 1, vDSP_Length(count))
        }
        var scale: Float = (speech ? 1 : chimeScale) / 32_768
        vDSP_vsmul(samples, 1, &scale, samples, 1, vDSP_Length(count))
        return buffer
    }
}
