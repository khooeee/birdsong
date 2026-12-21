import UIKit

final class SessionPullRequestLinks: UIStackView {
    private let visibleLimit = 3
    private let linkRow = UIStackView()
    private let manage = UIButton(configuration: .plain())
    private var links: [GitHubPullRequest] = []
    private weak var manager: SessionPullRequestsViewController?
    weak var presenter: TranscriptViewController?

    init() {
        super.init(frame: .zero)
        axis = .vertical
        linkRow.distribution = .fillEqually
        manage.accessibilityLabel = "Add pull request"
        manage.configuration?.title = "Add PR link"
        manage.setContentHuggingPriority(.required, for: .horizontal)
        manage.setContentCompressionResistancePriority(.required, for: .horizontal)
        manage.addAction(UIAction { [weak self] _ in self?.showManager() }, for: .touchUpInside)
        let row = UIStackView(arrangedSubviews: [linkRow, manage])
        row.alignment = .center
        row.spacing = 4
        addArrangedSubview(row)
    }

    @available(*, unavailable)
    required init(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    func install(in view: UIView, above transcript: UIView) {
        translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(self)
        NSLayoutConstraint.activate([
            topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
            leadingAnchor.constraint(equalTo: view.layoutMarginsGuide.leadingAnchor),
            trailingAnchor.constraint(equalTo: view.layoutMarginsGuide.trailingAnchor),
            transcript.topAnchor.constraint(equalTo: bottomAnchor),
        ])
    }

    func update(_ urls: [String]?, refreshMenu: Bool = false) {
        let next = (urls ?? []).compactMap(GitHubPullRequest.init)
        guard refreshMenu || next != links else { return }
        links = next
        manager?.update(next)

        linkRow.arrangedSubviews.forEach { $0.removeFromSuperview() }
        for pr in next.prefix(visibleLimit) {
            var configuration = UIButton.Configuration.plain()
            configuration.title = pr.label
            configuration.titleLineBreakMode = .byTruncatingMiddle
            configuration.contentInsets = NSDirectionalEdgeInsets(top: 4, leading: 2, bottom: 4, trailing: 2)
            let button = UIButton(configuration: configuration, primaryAction: UIAction { _ in
                UIApplication.shared.open(pr.url)
            })
            button.accessibilityLabel = pr.label
            if let presenter {
                button.menu = presenter.snoozeMenu.menu(for: GitHubSnoozeLink(pr), from: presenter)
                button.preferredMenuElementOrder = .fixed
            }
            button.setContentCompressionResistancePriority(.defaultLow, for: .horizontal)
            linkRow.addArrangedSubview(button)
        }
        let overflow = next.count - visibleLimit
        manage.accessibilityLabel = next.isEmpty ? "Add pull request" : "Manage pull requests"
        manage.configuration?.title = overflow > 0 ? "+\(overflow) more" : next.isEmpty ? "Add PR link" : "Manage"
    }

    private func showManager() {
        guard let presenter else { return }
        let manager = SessionPullRequestsViewController(client: presenter.client, sessionId: presenter.sessionId, links: links)
        self.manager = manager
        presenter.present(UINavigationController(rootViewController: manager), animated: true)
    }
}
