@preconcurrency import WebRTC

/// How voice uses the audio session: a hands-free call on the speaker, or AirPods when connected. CallKit turns the
/// session on and off, so WebRTC runs its audio by hand, only while the call holds the session.
enum VoiceAudioSession {
    private static let setup: Void = {
        let config = RTCAudioSessionConfiguration.webRTC()
        config.category = AVAudioSession.Category.playAndRecord.rawValue
        // Voice chat turns on Apple's echo cancellation, so the agent doesn't hear itself on the speaker.
        config.mode = AVAudioSession.Mode.voiceChat.rawValue
        config.categoryOptions = [.defaultToSpeaker, .allowBluetoothHFP]
        RTCAudioSessionConfiguration.setWebRTC(config)
        RTCAudioSession.sharedInstance().useManualAudio = true
    }()

    /// Call before the first peer connection.
    static func configure() {
        setup
    }

    /// Sets the call's category before CallKit turns the session on, so it starts on the speaker.
    static func prepare() {
        configure()
        let session = RTCAudioSession.sharedInstance()
        session.lockForConfiguration()
        defer { session.unlockForConfiguration() }
        try? session.setConfiguration(RTCAudioSessionConfiguration.webRTC())
    }

    /// CallKit turned the session on: WebRTC may start the mic and the agent's audio.
    static func activated(_ audioSession: AVAudioSession) {
        let session = RTCAudioSession.sharedInstance()
        session.audioSessionDidActivate(audioSession)
        session.isAudioEnabled = true
    }

    static func deactivated(_ audioSession: AVAudioSession) {
        let session = RTCAudioSession.sharedInstance()
        session.audioSessionDidDeactivate(audioSession)
        session.isAudioEnabled = false
    }
}
