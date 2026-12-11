import Foundation

struct PullRequestSnooze: Decodable, Sendable, Hashable {
    let url: String
    /// "checks", "approval", "merge" (merged or closed) or "commitStatus"; absent from an older Mac app, which only watched checks.
    let condition: String?
}
