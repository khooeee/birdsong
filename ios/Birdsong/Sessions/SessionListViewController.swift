import UIKit

/// The desktop rail, live: pinned then recent, with a spinner on running sessions and a dot on unread ones.
/// Pull to reconnect, which brings the rail fresh.
final class SessionListViewController: UIViewController {
    private enum Section: Hashable {
        case pinned, recent
    }

    private let client: BirdsongClient
    private let voice: VoiceController
    private let onPairTapped: () -> Void
    private let subscription: EventSubscription
    private var list: SessionList?
    private var sessionsById: [String: Session] = [:] {
        didSet { AppBadge.show(sessionsById.values) }
    }
    private lazy var contextMenu = SessionContextMenu(client: client, presenter: self) { [weak self] session in
        self?.openIfOnRail(session)
    }
    private var filter = ""
    private var transcriptAnchors: [String: TranscriptScrollAnchor] = [:]
    /// A notification tap that arrived before the rail did.
    private var pendingSessionId: String?
    private var connection: EventSubscription.State = .connecting(again: false)
    private lazy var collectionView = UICollectionView(frame: .zero, collectionViewLayout: makeLayout())
    private lazy var dataSource = makeDataSource()
    private let emptyState = UIContentUnavailableView(configuration: .loading())

    init(client: BirdsongClient, voice: VoiceController, onPairTapped: @escaping () -> Void) {
        self.client = client
        self.voice = voice
        self.onPairTapped = onPairTapped
        subscription = EventSubscription(client: client, path: ["events"])
        super.init(nibName: nil, bundle: nil)
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    override func viewDidLoad() {
        super.viewDidLoad()
        title = "Sessions"
        // Pull-down menu: schedules and connection live here instead of on the bar.
        let settings = UIBarButtonItem(
            image: UIImage(systemName: "gearshape"),
            menu: UIMenu(children: [
                UIAction(title: "Reminders", image: UIImage(systemName: "bell")) { [weak self] _ in
                    self?.showSchedules(.reminders)
                },
                UIAction(title: "CRONs", image: UIImage(systemName: "clock")) { [weak self] _ in
                    self?.showSchedules(.crons)
                },
                UIAction(title: "Connection", image: UIImage(systemName: "antenna.radiowaves.left.and.right")) { [weak self] _ in
                    self?.onPairTapped()
                },
            ])
        )
        settings.accessibilityLabel = "Settings"
        let newSession = UIBarButtonItem(
            systemItem: .add,
            primaryAction: UIAction { [weak self] _ in self?.showNewSession() }
        )
        newSession.accessibilityLabel = "New session"
        let usage = UIBarButtonItem(
            image: UIImage(resource: .usage),
            primaryAction: UIAction { [weak self] _ in self?.showUsage() }
        )
        usage.accessibilityLabel = "Usage"
        // Laid out right to left: Settings, then Usage, then New Session.
        navigationItem.rightBarButtonItems = [settings, usage, newSession]
        let findHistory = UIBarButtonItem(
            image: UIImage(systemName: "doc.text.magnifyingglass"),
            primaryAction: UIAction { [weak self] _ in self?.showFindInHistory() }
        )
        findHistory.accessibilityLabel = "Find in History"
        navigationItem.leftBarButtonItem = findHistory
        let search = UISearchController()
        search.searchResultsUpdater = self
        search.obscuresBackgroundDuringPresentation = false
        navigationItem.searchController = search

        view.backgroundColor = UIColor(resource: .canvas)
        // Behind the clear list rather than over it, so the offline screen can be pulled to reconnect.
        emptyState.frame = view.bounds
        emptyState.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        view.addSubview(emptyState)
        collectionView.frame = view.bounds
        collectionView.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        collectionView.backgroundColor = .clear
        collectionView.delegate = self
        // Bounces when the rail is short or empty, so the offline screen can be pulled too.
        collectionView.alwaysBounceVertical = true
        collectionView.refreshControl = UIRefreshControl(frame: .zero, primaryAction: UIAction { [weak self] _ in
            self?.subscription.refresh()
        })
        view.addSubview(collectionView)
        updateEmptyState()

        subscription.onEvent = { [weak self] event in
            if case .sessions(let list) = event { self?.apply(list) }
        }
        subscription.onState = { [weak self] state in
            self?.connection = state
            if case .offline = state { self?.collectionView.refreshControl?.endRefreshing() }
            self?.updateEmptyState()
        }
    }

    override func viewWillAppear(_ animated: Bool) {
        super.viewWillAppear(animated)
        subscription.start()
    }

    override func viewDidDisappear(_ animated: Bool) {
        super.viewDidDisappear(animated)
        subscription.stop()
    }

    private func showNewSession() {
        let recent = (list?.unpinned ?? []) + (list?.pinned ?? [])
        let form = NewSessionViewController(client: client, recent: recent) { [weak self] session in
            self?.openSession(session)
        }
        present(UINavigationController(rootViewController: form), animated: true)
    }

    private func showUsage() {
        present(UINavigationController(rootViewController: UsageViewController(client: client)), animated: true)
    }

    private func showFindInHistory() {
        let modal = FindInHistoryViewController(client: client, initialQuery: filter) { [weak self] hit in
            self?.openHistoryHit(hit)
        }
        present(UINavigationController(rootViewController: modal), animated: true)
    }

    private func openHistoryHit(_ hit: FindInSessionsHit) {
        dismiss(animated: true)
        if let session = sessionsById[hit.sessionId] {
            present(session, targetHit: hit)
            return
        }
        Task { [weak self] in
            guard let self else { return }
            do {
                let session = try await client.reopenSession(hit.sessionId)
                sessionsById[session.id] = session
                present(session, targetHit: hit)
            } catch {
                showAlert(title: "Couldn't open session", message: error.localizedDescription)
            }
        }
    }

    private func showSchedules(_ kind: SchedulesViewController.Kind) {
        present(UINavigationController(rootViewController: SchedulesViewController(client: client, kind: kind)), animated: true)
    }

    /// Opens the session a push named, once the rail knows it.
    func reveal(sessionId: String) {
        guard let session = sessionsById[sessionId] else {
            pendingSessionId = sessionId
            return
        }
        pendingSessionId = nil
        present(session)
    }

    private func present(_ session: Session, targetHit: FindInSessionsHit? = nil) {
        guard let navigationController else { return }
        if targetHit == nil,
           let transcript = navigationController.topViewController as? TranscriptViewController,
           transcript.sessionId == session.id {
            return
        }
        if navigationController.viewControllers.count > 1 {
            navigationController.popToRootViewController(animated: false)
        }
        openSession(session, targetHit: targetHit)
    }

    /// Opens a session started from the rail, unless the user has since moved on.
    private func openIfOnRail(_ session: Session) {
        guard navigationController?.topViewController === self else { return }
        openSession(session)
    }

    private func openSession(_ session: Session, targetHit: FindInSessionsHit? = nil) {
        clearUnread(session.id)
        let transcript = TranscriptViewController(
            client: client, voice: voice, session: session, scrollAnchor: transcriptAnchors[session.id],
            targetHit: targetHit
        ) { [weak self] anchor in
            self?.transcriptAnchors[session.id] = anchor
        }
        navigationController?.pushViewController(transcript, animated: true)
    }

    /// The transcript tells the Mac; this keeps the dot from showing until the rail reconnects on the way back.
    private func clearUnread(_ id: String) {
        guard sessionsById[id]?.unread == true else { return }
        sessionsById[id]?.unread = false
        applySnapshot(changed: [id])
    }

    private func updateEmptyState() {
        emptyState.isHidden = !sessionsById.isEmpty
        guard sessionsById.isEmpty else { return }
        if case .offline(let message) = connection {
            var config = UIContentUnavailableConfiguration.empty()
            config.image = UIImage(systemName: "wifi.exclamationmark")
            config.text = "Can't reach Birdsong"
            config.secondaryText = "\(message)\nCheck Tailscale is on and Birdsong is open."
            emptyState.configuration = config
        } else if list == nil {
            emptyState.configuration = UIContentUnavailableConfiguration.loading()
        } else {
            var config = UIContentUnavailableConfiguration.empty()
            config.text = "No sessions"
            emptyState.configuration = config
        }
    }

    private func apply(_ next: SessionList) {
        let previous = sessionsById
        list = next
        collectionView.refreshControl?.endRefreshing()
        sessionsById = Dictionary((next.pinned + next.unpinned).map { ($0.id, $0) }, uniquingKeysWith: { a, _ in a })
        // Fields the row doesn't show (model, folders, suggestions) change often while agents work.
        applySnapshot(changed: sessionsById.compactMap { id, session in
            guard let old = previous[id], SessionRow(old) != SessionRow(session) else { return nil }
            return id
        })
        updateEmptyState()
        if let id = pendingSessionId {
            pendingSessionId = nil
            if let session = sessionsById[id] { present(session) }
        }
    }

    private func applySnapshot(changed: [String] = []) {
        let visible = { (sessions: [Session]) in
            sessions.filter { $0.home == true || self.filter.isEmpty || $0.title.localizedCaseInsensitiveContains(self.filter) }.map(\.id)
        }
        var snapshot = NSDiffableDataSourceSnapshot<Section, String>()
        let pinned = visible(list?.pinned ?? [])
        let recent = visible(list?.unpinned ?? [])
        if !pinned.isEmpty {
            snapshot.appendSections([.pinned])
            snapshot.appendItems(pinned, toSection: .pinned)
        }
        snapshot.appendSections([.recent])
        snapshot.appendItems(recent, toSection: .recent)
        let reconfigured = changed.filter { snapshot.indexOfItem($0) != nil }
        snapshot.reconfigureItems(reconfigured)

        let previous = dataSource.snapshot()
        if reconfigured.isEmpty, Self.sameRows(previous, snapshot) { return }
        // UIKit can draw the moving row over the section header during an animated unpin.
        let previouslyPinned = previous.sectionIdentifiers.contains(.pinned) ? previous.itemIdentifiers(inSection: .pinned) : []
        let movedToRecent = !Set(previouslyPinned).isDisjoint(with: recent)
        dataSource.apply(snapshot, animatingDifferences: view.window != nil && !movedToRecent)
    }

    private static func sameRows(
        _ a: NSDiffableDataSourceSnapshot<Section, String>, _ b: NSDiffableDataSourceSnapshot<Section, String>
    ) -> Bool {
        a.sectionIdentifiers == b.sectionIdentifiers
            && a.sectionIdentifiers.allSatisfy { a.itemIdentifiers(inSection: $0) == b.itemIdentifiers(inSection: $0) }
    }

    private func makeLayout() -> UICollectionViewLayout {
        var config = UICollectionLayoutListConfiguration(appearance: .insetGrouped)
        config.headerMode = .supplementary
        config.backgroundColor = .clear
        return UICollectionViewCompositionalLayout.list(using: config)
    }

    private func makeDataSource() -> UICollectionViewDiffableDataSource<Section, String> {
        let cell = UICollectionView.CellRegistration<SessionCell, String> { [weak self] cell, _, id in
            guard let session = self?.sessionsById[id] else { return }
            cell.configure(with: SessionRow(session))
        }
        let header = UICollectionView.SupplementaryRegistration<UICollectionViewListCell>(
            elementKind: UICollectionView.elementKindSectionHeader
        ) { [weak self] view, _, indexPath in
            let section = self?.dataSource.sectionIdentifier(for: indexPath.section)
            var content = UIListContentConfiguration.header()
            content.text = section == .pinned ? "Pinned" : "Recent"
            view.contentConfiguration = content
        }
        let dataSource = UICollectionViewDiffableDataSource<Section, String>(collectionView: collectionView) {
            collectionView, indexPath, id in
            collectionView.dequeueConfiguredReusableCell(using: cell, for: indexPath, item: id)
        }
        dataSource.supplementaryViewProvider = { collectionView, _, indexPath in
            collectionView.dequeueConfiguredReusableSupplementary(using: header, for: indexPath)
        }
        return dataSource
    }
}

extension SessionListViewController: UICollectionViewDelegate {
    func collectionView(_ collectionView: UICollectionView, didSelectItemAt indexPath: IndexPath) {
        collectionView.deselectItem(at: indexPath, animated: true)
        guard let id = dataSource.itemIdentifier(for: indexPath), let session = sessionsById[id] else { return }
        openSession(session)
    }

    func collectionView(
        _ collectionView: UICollectionView,
        contextMenuConfigurationForItemsAt indexPaths: [IndexPath],
        point: CGPoint
    ) -> UIContextMenuConfiguration? {
        guard let indexPath = indexPaths.first,
              let id = dataSource.itemIdentifier(for: indexPath),
              let session = sessionsById[id],
              let section = dataSource.sectionIdentifier(for: indexPath.section) else { return nil }
        return contextMenu.configuration(for: session, pinned: section == .pinned)
    }
}

extension SessionListViewController: UISearchResultsUpdating {
    func updateSearchResults(for searchController: UISearchController) {
        filter = searchController.searchBar.text?.trimmingCharacters(in: .whitespaces) ?? ""
        applySnapshot()
    }
}
