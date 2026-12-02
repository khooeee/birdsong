import UIKit

/// Searches all past and active sessions on the Mac and jumps to the selected match.
@MainActor
final class FindInHistoryViewController: UIViewController {
    private struct HitRow: Hashable {
        let id: String
        let hit: FindInSessionsHit
    }

    private let client: BirdsongClient
    private let onSelect: (FindInSessionsHit) -> Void
    private var searchTask: Task<Void, Never>?
    private var activeSearchId: String?
    private var searchedQuery: String?
    private var hits: [FindInSessionsHit] = []
    private var groups: [FindHitGroup] = []
    private var collapsed: Set<String> = []
    private var searching = false
    private var scanned = 0
    private var totalSessions = 0
    private var errorMessage: String?

    private let searchBar = UISearchBar()
    private let actionButton = UIButton(type: .system)
    private lazy var collectionView = UICollectionView(frame: .zero, collectionViewLayout: makeLayout())
    private lazy var dataSource = makeDataSource()
    private let emptyState = UIContentUnavailableView(configuration: .empty())

    init(client: BirdsongClient, initialQuery: String = "", onSelect: @escaping (FindInSessionsHit) -> Void) {
        self.client = client
        self.onSelect = onSelect
        super.init(nibName: nil, bundle: nil)
        searchBar.text = initialQuery
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    override func viewDidLoad() {
        super.viewDidLoad()
        title = "Find in History"
        view.backgroundColor = UIColor(resource: .canvas)
        navigationItem.rightBarButtonItem = UIBarButtonItem(
            systemItem: .close,
            primaryAction: UIAction { [weak self] _ in self?.dismiss(animated: true) }
        )

        searchBar.placeholder = "Search entire session history…"
        searchBar.searchBarStyle = .minimal
        searchBar.returnKeyType = .search
        searchBar.delegate = self

        actionButton.titleLabel?.font = .preferredFont(forTextStyle: .subheadline)
        actionButton.addAction(UIAction { [weak self] _ in self?.handleActionButton() }, for: .touchUpInside)
        actionButton.isHidden = true

        let topBar = UIStackView(arrangedSubviews: [searchBar, actionButton])
        topBar.axis = .vertical
        topBar.alignment = .fill
        topBar.spacing = 4
        topBar.translatesAutoresizingMaskIntoConstraints = false

        collectionView.backgroundColor = .clear
        collectionView.delegate = self
        collectionView.keyboardDismissMode = .onDrag
        collectionView.translatesAutoresizingMaskIntoConstraints = false

        emptyState.translatesAutoresizingMaskIntoConstraints = false

        view.addSubview(topBar)
        view.addSubview(emptyState)
        view.addSubview(collectionView)
        NSLayoutConstraint.activate([
            topBar.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
            topBar.leadingAnchor.constraint(equalTo: view.leadingAnchor, constant: 8),
            topBar.trailingAnchor.constraint(equalTo: view.trailingAnchor, constant: -8),
            emptyState.topAnchor.constraint(equalTo: topBar.bottomAnchor),
            emptyState.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            emptyState.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            emptyState.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            collectionView.topAnchor.constraint(equalTo: topBar.bottomAnchor),
            collectionView.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            collectionView.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            collectionView.bottomAnchor.constraint(equalTo: view.bottomAnchor),
        ])

        updateEmptyAndActionState()
        if !(searchBar.text?.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ?? true) {
            runSearch()
        }
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        if !searching, groups.isEmpty { searchBar.becomeFirstResponder() }
    }

    override func viewDidDisappear(_ animated: Bool) {
        super.viewDidDisappear(animated)
        if isBeingDismissed || navigationController?.isBeingDismissed == true {
            searchTask?.cancel()
            searchTask = nil
        }
    }

    private func runSearch() {
        let needle = (searchBar.text ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
        guard !needle.isEmpty else { return }
        searchBar.resignFirstResponder()
        searchTask?.cancel()

        let searchId = UUID().uuidString
        activeSearchId = searchId
        searchedQuery = needle
        searching = true
        scanned = 0
        totalSessions = 0
        errorMessage = nil
        hits = []
        groups = []
        collapsed = []
        applySnapshot()
        updateEmptyAndActionState()

        var pending: [FindInSessionsHit] = []
        searchTask = Task { [weak self] in
            guard let self else { return }
            do {
                for try await event in client.findInHistory(query: needle, id: searchId) {
                    if Task.isCancelled { return }
                    switch event {
                    case .findProgress(let nextScanned, let total, _):
                        scanned = nextScanned
                        totalSessions = total
                        updateEmptyAndActionState()
                    case .findChunk(let added):
                        pending.append(contentsOf: added)
                    case .findDone:
                        searching = false
                        publishHits(pending)
                        return
                    default:
                        break
                    }
                }
                searching = false
                publishHits(pending)
            } catch is CancellationError {
                return
            } catch {
                searching = false
                errorMessage = error.localizedDescription
                updateEmptyAndActionState()
            }
        }
    }

    private func publishHits(_ next: [FindInSessionsHit]) {
        hits = next
        groups = FindHitGroup.group(next)
        collapsed = groups.count <= 5 ? [] : Set(groups.map(\.sessionId))
        applySnapshot()
        updateEmptyAndActionState()
    }

    private func handleActionButton() {
        if searching {
            guard let id = activeSearchId else { return }
            Task { try? await client.stopFindInHistory(id: id) }
            return
        }
        let allCollapsed = !groups.isEmpty && groups.allSatisfy { collapsed.contains($0.sessionId) }
        collapsed = allCollapsed ? [] : Set(groups.map(\.sessionId))
        applySnapshot()
        updateEmptyAndActionState()
    }

    private func toggleGroup(_ sessionId: String) {
        if collapsed.contains(sessionId) { collapsed.remove(sessionId) } else { collapsed.insert(sessionId) }
        applySnapshot()
        updateEmptyAndActionState()
    }

    private func updateEmptyAndActionState() {
        let showToggleAll = !searching && !groups.isEmpty && hits.count < 1000
        if searching {
            actionButton.isHidden = false
            actionButton.setTitle("Show results now", for: .normal)
        } else if showToggleAll {
            actionButton.isHidden = false
            let allCollapsed = groups.allSatisfy { collapsed.contains($0.sessionId) }
            actionButton.setTitle(allCollapsed ? "Expand all" : "Collapse all", for: .normal)
        } else {
            actionButton.isHidden = true
        }

        let trimmed = (searchBar.text ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
        let matchesQuery = searchedQuery != nil && searchedQuery == trimmed
        let config = FindInHistoryEmptyState.configuration(
            searching: searching,
            scanned: scanned,
            totalSessions: totalSessions,
            errorMessage: errorMessage,
            matchesQuery: matchesQuery,
            hasResults: !groups.isEmpty
        )
        emptyState.isHidden = config == nil
        collectionView.isHidden = config != nil
        if let config { emptyState.configuration = config }
    }

    private func applySnapshot() {
        var snapshot = NSDiffableDataSourceSnapshot<String, HitRow>()
        for group in groups {
            snapshot.appendSections([group.sessionId])
            if !collapsed.contains(group.sessionId) {
                let rows = group.hits.enumerated().map { index, hit in
                    HitRow(id: "\(hit.sessionId):\(hit.eventId):\(index)", hit: hit)
                }
                snapshot.appendItems(rows, toSection: group.sessionId)
            }
        }
        dataSource.apply(snapshot, animatingDifferences: false)
    }

    private func makeLayout() -> UICollectionViewLayout {
        var config = UICollectionLayoutListConfiguration(appearance: .insetGrouped)
        config.headerMode = .supplementary
        config.backgroundColor = .clear
        return UICollectionViewCompositionalLayout.list(using: config)
    }

    private func makeDataSource() -> UICollectionViewDiffableDataSource<String, HitRow> {
        let cell = UICollectionView.CellRegistration<FindInHistoryCell, HitRow> { [weak self] cell, _, row in
            cell.configure(with: row.hit, query: self?.searchedQuery ?? "")
        }
        let header = UICollectionView.SupplementaryRegistration<UICollectionViewListCell>(
            elementKind: UICollectionView.elementKindSectionHeader
        ) { [weak self] view, _, indexPath in
            guard let self, let group = groups[safe: indexPath.section] else { return }
            let isOpen = !collapsed.contains(group.sessionId)
            var content = view.defaultContentConfiguration()
            content.text = group.title
            content.textProperties.numberOfLines = 2
            content.textProperties.font = .preferredFont(forTextStyle: .headline)
            content.image = UIImage(systemName: isOpen ? "chevron.down" : "chevron.right")
            content.imageProperties.tintColor = .secondaryLabel
            if !isOpen, let first = group.hits.first {
                let date = Date(timeIntervalSince1970: first.at / 1000)
                let isToday = Calendar.current.isDateInToday(date)
                content.secondaryText = date.formatted(date: isToday ? .omitted : .abbreviated, time: .shortened)
                content.secondaryTextProperties.color = .secondaryLabel
            }
            view.contentConfiguration = content
            view.gestureRecognizers?.forEach(view.removeGestureRecognizer)
            let tap = HeaderTapGesture(target: self, action: #selector(handleHeaderTap(_:)))
            tap.sessionId = group.sessionId
            view.addGestureRecognizer(tap)
        }
        let dataSource = UICollectionViewDiffableDataSource<String, HitRow>(collectionView: collectionView) {
            collectionView, indexPath, row in
            collectionView.dequeueConfiguredReusableCell(using: cell, for: indexPath, item: row)
        }
        dataSource.supplementaryViewProvider = { collectionView, _, indexPath in
            collectionView.dequeueConfiguredReusableSupplementary(using: header, for: indexPath)
        }
        return dataSource
    }

    @objc private func handleHeaderTap(_ sender: HeaderTapGesture) {
        if let sessionId = sender.sessionId { toggleGroup(sessionId) }
    }
}

private final class HeaderTapGesture: UITapGestureRecognizer {
    var sessionId: String?
}

private extension Array {
    subscript(safe index: Int) -> Element? {
        indices.contains(index) ? self[index] : nil
    }
}

extension FindInHistoryViewController: UISearchBarDelegate {
    func searchBarSearchButtonClicked(_ searchBar: UISearchBar) {
        runSearch()
    }

    func searchBar(_ searchBar: UISearchBar, textDidChange searchText: String) {
        if !searching { updateEmptyAndActionState() }
    }
}

extension FindInHistoryViewController: UICollectionViewDelegate {
    func collectionView(_ collectionView: UICollectionView, didSelectItemAt indexPath: IndexPath) {
        collectionView.deselectItem(at: indexPath, animated: true)
        guard let row = dataSource.itemIdentifier(for: indexPath) else { return }
        onSelect(row.hit)
    }
}
