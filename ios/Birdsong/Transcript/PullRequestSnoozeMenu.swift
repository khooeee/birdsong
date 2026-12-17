import UIKit

/// A pull request link's snoozes. Each snoozes the session on that PR at once.
@MainActor
final class PullRequestSnoozeMenu {
    private let client: BirdsongClient
    private var session: Session

    init(client: BirdsongClient, session: Session) {
        self.client = client
        self.session = session
    }

    func update(_ session: Session) {
        self.session = session
    }

    func menu(for pr: GitHubPullRequest, from presenter: UIViewController) -> UIMenu? {
        let types = (client.snoozeTypes ?? []).filter { $0.kind == "pullRequest" }
        guard !types.isEmpty else { return nil }
        let actions = types.map { choice in
            UIAction(title: choice.label) { [weak self, weak presenter] _ in
                self?.snooze(until: choice, on: pr, from: presenter)
            }
        }
        return UIMenu(title: "Snooze until", image: UIImage(systemName: "clock"), children: actions)
    }

    private func snooze(until choice: SnoozeType, on pr: GitHubPullRequest, from presenter: UIViewController?) {
        // A link from the chat that isn't saved on the session is kept, as a pasted one is.
        let saved = (session.pullRequestUrls ?? []).compactMap(GitHubPullRequest.init).contains(pr)
        Task { [client, session, weak presenter] in
            do {
                _ = try await client.snoozeSession(
                    session.id, type: choice.type, inputs: ["url": pr.url.absoluteString], rememberUrl: !saved
                )
            } catch {
                presenter?.showAlert(title: "Couldn't snooze session", message: error.localizedDescription)
            }
        }
    }
}
