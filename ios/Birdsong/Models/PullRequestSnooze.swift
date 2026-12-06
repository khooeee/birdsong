import Foundation

struct PullRequestSnooze: Decodable, Sendable, Hashable {
    let url: String
    let repin: Bool
}
