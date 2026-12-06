import Foundation

struct PullRequestSnooze: Decodable, Sendable, Hashable {
    let url: String
    let condition: String?

    var waitsForApproval: Bool { condition == "approval" }
}
