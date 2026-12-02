import Foundation

/// One transcript match from Find in History on the Mac.
struct FindInSessionsHit: Decodable, Hashable, Sendable {
    let sessionId: String
    let turnId: String
    let eventId: String
    let title: String
    let agent: String
    let role: String
    let snippet: String
    let at: Double
}
