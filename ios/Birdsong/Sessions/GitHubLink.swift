import Foundation

/// An issue or pull request link on github.com or a GitHub Enterprise server, normalized, with its `owner/repo#12` label.
struct GitHubLink: Equatable {
    let url: URL
    let label: String

    static func issue(_ input: String) -> GitHubLink? { GitHubLink(input, path: "issues") }

    static func pullRequest(_ input: String) -> GitHubLink? { GitHubLink(input, path: "pull") }

    private init?(_ input: String, path: String) {
        let value = input.trimmingCharacters(in: .whitespacesAndNewlines)
        let pattern = #"^https://[A-Za-z0-9.-]+/[A-Za-z0-9_-]+/[A-Za-z0-9_.-]+/\#(path)/[1-9][0-9]*(?:[/?#][^\s]*)?$"#
        guard value.range(of: pattern, options: [.regularExpression, .caseInsensitive]) != nil,
              let link = URLComponents(string: value), let host = link.host?.lowercased(),
              case let parts = link.path.split(separator: "/"),
              parts.count >= 4, parts[1] != ".", parts[1] != "..",
              let number = Int32(parts[3]) else { return nil }
        let repo = "\(parts[0])/\(parts[1])".lowercased()
        guard let url = URL(string: "https://\(host)/\(repo)/\(path)/\(number)") else { return nil }
        self.url = url
        label = "\(repo)#\(number)"
    }
}
