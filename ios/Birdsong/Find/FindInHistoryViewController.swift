import UIKit

/// Searches all past and active sessions on the Mac and jumps to the selected match.
@MainActor
final class FindInHistoryViewController: UIViewController {
    private let client: BirdsongClient
    private let onSelect: (FindInSessionsHit) -> Void
    private var searchTask: Task<Void, Never>?
    private var activeSearchId: String?
    private var searchedQuery: String?
    private var results = FindInHistoryResults()
    private var searching = false
    private var scanned = 0
    private var totalSessions = 0
    private var errorMessage: String?

    private let searchBar = UISearchBar()
    private let typeButtons = FindTypeButtonsView()
    private let actionButton = UIButton(type: .system)
    private let resultsView = FindResultsView()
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
        navigationItem.rightBarButtonItem = dismissButton()

        searchBar.placeholder = "Search entire session history…"
        searchBar.searchBarStyle = .minimal
        searchBar.returnKeyType = .search
        searchBar.delegate = self

        actionButton.titleLabel?.font = .preferredFont(forTextStyle: .subheadline)
        actionButton.addAction(UIAction { [weak self] _ in self?.handleActionButton() }, for: .touchUpInside)
        actionButton.isHidden = true

        typeButtons.onToggle = { [weak self] type in
            self?.results.toggleType(type)
            self?.updateResults()
        }

        let topBar = UIStackView(arrangedSubviews: [searchBar, typeButtons, actionButton])
        topBar.axis = .vertical
        topBar.alignment = .fill
        topBar.spacing = 4
        topBar.translatesAutoresizingMaskIntoConstraints = false

        resultsView.onSelect = onSelect
        resultsView.onToggleGroup = { [weak self] sessionId in
            self?.results.toggleGroup(sessionId)
            self?.updateResults()
        }
        resultsView.translatesAutoresizingMaskIntoConstraints = false

        emptyState.translatesAutoresizingMaskIntoConstraints = false

        view.addSubview(topBar)
        view.addSubview(emptyState)
        view.addSubview(resultsView)
        NSLayoutConstraint.activate([
            topBar.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
            topBar.leadingAnchor.constraint(equalTo: view.leadingAnchor, constant: 8),
            topBar.trailingAnchor.constraint(equalTo: view.trailingAnchor, constant: -8),
            resultsView.topAnchor.constraint(equalTo: topBar.bottomAnchor),
            resultsView.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            resultsView.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            resultsView.bottomAnchor.constraint(equalTo: view.bottomAnchor),
        ] + emptyState.edgeConstraints(to: resultsView))

        updateEmptyAndActionState()
        if !(searchBar.text?.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ?? true) {
            runSearch()
        }
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        if !searching, results.hits.isEmpty { searchBar.becomeFirstResponder() }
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
        results.clear()
        updateResults()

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
        results.show(next)
        updateResults()
    }

    private func handleActionButton() {
        if searching {
            guard let id = activeSearchId else { return }
            Task { try? await client.stopFindInHistory(id: id) }
            return
        }
        results.toggleAllGroups()
        updateResults()
    }

    private func updateResults() {
        resultsView.show(results, query: searchedQuery ?? "")
        updateEmptyAndActionState()
    }

    private func updateEmptyAndActionState() {
        let showToggleAll = !searching && !results.groups.isEmpty && results.shownCount < 1000
        if searching {
            actionButton.isHidden = false
            actionButton.setTitle("Show results now", for: .normal)
        } else if showToggleAll {
            actionButton.isHidden = false
            actionButton.setTitle(results.allCollapsed ? "Expand all" : "Collapse all", for: .normal)
        } else {
            actionButton.isHidden = true
        }

        let trimmed = (searchBar.text ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
        let matchesQuery = searchedQuery != nil && searchedQuery == trimmed
        let hasCounts = !searching && matchesQuery && !results.hits.isEmpty
        typeButtons.show(results.types, counts: hasCounts ? results.counts : nil)
        let config = FindInHistoryEmptyState.configuration(
            searching: searching,
            scanned: scanned,
            totalSessions: totalSessions,
            errorMessage: errorMessage,
            matchesQuery: matchesQuery,
            results: results,
            onReveal: { [weak self] type in
                self?.results.revealType(type)
                self?.updateResults()
            }
        )
        emptyState.isHidden = config == nil
        resultsView.isHidden = config != nil
        if let config { emptyState.configuration = config }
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
