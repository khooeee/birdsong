import Foundation

/// A session ID from a notification may need to be resolved against the iPhone's current Mac.
struct WatchSessionReference: Codable, Sendable, Hashable {
    let id: String
    let server: String?
}
