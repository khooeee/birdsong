import UIKit

final class SessionPullRequestsViewController: UITableViewController {
    private let client: BirdsongClient
    private let sessionId: String
    private var links: [GitHubPullRequest]
    private var saving = false
    private let entryCell = UITableViewCell()
    private let urlField = UITextField()
    private let addButton = UIButton(configuration: .plain())

    init(client: BirdsongClient, sessionId: String, links: [GitHubPullRequest]) {
        self.client = client
        self.sessionId = sessionId
        self.links = links
        super.init(style: .insetGrouped)
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    override func viewDidLoad() {
        super.viewDidLoad()
        title = "Pull requests"
        navigationItem.rightBarButtonItem = UIBarButtonItem(systemItem: .done, primaryAction: UIAction { [weak self] _ in
            self?.dismiss(animated: true)
        })
        tableView.keyboardDismissMode = .interactive
        tableView.register(UITableViewCell.self, forCellReuseIdentifier: "PullRequest")

        urlField.placeholder = "GitHub pull request URL"
        urlField.accessibilityLabel = "GitHub pull request URL"
        urlField.keyboardType = .URL
        urlField.autocorrectionType = .no
        urlField.autocapitalizationType = .none
        urlField.returnKeyType = .done
        urlField.setContentCompressionResistancePriority(.defaultLow, for: .horizontal)
        urlField.addAction(UIAction { [weak self] _ in self?.updateActions() }, for: .editingChanged)
        urlField.addAction(UIAction { [weak self] _ in self?.addLink() }, for: .editingDidEndOnExit)

        addButton.configuration?.title = "Add"
        addButton.addAction(UIAction { [weak self] _ in self?.addLink() }, for: .touchUpInside)
        let entry = UIStackView(arrangedSubviews: [urlField, addButton])
        entry.spacing = 8
        entry.translatesAutoresizingMaskIntoConstraints = false
        entryCell.selectionStyle = .none
        entryCell.contentView.addSubview(entry)
        let margins = entryCell.contentView.layoutMarginsGuide
        NSLayoutConstraint.activate([
            entry.leadingAnchor.constraint(equalTo: margins.leadingAnchor),
            entry.trailingAnchor.constraint(equalTo: margins.trailingAnchor),
            entry.topAnchor.constraint(equalTo: margins.topAnchor),
            entry.bottomAnchor.constraint(equalTo: margins.bottomAnchor),
        ])
        updateActions()
    }

    func update(_ links: [GitHubPullRequest]) {
        self.links = links
        guard isViewLoaded else { return }
        tableView.reloadSections(IndexSet(integer: 1), with: .none)
    }

    override func numberOfSections(in tableView: UITableView) -> Int { 2 }

    override func tableView(_ tableView: UITableView, numberOfRowsInSection section: Int) -> Int {
        section == 0 ? 1 : links.count
    }

    override func tableView(_ tableView: UITableView, cellForRowAt indexPath: IndexPath) -> UITableViewCell {
        guard indexPath.section == 1 else { return entryCell }
        let pr = links[indexPath.row]
        let cell = tableView.dequeueReusableCell(withIdentifier: "PullRequest", for: indexPath)
        var content = cell.defaultContentConfiguration()
        content.text = pr.label
        cell.contentConfiguration = content

        var remove = UIButton.Configuration.plain()
        remove.image = UIImage(systemName: "xmark")
        let button = UIButton(configuration: remove, primaryAction: UIAction { [weak self] _ in
            self?.removeLink(pr)
        })
        button.accessibilityLabel = "Remove \(pr.label)"
        button.isEnabled = !saving
        button.sizeToFit()
        cell.accessoryView = button
        return cell
    }

    override func tableView(_ tableView: UITableView, didSelectRowAt indexPath: IndexPath) {
        tableView.deselectRow(at: indexPath, animated: true)
        if indexPath.section == 1 { UIApplication.shared.open(links[indexPath.row].url) }
    }

    private func addLink() {
        let url = (urlField.text ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
        guard !url.isEmpty else { return }
        let before = links
        edit {
            let updated = try await self.client.addSessionPullRequest(sessionId: self.sessionId, url: url)
            if self.links == before { self.update(updated.compactMap(GitHubPullRequest.init)) }
            self.urlField.text = nil
        }
    }

    private func removeLink(_ pr: GitHubPullRequest) {
        let before = links
        edit {
            try await self.client.removeSessionPullRequest(sessionId: self.sessionId, url: pr.url)
            if self.links == before { self.update(before.filter { $0 != pr }) }
        }
    }

    private func edit(_ operation: @escaping @MainActor () async throws -> Void) {
        guard !saving else { return }
        saving = true
        updateActions()
        Task {
            defer {
                saving = false
                updateActions()
            }
            do { try await operation() }
            catch { showAlert(title: "Couldn't update pull requests", message: error.localizedDescription) }
        }
    }

    private func updateActions() {
        addButton.isEnabled = !saving && !(urlField.text ?? "").trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
        urlField.isEnabled = !saving
        navigationItem.rightBarButtonItem?.isEnabled = !saving
        navigationController?.isModalInPresentation = saving
        for cell in tableView.visibleCells {
            (cell.accessoryView as? UIControl)?.isEnabled = !saving
        }
    }
}
