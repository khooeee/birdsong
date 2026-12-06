import Foundation

enum WatchSnapshot: Codable, Sendable {
    struct Rail: Codable, Sendable {
        let server: String
        let sessions: [WatchSessionSummary]
    }

    struct Chat: Codable, Sendable {
        let server: String
        let session: WatchSessionSummary
        let turns: [Turn]
    }

    struct Turn: Codable, Sendable, Identifiable, Equatable {
        let id: String
        let user: String
        let systemPrompt: Bool
        let steers: String
        let assistant: String
        let status: String
        let queued: Bool?
    }

    case sessions(Rail)
    case chat(Chat)
    case failure(String)
}
