import Foundation

struct PullRequestSnooze: Decodable, Sendable, Hashable {
    let url: String
    let condition: String
    var label: String?
}
