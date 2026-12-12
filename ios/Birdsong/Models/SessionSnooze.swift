import Foundation

/// A session's snooze and what the Mac sends the agent when it ends.
struct SessionSnooze: Decodable, Sendable, Hashable {
    enum Trigger: Hashable, Sendable {
        /// When it ends, in epoch milliseconds.
        case time(until: Double)
        case pullRequest(PullRequestSnooze)
        case session(SessionFinishSnooze)
        case manual(group: String)
    }

    let trigger: Trigger
    let prompt: String?

    private enum CodingKeys: String, CodingKey {
        case kind, until, group, prompt
    }

    /// `kind` names the trigger; a PR watch or session's fields sit beside it.
    init(from decoder: any Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        switch try container.decode(String.self, forKey: .kind) {
        case "pullRequest": trigger = .pullRequest(try PullRequestSnooze(from: decoder))
        case "session": trigger = .session(try SessionFinishSnooze(from: decoder))
        case "manual": trigger = .manual(group: try container.decode(String.self, forKey: .group))
        default: trigger = .time(until: try container.decode(Double.self, forKey: .until))
        }
        if case .manual = trigger {
            prompt = nil
        } else {
            prompt = try container.decodeIfPresent(String.self, forKey: .prompt)
        }
    }

    /// What it waits for: "Snoozed until …", "Waiting for checks on owner/repo#12", "Waiting for owner/repo#12 to
    /// merge or close" or "Waiting for … to finish".
    var label: String {
        switch trigger {
        case .manual(let group):
            return "Snoozed in \(group)"
        case .session(let watched):
            return "Waiting for \(watched.title) to finish"
        case .pullRequest(let watch):
            let pr = GitHubPullRequest(watch.url)?.label ?? watch.url
            return switch watch.condition {
            case "approval": "Waiting for approval on \(pr)"
            case "merge": "Waiting for \(pr) to merge or close"
            case "commitStatus": "Waiting for commit status on \(pr)"
            default: "Waiting for checks on \(pr)"
            }
        case .time(let until):
            let date = Date(timeIntervalSince1970: until / 1000)
            return "Snoozed until \(date.formatted(date: .abbreviated, time: .shortened))"
        }
    }
}
