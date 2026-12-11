import Foundation

/// One of a session's pending snoozes: a time, a GitHub PR watch or another session, and what the Mac sends the agent
/// when it ends.
struct SessionSnooze: Decodable, Sendable, Hashable, Identifiable {
    let id: String
    /// A timed snooze's end, in epoch milliseconds.
    let until: Double?
    let pullRequest: PullRequestSnooze?
    /// Absent from an older Mac app.
    let afterSession: SessionFinishSnooze?
    let prompt: String?

    /// What it waits for: "Snoozed until …", "Waiting for checks on owner/repo#12", "Waiting for owner/repo#12 to
    /// merge or close" or "Waiting for … to finish".
    var label: String {
        if let afterSession { return "Waiting for \(afterSession.title) to finish" }
        if let pullRequest {
            let pr = GitHubPullRequest(pullRequest.url)?.label ?? pullRequest.url
            return switch pullRequest.condition {
            case "approval": "Waiting for approval on \(pr)"
            case "merge": "Waiting for \(pr) to merge or close"
            case "commitStatus": "Waiting for commit status on \(pr)"
            default: "Waiting for checks on \(pr)"
            }
        }
        let date = Date(timeIntervalSince1970: (until ?? 0) / 1000)
        return "Snoozed until \(date.formatted(date: .abbreviated, time: .shortened))"
    }
}

extension [SessionSnooze] {
    /// A row's snooze line: the soonest timed snooze, else the first PR watch, and how many more are pending.
    var rowLabel: String? {
        guard let next = filter({ $0.until != nil }).min(by: { $0.until! < $1.until! }) ?? first else { return nil }
        return count > 1 ? "\(next.label) · +\(count - 1) more" : next.label
    }
}
