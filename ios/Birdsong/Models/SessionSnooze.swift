import Foundation

/// One of a session's pending snoozes: a time or a GitHub PR watch, and what the Mac sends the agent when it ends.
struct SessionSnooze: Decodable, Sendable, Hashable, Identifiable {
    let id: String
    /// A timed snooze's end, in epoch milliseconds.
    let until: Double?
    let pullRequest: PullRequestSnooze?
    let prompts: SnoozePrompts?

    /// What it waits for: "Snoozed until …" or "Waiting for checks on owner/repo#12".
    var label: String {
        if let pullRequest {
            let pr = GitHubPullRequest(pullRequest.url)?.label ?? pullRequest.url
            return "Waiting for \(pullRequest.waitsForApproval ? "approval" : "checks") on \(pr)"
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
