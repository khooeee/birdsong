import AVFAudio
import Foundation

/// One short acknowledgment while the user speaks. These PCM chunks travel outside the WebRTC track.
@MainActor
final class VoiceBackchannel {
    private let rate = 24_000
    private var listening = false
    private var id: String?
    private var pcm = Data()
    private var player: AVAudioPlayer?

    func receive(_ type: String, id incoming: String?, delta: String?) {
        switch type {
        case "input_audio_buffer.speech_started":
            reset()
            listening = true
        case "input_audio_buffer.speech_stopped", "input_audio_buffer.cleared":
            reset()
        case "output_audio_buffer.started":
            close()
        case "response.backchannel.audio.delta":
            guard listening, let incoming, !incoming.isEmpty, let delta else { return }
            if id == nil { id = incoming }
            guard incoming == id else { return }
            guard let chunk = Data(base64Encoded: delta), pcm.count + chunk.count <= rate * 2 * 2 else { return reset() }
            pcm += chunk
        case "response.backchannel.audio.done":
            guard listening, id != nil, incoming == id else { return }
            defer { reset() }
            guard !pcm.isEmpty, pcm.count.isMultiple(of: 2) else { return }
            player = try? AVAudioPlayer(data: voiceWav(pcm, sampleRate: rate))
            player?.play()
        default:
            break
        }
    }

    func close() {
        reset()
        player?.stop()
        player = nil
    }

    private func reset() {
        listening = false
        id = nil
        pcm.removeAll()
    }
}
