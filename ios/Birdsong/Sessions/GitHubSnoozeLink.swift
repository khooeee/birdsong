import Foundation

/// A pull request or issue link a session can snooze on. `kind` is the kind of snooze type that fits it.
struct GitHubSnoozeLink {
    let url: URL
    let kind: String
}

extension GitHubSnoozeLink {
    init(_ pr: GitHubPullRequest) {
        self.init(url: pr.url, kind: "pullRequest")
    }

    init?(_ input: String) {
        if let pr = GitHubPullRequest(input) {
            self.init(pr)
        } else if let issue = GitHubIssue(input) {
            self.init(url: issue.url, kind: "issue")
        } else {
            return nil
        }
    }
}
