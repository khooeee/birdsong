import Foundation

/// What a snoozed session waits for.
struct SessionSnooze: Decodable, Sendable, Hashable {
    enum Trigger: Hashable, Sendable {
        /// When it ends, in epoch milliseconds.
        case time(until: Double)
        case pullRequest(PullRequestSnooze)
        /// Any change to a GitHub issue; `label` is the desktop's display text.
        case issue(url: String, label: String?)
        case session(SessionFinishSnooze)
        case manual(group: String)
    }

    let trigger: Trigger

    private enum CodingKeys: String, CodingKey {
        case kind, until, group, url, label
    }

    /// `kind` names the trigger; a PR watch or session's fields sit beside it.
    init(from decoder: any Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        switch try container.decode(String.self, forKey: .kind) {
        case "pullRequest": trigger = .pullRequest(try PullRequestSnooze(from: decoder))
        case "issue":
            trigger = .issue(
                url: try container.decode(String.self, forKey: .url),
                label: try container.decodeIfPresent(String.self, forKey: .label)
            )
        case "session": trigger = .session(try SessionFinishSnooze(from: decoder))
        case "manual": trigger = .manual(group: try container.decode(String.self, forKey: .group))
        default: trigger = .time(until: try container.decode(Double.self, forKey: .until))
        }
    }

    /// What it waits for: "Snoozed until …", "Waiting for checks on owner/repo#12", "Waiting for owner/repo#12 to
    /// merge or close", "Waiting for changes on owner/repo#3" or "Waiting for … to finish".
    var label: String {
        switch trigger {
        case .manual(let group):
            return "Snoozed in \(group)"
        case .session(let watched):
            return "Waiting for \(watched.title) to finish"
        case .pullRequest(let watch):
            if let label = watch.label { return label }
            let pr = GitHubLink.pullRequest(watch.url)?.label ?? watch.url
            return "Waiting for \(watch.condition) on \(pr)"
        case .issue(let url, let label):
            return label ?? "Waiting for changes on \(GitHubLink.issue(url)?.label ?? url)"
        case .time(let until):
            let date = Date(timeIntervalSince1970: until / 1000)
            return "Snoozed until \(date.formatted(date: .abbreviated, time: .shortened))"
        }
    }
}
