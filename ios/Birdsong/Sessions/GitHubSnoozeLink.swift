import Foundation

/// A pull request or issue link a session can snooze on. `kind` is the kind of snooze type that fits it.
struct GitHubSnoozeLink {
    let url: URL
    let kind: String
}

extension GitHubSnoozeLink {
    init(pullRequest: GitHubLink) {
        self.init(url: pullRequest.url, kind: "pullRequest")
    }

    init?(_ input: String) {
        if let pr = GitHubLink.pullRequest(input) {
            self.init(pullRequest: pr)
        } else if let issue = GitHubLink.issue(input) {
            self.init(url: issue.url, kind: "issue")
        } else {
            return nil
        }
    }
}
