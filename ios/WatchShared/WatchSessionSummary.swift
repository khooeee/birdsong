import Foundation

struct WatchSessionSummary: Codable, Sendable, Identifiable {
    let id: String
    let title: String
    let status: String
    let unread: Bool?
}
