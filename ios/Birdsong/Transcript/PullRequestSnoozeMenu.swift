import UIKit

/// A pull request link's snoozes. Each opens the snooze form filled in for that PR.
@MainActor
final class PullRequestSnoozeMenu {
    private let client: BirdsongClient
    private var session: Session
    /// The rail's sessions, which a snooze can wait for instead.
    private var sessions: [Session] = []

    init(client: BirdsongClient, session: Session) {
        self.client = client
        self.session = session
    }

    func update(sessions: [Session]) {
        self.sessions = sessions
        session = sessions.first { $0.id == session.id } ?? session
    }

    func menu(for pr: GitHubPullRequest, from presenter: UIViewController) -> UIMenu? {
        let types = (client.snoozeTypes ?? []).filter { $0.kind == "pullRequest" }
        guard !types.isEmpty else { return nil }
        let actions = types.map { choice in
            UIAction(title: choice.label + "…") { [weak self, weak presenter] _ in
                guard let presenter else { return }
                self?.showForm(PullRequestSnooze(url: pr.url.absoluteString, condition: choice.key), from: presenter)
            }
        }
        return UIMenu(title: "Snooze until", image: UIImage(systemName: "clock"), children: actions)
    }

    private func showForm(_ prefill: PullRequestSnooze, from presenter: UIViewController) {
        guard presenter.viewIfLoaded?.window != nil, presenter.presentedViewController == nil else { return }
        let form = SnoozeSessionViewController(client: client, session: session, sessions: sessions, prefill: prefill) { _ in }
        presenter.present(UINavigationController(rootViewController: form), animated: true)
    }
}
