import Foundation

/// What VoiceController needs from a voice peer, whether it holds the WebRTC call itself
/// (VoicePeer) or a socket to the Mac's direct pipeline (DirectVoicePeer).
@MainActor
protocol VoicePeerLink: AnyObject {
    var onOpen: ((VoicePeerLink) -> Void)? { get set }
    /// Once per peer: the call closed, failed, never connected, or dropped for too long.
    var onEnded: ((VoicePeerLink, String) -> Void)? { get set }
    /// Activity changes ("idle", "thinking", "speaking") or realtime event types.
    var onEvent: ((VoicePeerLink, String) -> Void)? { get set }
    /// The Mac refused to (re)start voice: stopped or moved meanwhile. Don't retry.
    var onRefused: ((VoicePeerLink, String?) -> Void)? { get set }
    /// Play headerless PCM16 mono 24 kHz audio (the voice-on chime) like the agent's voice.
    func play(_ pcm: Data)
    func setMicPaused(_ paused: Bool)
    func close()
}
