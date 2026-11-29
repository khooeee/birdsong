import UIKit

/// The session's Git worktrees and changed files on the Mac.
final class DiffViewController: UIViewController {
    private enum Row {
        case file(root: String, file: GitDiffFile)
        case message(String)
    }

    private struct Section {
        let header: String?
        let rows: [Row]
    }

    private let client: BirdsongClient
    private let sessionId: String
    private var scope = GitDiffScope.all
    private var sections: [Section] = []
    private var loaded = false
    private var failure: String?
    private var loadTask: Task<Void, Never>?
    private let scopes = UISegmentedControl(items: GitDiffScope.allCases.map(\.title))
    private let table = UITableView(frame: .zero, style: .plain)

    init(client: BirdsongClient, sessionId: String) {
        self.client = client
        self.sessionId = sessionId
        super.init(nibName: nil, bundle: nil)
        title = "Diff"
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    deinit { loadTask?.cancel() }

    override func viewDidLoad() {
        super.viewDidLoad()
        navigationItem.largeTitleDisplayMode = .never
        view.backgroundColor = UIColor(resource: .canvas)
        scopes.accessibilityLabel = "Changes to review"
        scopes.selectedSegmentIndex = 0
        scopes.addAction(UIAction { [weak self] _ in self?.selectScope() }, for: .valueChanged)
        table.backgroundColor = .clear
        table.alwaysBounceVertical = true
        table.dataSource = self
        table.delegate = self
        table.refreshControl = UIRefreshControl(frame: .zero, primaryAction: UIAction { [weak self] _ in self?.load() })
        for subview in [scopes, table] {
            subview.translatesAutoresizingMaskIntoConstraints = false
            view.addSubview(subview)
        }
        NSLayoutConstraint.activate([
            scopes.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor, constant: 8),
            scopes.leadingAnchor.constraint(equalTo: view.layoutMarginsGuide.leadingAnchor),
            scopes.trailingAnchor.constraint(equalTo: view.layoutMarginsGuide.trailingAnchor),
            table.topAnchor.constraint(equalTo: scopes.bottomAnchor, constant: 8),
            table.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            table.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            table.bottomAnchor.constraint(equalTo: view.bottomAnchor),
        ])
        load()
    }

    override func updateContentUnavailableConfiguration(using state: UIContentUnavailableConfigurationState) {
        var configuration: UIContentUnavailableConfiguration?
        if let failure {
            var error = UIContentUnavailableConfiguration.empty()
            error.text = "Couldn't load Git changes"
            error.secondaryText = failure
            error.button = .bordered()
            error.button.title = "Retry"
            error.buttonProperties.primaryAction = UIAction { [weak self] _ in self?.load() }
            configuration = error
        } else if !loaded {
            configuration = .loading()
        } else if sections.isEmpty {
            var empty = UIContentUnavailableConfiguration.empty()
            empty.text = "No Git repositories"
            empty.secondaryText = "Add a Git working folder in Files on your Mac."
            configuration = empty
        }
        contentUnavailableConfiguration = configuration
    }

    private func selectScope() {
        let index = scopes.selectedSegmentIndex
        guard GitDiffScope.allCases.indices.contains(index) else { return }
        scope = GitDiffScope.allCases[index]
        sections = []
        table.reloadData()
        table.setContentOffset(CGPoint(x: 0, y: -table.adjustedContentInset.top), animated: false)
        table.refreshControl?.endRefreshing()
        load()
    }

    private func load() {
        loadTask?.cancel()
        if sections.isEmpty { loaded = false }
        failure = nil
        setNeedsUpdateContentUnavailableConfiguration()
        loadTask = Task { [weak self, client, sessionId, scope] in
            do {
                let snapshot = try await client.gitDiff(sessionId: sessionId, scope: scope)
                guard !Task.isCancelled else { return }
                self?.show(snapshot)
            } catch {
                guard !Task.isCancelled else { return }
                self?.failure = error.localizedDescription
                self?.sections = []
            }
            self?.loaded = true
            self?.table.refreshControl?.endRefreshing()
            self?.table.reloadData()
            self?.setNeedsUpdateContentUnavailableConfiguration()
        }
    }

    private func show(_ snapshot: GitDiffSnapshot) {
        sections = snapshot.repositories.map { repo in
            let branch = repo.branch.isEmpty ? "No commits" : repo.branch
            let rows: [Row] = repo.files.isEmpty
                ? [.message("No changes to review.")]
                : repo.files.map { .file(root: repo.root, file: $0) }
            return Section(header: "\(repo.root) · \(branch)", rows: rows)
        }
        if !snapshot.errors.isEmpty {
            sections.append(Section(header: nil, rows: snapshot.errors.map(Row.message)))
        }
    }
}

extension DiffViewController: UITableViewDataSource, UITableViewDelegate {
    func numberOfSections(in tableView: UITableView) -> Int { sections.count }

    func tableView(_ tableView: UITableView, numberOfRowsInSection section: Int) -> Int { sections[section].rows.count }

    func tableView(_ tableView: UITableView, titleForHeaderInSection section: Int) -> String? { sections[section].header }

    func tableView(_ tableView: UITableView, cellForRowAt indexPath: IndexPath) -> UITableViewCell {
        let cell = tableView.dequeueReusableCell(withIdentifier: "DiffRow") ?? UITableViewCell(style: .default, reuseIdentifier: "DiffRow")
        var content = cell.defaultContentConfiguration()
        content.textProperties.lineBreakMode = .byWordWrapping
        cell.backgroundColor = .clear
        switch sections[indexPath.section].rows[indexPath.row] {
        case .file(_, let file):
            content.text = file.displayPath
            content.secondaryText = file.summary
            cell.accessoryType = .disclosureIndicator
        case .message(let message):
            content.text = message
            content.textProperties.color = .secondaryLabel
            cell.accessoryType = .none
        }
        cell.contentConfiguration = content
        return cell
    }

    func tableView(_ tableView: UITableView, willSelectRowAt indexPath: IndexPath) -> IndexPath? {
        if case .file = sections[indexPath.section].rows[indexPath.row] { return indexPath }
        return nil
    }

    func tableView(_ tableView: UITableView, didSelectRowAt indexPath: IndexPath) {
        tableView.deselectRow(at: indexPath, animated: true)
        guard case .file(let root, let file) = sections[indexPath.section].rows[indexPath.row] else { return }
        let patch = DiffPatchViewController(client: client, sessionId: sessionId, root: root, file: file, scope: scope)
        navigationController?.pushViewController(patch, animated: true)
    }
}
