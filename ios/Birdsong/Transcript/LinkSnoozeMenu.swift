import UIKit

/// A pull request or issue link's snoozes. Each snoozes the session on it at once.
@MainActor
final class LinkSnoozeMenu {
    private let client: BirdsongClient
    private var session: Session

    init(client: BirdsongClient, session: Session) {
        self.client = client
        self.session = session
    }

    func update(_ session: Session) {
        self.session = session
    }

    /// nil when the Mac isn't signed in to the link's server.
    func menu(for link: GitHubSnoozeLink, from presenter: UIViewController) -> UIMenu? {
        guard let host = link.url.host(), client.githubHosts.contains(host) else { return nil }
        let types = (client.snoozeTypes ?? []).filter { $0.kind == link.kind }
        guard !types.isEmpty else { return nil }
        let actions = types.map { choice in
            UIAction(title: choice.label) { [weak self, weak presenter] _ in
                self?.snooze(until: choice, on: link, from: presenter)
            }
        }
        return UIMenu(title: "Snooze until", image: UIImage(systemName: "clock"), children: actions)
    }

    private func snooze(until choice: SnoozeType, on link: GitHubSnoozeLink, from presenter: UIViewController?) {
        // A PR link from the chat that isn't saved on the session is kept, as a pasted one is.
        let pr = GitHubLink.pullRequest(link.url.absoluteString)
        let rememberUrl = pr.map { !(session.pullRequestUrls ?? []).compactMap(GitHubLink.pullRequest).contains($0) }
        Task { [client, session, weak presenter] in
            do {
                _ = try await client.snoozeSession(
                    session.id, type: choice.type, inputs: ["url": link.url.absoluteString], rememberUrl: rememberUrl
                )
            } catch {
                presenter?.showAlert(title: "Couldn't snooze session", message: error.localizedDescription)
            }
        }
    }
}
