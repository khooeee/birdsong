import Foundation

struct MessageBookmark: Decodable, Hashable, Sendable {
    let turnId: String
    let eventId: String
    let role: String
    let preview: String
    let at: Double
}
