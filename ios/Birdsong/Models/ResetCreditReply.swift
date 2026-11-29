import Foundation

/// What the Mac's Codex said about a reset request, e.g. "reset" or "noCredit".
struct ResetCreditReply: Decodable, Sendable {
    let outcome: String
}
