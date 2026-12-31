import UIKit

/// The desktop session rail, with a spinner on running sessions and a dot on unread ones.
/// Pull to reconnect, which brings the rail fresh.
final class SessionListViewController: UIViewController {
    private typealias Section = SessionListSnapshot.Section

    private let client: BirdsongClient
    private let voice: VoiceController
    private let onPairTapped: () -> Void
    private let subscription: EventSubscription
    private var list: SessionList?
    private var sessionsById: [String: Session] = [:] {
        didSet {
            if client.demo == nil { AppBadge.show(sessionsById.values) }
        }
    }
    private lazy var contextMenu = SessionContextMenu(
        client: client,
        presenter: self,
        sessions: { [weak self] in self?.railSessions ?? [] },
        onMoved: { [weak self] move in self?.revealMovedRow(move) },
        onStarted: { [weak self] session in self?.openIfOnRail(session) }
    )
    private var railSessions: [Session] { (list?.pinned ?? []) + (list?.unpinned ?? []) }
    private var rowReveal: SessionRowReveal?
    private var historyRevealId: String?
    private var filter = SessionListFilter()
    private var transcriptAnchors: [String: TranscriptScrollAnchor] = [:]
    /// A notification tap that arrived before the rail did.
    private var pendingSessionId: String?
    private var connection: EventSubscription.State = .connecting(again: false)
    private var newSessionItem: UIBarButtonItem?
    private var voiced: VoicedSessionTracker?
    private let contentView = SessionListContentView()
    private var collectionView: UICollectionView { contentView.collectionView }
    private lazy var dataSource = SessionListDataSource.make(collectionView: collectionView) { [weak self] id in
        guard let self, let session = sessionsById[id] else { return nil }
        return SessionRow(session, voice: id == voiced?.sessionId)
    }

    init(client: BirdsongClient, voice: VoiceController, onPairTapped: @escaping () -> Void) {
        self.client = client
        self.voice = voice
        self.onPairTapped = onPairTapped
        subscription = EventSubscription(client: client, path: ["events"])
        super.init(nibName: nil, bundle: nil)
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    override func loadView() { view = contentView }

    override func viewDidLoad() {
        super.viewDidLoad()
        navigationItem.backButtonTitle = "Sessions"
        navigationItem.title = client.config.displayName
        // Leading-aligned title: the connection name sits on the left, the actions on the right.
        navigationItem.style = .editor
        let barItems = SessionListBarItems.rightItems(
            demo: client.demo != nil,
            newSession: { [weak self] in self?.showNewSession() },
            usage: { [weak self] in self?.showSheet(UsageViewController.init(client:)) },
            findHistory: { [weak self] in self?.showFindInHistory() },
            agentHealth: { [weak self] in self?.showSheet(AgentHealthViewController.init(client:)) },
            connection: { [weak self] in self?.onPairTapped() },
            snoozeGroups: { [weak self] in self?.railSessions.snoozeGroups ?? [] },
            wakeGroup: { [client] group in try await client.wakeSnoozeGroup(group) },
            wakeError: { [weak self] error in self?.showAlert(title: "Couldn't wake group", message: error.localizedDescription) }
        )
        navigationItem.rightBarButtonItems = barItems.items
        newSessionItem = barItems.newSession
        contentView.loadButton.addAction(UIAction { [weak self] _ in self?.showSystemLoad() }, for: .primaryActionTriggered)
        contentView.searchBar.delegate = self
        contentView.unreadOnlyButton.addAction(UIAction { [weak self] action in
            guard let self, let button = action.sender as? UIButton else { return }
            historyRevealId = nil
            filter.unreadOnly = button.isSelected
            applySnapshot()
        }, for: .primaryActionTriggered)
        contentView.tagFilterButton.onChange = { [weak self] tags in
            self?.historyRevealId = nil
            self?.filter.tags = tags
            // No session is open here, so the last one opened need not match.
            self?.filter.openId = nil
            self?.applySnapshot()
        }
        collectionView.delegate = self
        collectionView.refreshControl = UIRefreshControl(frame: .zero, primaryAction: UIAction { [weak self] _ in
            self?.subscription.refresh()
        })
        updateEmptyState()

        voiced = VoicedSessionTracker(voice: voice) { [weak self] rows in self?.applySnapshot(changed: rows) }
        subscription.onEvent = { [weak self] event in
            if case .sessions(let list) = event { self?.apply(list) }
            if case .systemLoad(let load) = event { self?.contentView.loadButton.show(load) }
        }
        subscription.onState = { [weak self] state in
            self?.connection = state
            // Starting a session needs the Mac; keep the button off while it can't be reached.
            self?.newSessionItem?.isEnabled = !state.unreachable
            if case .offline = state {
                self?.collectionView.refreshControl?.endRefreshing()
                self?.contentView.loadButton.show(nil)
            }
            self?.updateEmptyState()
        }
    }

    override func viewWillAppear(_ animated: Bool) {
        super.viewWillAppear(animated)
        subscription.start()
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        revealHistoryRow()
    }

    override func viewWillDisappear(_ animated: Bool) {
        super.viewWillDisappear(animated)
        contentView.searchBar.resignFirstResponder()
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

    private func showSheet(_ makeController: (BirdsongClient) -> UIViewController) {
        present(UINavigationController(rootViewController: makeController(client)), animated: true)
    }

    private func showSystemLoad() {
        showSheet { [weak self] client in
            SystemLoadViewController(client: client, load: self?.contentView.loadButton.load) { id in self?.reveal(sessionId: id) }
        }
    }

    private func showFindInHistory() {
        let modal = FindInHistoryViewController(client: client, initialQuery: filter.text) { [weak self] hit in
            self?.openHistoryHit(hit)
        }
        present(UINavigationController(rootViewController: modal), animated: true)
    }

    private func openHistoryHit(_ hit: FindInSessionsHit) {
        filter.text = ""
        contentView.searchBar.text = ""
        applySnapshot()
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
        filter.openId = session.id
        clearUnread(session.id)
        let transcript = TranscriptViewController(
            client: client, voice: voice, session: session, scrollAnchor: transcriptAnchors[session.id],
            targetHit: targetHit
        ) { [weak self] anchor in
            self?.transcriptAnchors[session.id] = anchor
        }
        transcript.onOpenSession = { [weak self] in self?.openSession($0) }
        navigationController?.pushViewController(transcript, animated: true)
        historyRevealId = targetHit?.sessionId
    }

    /// The transcript tells the Mac; this keeps the dot from showing until the rail reconnects on the way back.
    /// Also hides the session opened before this one, if Unread only or tags kept it.
    private func clearUnread(_ id: String) {
        let unread = sessionsById[id]?.unread == true
        if unread { sessionsById[id]?.unread = false }
        applySnapshot(changed: unread ? [id] : [])
    }

    private func updateEmptyState() {
        let config = RailEmptyState.configuration(
            sessions: sessionsById.values, filter: filter, connection: connection,
            reachHint: client.config.reachHint, loaded: list != nil
        )
        contentView.emptyState.isHidden = config == nil
        if let config { contentView.emptyState.configuration = config }
    }

    /// Scrolls a row the user moved into view once it appears in its destination.
    private func revealMovedRow(_ next: SessionRowReveal? = nil) {
        if let next { rowReveal = next }
        guard let pending = rowReveal, pending.landed(in: dataSource.snapshot()) else { return }
        rowReveal = nil
        collectionView.revealSessionRow(at: dataSource.indexPath(for: pending.sessionId), animated: true)
    }

    /// Reveals the matched row on return, once the live list includes it.
    private func revealHistoryRow() {
        guard let id = historyRevealId, view.window != nil, navigationController?.topViewController === self,
              collectionView.revealSessionRow(at: dataSource.indexPath(for: id), animated: false) else { return }
        historyRevealId = nil
    }

    private func apply(_ next: SessionList) {
        let previous = sessionsById
        list = next
        collectionView.refreshControl?.endRefreshing()
        let tagsInUse = railSessions.tagsInUse
        filter.tags.removeAll { !tagsInUse.containsTag($0) }
        sessionsById = Dictionary((next.pinned + next.unpinned).map { ($0.id, $0) }, uniquingKeysWith: { a, _ in a })
        // Fields the row doesn't show (model, folders, suggestions) change often while agents work.
        applySnapshot(changed: sessionsById.compactMap { id, session in
            let voice = id == voiced?.sessionId
            guard let old = previous[id], SessionRow(old, voice: voice) != SessionRow(session, voice: voice) else { return nil }
            return id
        })
        if let id = pendingSessionId {
            pendingSessionId = nil
            if let session = sessionsById[id] { present(session) }
        }
    }

    private func applySnapshot(changed: [String] = []) {
        updateEmptyState()
        contentView.tagFilterButton.show(tags: railSessions.tagsInUse, checked: filter.tags)
        let snapshot = SessionListSnapshot.make(list: list, filter: filter, changed: changed)
        let previous = dataSource.snapshot()
        if SessionListSnapshot.isUnchanged(snapshot, from: previous) { return }
        // UIKit can draw the moving row over the section header during an animated unpin.
        let previouslyPinned = Set(previous.sectionIdentifiers.contains(.pinned) ? previous.itemIdentifiers(inSection: .pinned) : [])
        let movedFromPinned = snapshot.sectionIdentifiers.contains { section in
            section != .pinned && !previouslyPinned.isDisjoint(with: snapshot.itemIdentifiers(inSection: section))
        }
        dataSource.apply(snapshot, animatingDifferences: view.window != nil && !movedFromPinned) { [weak self] in
            self?.revealMovedRow()
            self?.revealHistoryRow()
        }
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

extension SessionListViewController: UISearchBarDelegate {
    func searchBar(_ searchBar: UISearchBar, textDidChange searchText: String) {
        historyRevealId = nil
        filter.text = searchText.trimmingCharacters(in: .whitespaces)
        applySnapshot()
    }

    func searchBarSearchButtonClicked(_ searchBar: UISearchBar) {
        searchBar.resignFirstResponder()
    }
}
