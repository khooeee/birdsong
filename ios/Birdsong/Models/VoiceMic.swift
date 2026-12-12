/// A new id for every mobile connection keeps delayed controls on the right call.
struct VoiceMic: Codable, Sendable {
    let id: String?
    let paused: Bool
}
