/// What the voice agent is doing, from the call's events (as the desktop's mic button shows it).
enum VoiceActivity: Equatable {
    case idle, thinking, speaking

    /// The activity an event moves to; nil when the event doesn't change it. Direct voice sends
    /// the activity names themselves instead of realtime event types.
    init?(eventType: String) {
        switch eventType {
        case "response.created", "thinking":
            self = .thinking
        case "response.content_part.added", "output_audio_buffer.started", "speaking":
            self = .speaking
        case "output_audio_buffer.stopped", "output_audio_buffer.cleared", "response.done", "idle":
            self = .idle
        default:
            return nil
        }
    }
}
