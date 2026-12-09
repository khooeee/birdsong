import Foundation

struct PullRequestSnooze: Decodable, Sendable, Hashable {
    let url: String
    /// "checks", "approval" or "merge" (merged or closed); absent from an older Mac app, which only watched checks.
    let condition: String?
}
