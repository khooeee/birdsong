import Foundation

/// A watch on another session that ends when that session finishes its work.
struct SessionFinishSnooze: Decodable, Sendable, Hashable {
    let sessionId: String
    /// The watched session's title, first line only.
    let title: String
}
