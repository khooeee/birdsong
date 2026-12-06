import Foundation

struct PullRequestSnooze: Decodable, Sendable, Hashable {
    let url: String
    let repin: Bool
    let condition: String?

    var waitsForApproval: Bool { condition == "approval" }
}
