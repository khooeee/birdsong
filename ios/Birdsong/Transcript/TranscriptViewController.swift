import UIKit

/// One session's prompts, steering messages and replies, streaming, with a composer to send, steer or stop.
final class TranscriptViewController: UIViewController {
    private typealias Row = TranscriptScrollAnchor.Row

    private let client: BirdsongClient
    private let voice: VoiceController
    private var session: Session
    var sessionId: String { session.id }
    private let subscription: EventSubscription
    private let sessionSubscription: EventSubscription
    private var turns: [RemoteTurn] = []
    private var loaded = false
    /// Follow new output until the user scrolls up; scrolling back to the end resumes it.
    private var followsEnd: Bool
    private var scrollAnchor: TranscriptScrollAnchor?
    private var pendingTargetHit: FindInSessionsHit?
    private let saveScrollAnchor: (TranscriptScrollAnchor?) -> Void
    private var isVisible = false
    private let composer = ComposerView()
    private let draft: ComposerDraftSync
    private let modelConfigBar: ModelConfigBar
    private let planning: TranscriptPlanning
    private var displayedBuildableTurnId: String?
    private lazy var collectionView = TranscriptCollectionView(frame: .zero, collectionViewLayout: UICollectionView.plainFeedLayout())
    private lazy var dataSource = makeDataSource()

    init(
        client: BirdsongClient,
        voice: VoiceController,
        session: Session,
        scrollAnchor: TranscriptScrollAnchor?,
        targetHit: FindInSessionsHit? = nil,
        saveScrollAnchor: @escaping (TranscriptScrollAnchor?) -> Void
    ) {
        self.client = client
        self.voice = voice
        self.session = session
        self.scrollAnchor = targetHit == nil ? scrollAnchor : nil
        self.pendingTargetHit = targetHit
        self.saveScrollAnchor = saveScrollAnchor
        followsEnd = scrollAnchor == nil && targetHit == nil
        let query = targetHit.map { [URLQueryItem(name: "aroundTurnId", value: $0.turnId)] } ?? []
        subscription = EventSubscription(client: client, path: ["sessions", session.id, "events"], query: query)
        sessionSubscription = EventSubscription(client: client, path: ["events"])
        modelConfigBar = ModelConfigBar(client: client, sessionId: session.id)
        planning = TranscriptPlanning(client: client, sessionId: session.id)
        draft = client.composerDraft(sessionId: session.id)
        super.init(nibName: nil, bundle: nil)
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    override func viewDidLoad() {
        super.viewDidLoad()
        title = session.title.components(separatedBy: "\n").first
        navigationItem.largeTitleDisplayMode = .never
        navigationItem.subtitle = Self.subtitle(agent: session.agent, folder: session.cwd)
        let files = UIBarButtonItem(image: UIImage(systemName: "folder"), primaryAction: UIAction { [weak self] _ in self?.showFiles() })
        files.accessibilityLabel = "Files"
        let diff = UIBarButtonItem(image: UIImage(systemName: "plus.forwardslash.minus"), primaryAction: UIAction { [weak self] _ in self?.showDiff() })
        diff.accessibilityLabel = "Diff"
        // UIKit lays these out from the right edge inward.
        navigationItem.rightBarButtonItems = [diff, files, VoiceBarButtonItem(voice: voice, sessionId: session.id, presenter: self)]
        view.backgroundColor = UIColor(resource: .canvas)

        collectionView.delegate = self
        collectionView.allowsSelection = false
        collectionView.keyboardDismissMode = .interactive
        composer.onSend = { [weak self] text in self?.send(text) }
        composer.onEdit = { [weak self] text in self?.draft.edit(text) }
        draft.onChange = { [weak self] text in self?.composer.setDraft(text) }
        composer.setDraft(draft.text)
        composer.onStop = { [weak self] in self?.stop() }
        composer.resumeNotice = session.continuationNotice
        composer.suggest(session.promptSuggestion)
        modelConfigBar.modelConfig = session.modelConfig
        modelConfigBar.usage = session.usage
        modelConfigBar.onError = { [weak self] message in self?.showError(message, title: "Couldn't change the setting") }
        modelConfigBar.onChangePlan = { [weak self] active in self?.planning.setMode(active) }
        planning.onUpdate = { [weak self] in self?.updatePlanning() }
        planning.onError = { [weak self] error in self?.showError(error) }
        updatePlanning()
        composer.addAccessory(modelConfigBar)
        PromptImagePicker.install(client: client, sessionId: session.id, composer: composer, presenter: self)
        for subview in [collectionView, composer] {
            subview.translatesAutoresizingMaskIntoConstraints = false
            view.addSubview(subview)
        }
        NSLayoutConstraint.activate([
            collectionView.topAnchor.constraint(equalTo: view.topAnchor),
            collectionView.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            collectionView.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            collectionView.bottomAnchor.constraint(equalTo: composer.topAnchor),
            composer.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            composer.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            composer.bottomAnchor.constraint(equalTo: view.bottomAnchor),
        ])

        subscription.onEvent = { [weak self] event in self?.handle(event) }
        sessionSubscription.onEvent = { [weak self] event in self?.handle(event) }
        subscription.onState = { [weak self] state in
            guard let self else { return }
            navigationItem.subtitle = state.notice ?? Self.subtitle(agent: session.agent, folder: session.cwd)
        }
    }

    override func viewWillAppear(_ animated: Bool) {
        super.viewWillAppear(animated)
        subscription.start()
        sessionSubscription.start()
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        isVisible = true
        updateScrollPosition()
    }

    override func viewWillDisappear(_ animated: Bool) {
        super.viewWillDisappear(animated)
        isVisible = false
        guard loaded, scrollAnchor == nil else { return }
        if followsEnd {
            saveScrollAnchor(nil)
        } else if let anchor = TranscriptScrollAnchor.capture(in: collectionView, rowAt: dataSource.itemIdentifier(for:)) {
            saveScrollAnchor(anchor)
        }
    }

    override func viewDidDisappear(_ animated: Bool) {
        super.viewDidDisappear(animated)
        draft.flushSoon()
        subscription.stop()
        sessionSubscription.stop()
    }

    override func viewDidLayoutSubviews() {
        super.viewDidLayoutSubviews()
        // The keyboard or a growing composer shrinks the list; keep the newest reply in view.
        if followsEnd { collectionView.scrollToFeedEnd() }
    }

    override func updateContentUnavailableConfiguration(using state: UIContentUnavailableConfigurationState) {
        if !loaded {
            contentUnavailableConfiguration = UIContentUnavailableConfiguration.loading()
        } else if turns.isEmpty {
            var config = UIContentUnavailableConfiguration.empty()
            config.text = "No messages yet"
            contentUnavailableConfiguration = config
        } else {
            contentUnavailableConfiguration = nil
        }
    }

    private func handle(_ event: RemoteEvent) {
        switch event {
        case .reset(let next):
            let previous = Dictionary(turns.map { ($0.id, $0) }, uniquingKeysWith: { a, _ in a })
            turns = next
            loaded = true
            apply(changed: next.filter { previous[$0.id] != nil && previous[$0.id] != $0 }.map(\.id))
        case .draft(let snapshot):
            draft.receive(snapshot)
        case .turn(let turn):
            if let index = turns.firstIndex(where: { $0.id == turn.id }) {
                guard turns[index] != turn else { return }
                turns[index] = turn
            } else {
                turns.append(turn)
            }
            apply(changed: [turn.id])
        case .sessions(let list):
            AppBadge.show(list.pinned + list.unpinned)
            let current = (list.pinned + list.unpinned).first { $0.id == session.id }
            composer.resumeNotice = current?.continuationNotice
            composer.suggest(current?.promptSuggestion)
            if let current {
                session = current
                modelConfigBar.modelConfig = current.modelConfig
                modelConfigBar.usage = current.usage
                updatePlanning()
            }
            if current?.unread == true { markRead() }
        case .iosKeybindings:
            (navigationController as? SessionNavigationController)?.refreshKeybindings()
        case .turnDetail, .turnGone, .findProgress, .findChunk, .findDone, .agentUpdates:
            break
        }
    }

    /// Voice keeps the app running with the screen locked, where nobody is reading. A failed call is retried
    /// by the next rail update.
    private func markRead() {
        guard UIApplication.shared.applicationState != .background else { return }
        Task { try? await client.setUnread(false, sessionId: session.id) }
    }

    private func updatePlanning() {
        composer.isPlanning = session.planActive == true
        modelConfigBar.showPlan(
            active: session.planActive,
            enabled: !planning.busy && session.status != .running && session.status != .connecting
        )
        if planning.buildableTurnId(session: session, turns: turns) != displayedBuildableTurnId {
            apply(changed: [])
        }
    }

    private func apply(changed: [String]) {
        var snapshot = NSDiffableDataSourceSnapshot<Int, Row>()
        snapshot.appendSections([0])
        let rows = Row.rows(for: turns)
        snapshot.appendItems(rows)
        let previous = dataSource.snapshot()
        var changedIds = Set(changed)
        let buildableTurnId = planning.buildableTurnId(session: session, turns: turns)
        if buildableTurnId != displayedBuildableTurnId {
            changedIds.formUnion([buildableTurnId, displayedBuildableTurnId].compactMap { $0 })
            displayedBuildableTurnId = buildableTurnId
        }
        let stale = rows.filter { changedIds.contains($0.turnId) && previous.indexOfItem($0) != nil }
        if !stale.isEmpty { snapshot.reconfigureItems(stale) }
        dataSource.apply(snapshot, animatingDifferences: false) { [weak self] in
            self?.updateScrollPosition()
        }
        composer.isRunning = turns.contains { $0.status == .running && $0.queued != true }
        setNeedsUpdateContentUnavailableConfiguration()
    }

    private func send(_ text: String) {
        scrollAnchor = nil
        followsEnd = true
        composer.isSending = true
        Task {
            defer { composer.isSending = false }
            do {
                try await draft.submit(text) { revision in
                    if let command = ShellCommand.from(text) {
                        try await client.runShell(command, sessionId: session.id, draftRevision: revision)
                    } else {
                        let prompt = text.trimmingCharacters(in: .whitespacesAndNewlines)
                        try await client.sendPrompt(prompt, sessionId: session.id, draftRevision: revision)
                    }
                }
            } catch {
                showError(error)
            }
        }
    }

    private func stop() {
        Task {
            do { try await client.cancel(sessionId: session.id) } catch { showError(error) }
        }
    }

    private func buildPlan(_ turn: RemoteTurn) {
        guard turn.id == planning.buildableTurnId(session: session, turns: turns), let plan = turn.plan else { return }
        scrollAnchor = nil
        followsEnd = true
        planning.build(plan)
    }

    private func showFiles() {
        let files = FolderViewController(client: client, sessionId: session.id, location: .workingFolders, title: "Files")
        navigationController?.pushViewController(files, animated: true)
    }

    /// "folder · agent" so sessions with similar titles are tellable apart; the agent alone when `folder` has no name.
    private static func subtitle(agent: String, folder: String) -> String {
        let name = folder.split(separator: "/").last.map(String.init) ?? ""
        return name.isEmpty ? agent : "\(name) · \(agent)"
    }

    private func showDiff() {
        (navigationController as? SessionNavigationController)?.showDiff()
    }

    /// A sheet, so this screen's streams stay open underneath and keep the session read.
    private func showDetails(_ turnId: String, openAtEnd: Bool) {
        let details = TurnDetailsViewController(client: client, sessionId: session.id, turnId: turnId, openAtEnd: openAtEnd)
        present(UINavigationController(rootViewController: details), animated: true)
    }

    private func showError(_ error: any Error) {
        showError(error.localizedDescription)
    }

    private func showError(_ message: String, title: String = "Couldn't reach Birdsong") {
        let alert = UIAlertController(title: title, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "OK", style: .default))
        present(alert, animated: true)
    }

    private func updateScrollPosition() {
        if isVisible, loaded, let hit = pendingTargetHit {
            pendingTargetHit = nil
            let items = dataSource.snapshot().itemIdentifiers
            let preferredKind: Row.Kind = hit.role == "user" ? .prompt : .reply
            let target = items.first { $0.turnId == hit.turnId && $0.kind == preferredKind }
                ?? items.first { $0.turnId == hit.turnId }
            if let target, let indexPath = dataSource.indexPath(for: target) {
                collectionView.scrollToItem(at: indexPath, at: .centeredVertically, animated: false)
                if hit.role != "user", hit.role != "assistant" {
                    showDetails(hit.turnId, openAtEnd: false)
                }
            } else {
                followsEnd = true
            }
        }
        if isVisible, loaded, let anchor = scrollAnchor {
            scrollAnchor = nil
            if let indexPath = dataSource.indexPath(for: anchor.row) {
                anchor.restore(in: collectionView, at: indexPath)
            } else {
                followsEnd = true
            }
        }
        if followsEnd { collectionView.scrollToFeedEnd() }
    }

    private func makeDataSource() -> UICollectionViewDiffableDataSource<Int, Row> {
        let prompt = UICollectionView.CellRegistration<TranscriptPromptCell, Row> { [weak self] cell, _, row in
            guard let turn = self?.turn(row.turnId) else { return }
            TurnCellConfigurator.configure(cell, turn: turn, kind: row.kind)
            cell.onDetails = { [weak self] in self?.showDetails(row.turnId, openAtEnd: false) }
        }
        let reply = UICollectionView.CellRegistration<TranscriptReplyCell, Row> { [weak self] cell, _, row in
            guard let turn = self?.turn(row.turnId), let self else { return }
            cell.configure(with: turn, client: self.client, canBuild: row.turnId == self.displayedBuildableTurnId)
            cell.onBuild = { [weak self] in self?.buildPlan(turn) }
            cell.onDetails = { [weak self] in self?.showDetails(row.turnId, openAtEnd: true) }
            cell.onOpenImage = { [weak self] name, siblings in self?.presentImage(name, siblings: siblings) }
        }
        return UICollectionViewDiffableDataSource(collectionView: collectionView) { collectionView, indexPath, row in
            if case .reply = row.kind {
                return collectionView.dequeueConfiguredReusableCell(using: reply, for: indexPath, item: row)
            }
            return collectionView.dequeueConfiguredReusableCell(using: prompt, for: indexPath, item: row)
        }
    }

    private func turn(_ id: String) -> RemoteTurn? {
        turns.last { $0.id == id }
    }

    private func presentImage(_ name: String, siblings: [String]) {
        ImageViewerPresenter.present(names: siblings, startIndex: siblings.firstIndex(of: name) ?? 0, client: client, from: self)
    }
}

extension TranscriptViewController: UICollectionViewDelegate {
    func scrollViewDidScroll(_ scrollView: UIScrollView) {
        guard scrollView.isTracking || scrollView.isDecelerating else { return }
        scrollAnchor = nil
        followsEnd = collectionView.isNearEnd
    }

    func collectionView(
        _ collectionView: UICollectionView,
        contextMenuConfigurationForItemsAt indexPaths: [IndexPath],
        point: CGPoint
    ) -> UIContextMenuConfiguration? {
        guard let row = indexPaths.first.flatMap(dataSource.itemIdentifier(for:)),
              let turn = turn(row.turnId)
        else { return nil }
        let details = UIAction(title: "Turn Details", image: UIImage(systemName: "info.circle")) { [weak self] _ in
            self?.showDetails(row.turnId, openAtEnd: row.opensDetailsAtEnd)
        }
        let copy = TurnCellConfigurator.copyText(turn, kind: row.kind).map { text in
            UIAction(title: "Copy", image: UIImage(systemName: "doc.on.doc")) { _ in UIPasteboard.general.string = text }
        }
        return UIContextMenuConfiguration(actionProvider: { _ in
            UIMenu(children: [copy, details].compactMap { $0 })
        })
    }
}
