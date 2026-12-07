import UIKit

final class SessionPullRequestLinks: UIStackView {
    private let row = UIStackView()
    private let open = UIButton(configuration: .plain())
    private let manage = UIButton(configuration: .plain())
    private var links: [GitHubPullRequest] = []
    var onRemove: (@MainActor (GitHubPullRequest) -> Void)?

    init() {
        super.init(frame: .zero)
        axis = .vertical
        row.spacing = 4
        open.contentHorizontalAlignment = .leading
        open.setContentCompressionResistancePriority(.defaultLow, for: .horizontal)
        open.addAction(UIAction { [weak self] _ in
            guard let url = self?.links.first?.url else { return }
            UIApplication.shared.open(url)
        }, for: .touchUpInside)
        manage.configuration?.image = UIImage(systemName: "ellipsis")
        manage.accessibilityLabel = "Manage pull requests"
        manage.showsMenuAsPrimaryAction = true
        manage.setContentHuggingPriority(.required, for: .horizontal)
        row.addArrangedSubview(open)
        row.addArrangedSubview(manage)
        addArrangedSubview(row)
        row.isHidden = true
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

    func update(_ urls: [String]?) {
        let next = (urls ?? []).compactMap(GitHubPullRequest.init)
        guard next != links else { return }
        links = next
        row.isHidden = next.isEmpty
        open.configuration?.title = next.first?.label
        manage.configuration?.title = next.count > 1 ? "+\(next.count - 1) more" : nil
        manage.configuration?.image = next.count > 1 ? nil : UIImage(systemName: "ellipsis")
        manage.menu = UIMenu(title: "Pull requests", children: next.map { pr in
            let open = UIAction(title: "Open in GitHub", image: UIImage(systemName: "arrow.up.right")) { _ in
                UIApplication.shared.open(pr.url)
            }
            let remove = UIAction(title: "Remove", image: UIImage(systemName: "xmark"), attributes: .destructive) {
                [weak self] _ in self?.onRemove?(pr)
            }
            return UIMenu(title: pr.label, options: next.count == 1 ? .displayInline : [], children: [open, remove])
        })
    }
}
