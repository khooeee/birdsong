import Foundation

struct WatchVoiceClip: Codable, Sendable {
    static let metadataKey = "voiceClip"

    let id: UUID
    let attempt: UUID
    let session: WatchSessionReference

    struct Result: Codable, Sendable {
        static let metadataKey = "voiceResult"

        let id: UUID
        let attempt: UUID
        let error: String?
    }

    func result(error: String? = nil) -> Result {
        Result(id: id, attempt: attempt, error: error)
    }
}
