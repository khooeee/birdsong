import Foundation

struct PullRequestSnooze: Decodable, Sendable, Hashable {
    let url: String
    /// "checks", "approval", "merge" (merged or closed) or "commitStatus".
    let condition: String
}
