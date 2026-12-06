import Foundation

enum WatchRequest: Codable, Sendable {
    case sessions
    case chat(WatchSessionReference)
}
