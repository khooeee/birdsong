import UIKit

/// One session's prompts, steering messages and replies, streaming, with a composer to send, steer or stop.
final class TranscriptViewController: UIViewController, LinkSnoozing {
    typealias Row = TranscriptScrollAnchor.Row

    let client: BirdsongClient
    private let voice: VoiceController
    private(set) var session: Session
    var sessionId: String { session.id }
    var onOpenSession: ((Session) -> Void)?
    private let subscription: EventSubscription
    private let sessionSubscription: EventSubscription
    private(set) var turns: [RemoteTurn] = []
    private var loaded = false
    /// Shown in place of the subtitle while the transcript isn't live.
    private var connectionNotice: String?
    let scrollPosition: TranscriptScrollPosition
    private var isVisible = false
    let composer = ComposerView()
    private let draft: ComposerDraftSync
    let bookmarks: TranscriptBookmarks
    private var pendingBookmark: MessageBookmark?
    private let pullRequests = SessionPullRequestLinks()
    private lazy var jumpToBottom = JumpToBottomButton { [weak self] in
        guard let self else { return }
        scrollPosition.jumpToEnd(of: collectionView)
        updateJumpToBottom()
    }
    private(set) lazy var snoozeMenu = LinkSnoozeMenu(client: client, session: session)
    private lazy var continueWith = ContinueWithMenu(
        client: client,
        // The "Continued with …" line arrives while the new agent is still starting.
        onPicked: { [weak self] in self?.scrollPosition.followEnd() },
        onFailed: { [weak self] title, message in self?.showError(message, title: title) }
    )
    private let modelConfigBar: ModelConfigBar
    private lazy var waveform = VoiceBarButtonItem(voice: voice, sessionId: session.id, presenter: self)
    private(set) lazy var collectionView = TranscriptCollectionView(frame: .zero, collectionViewLayout: UICollectionView.plainFeedLayout())
    private(set) lazy var dataSource = makeDataSource()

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
        scrollPosition = TranscriptScrollPosition(anchor: scrollAnchor, targetHit: targetHit, saveAnchor: saveScrollAnchor)
        let query = targetHit.map { [URLQueryItem(name: "aroundTurnId", value: $0.turnId)] } ?? []
        subscription = EventSubscription(client: client, path: ["sessions", session.id, "events"], query: query)
        sessionSubscription = EventSubscription(client: client, path: ["events"])
        modelConfigBar = ModelConfigBar(client: client, sessionId: session.id)
        draft = client.composerDraft(sessionId: session.id)
        bookmarks = TranscriptBookmarks(client: client, sessionId: session.id)
        super.init(nibName: nil, bundle: nil)
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    override func viewDidLoad() {
        super.viewDidLoad()
        title = session.title.components(separatedBy: "\n").first
        navigationItem.largeTitleDisplayMode = .never
        updateSubtitle()
        let more = TranscriptMoreMenu.barButtonItem(
            files: { [weak self] in self?.showFiles() },
            diff: { [weak self] in (self?.navigationController as? SessionNavigationController)?.showDiff() },
            continueWith: continueWith.section { [weak self] in self?.session }
        )
        // UIKit lays these out from the right edge inward.
        bookmarks.presenter = self
        bookmarks.onJump = { [weak self] bookmark in self?.jump(to: bookmark) }
        navigationItem.rightBarButtonItems = client.demo == nil
            ? [more, waveform, waveform.listening, bookmarks.header] : [more, bookmarks.header]
        view.backgroundColor = UIColor(resource: .canvas)

        collectionView.delegate = self
        collectionView.allowsSelection = false
        collectionView.keyboardDismissMode = .interactive
        composer.onSend = { [weak self] text in self?.send(text) }
        composer.onEdit = { [weak self] text in self?.draft.edit(text) }
        draft.onChange = { [weak self] text in self?.composer.setDraft(text) }
        composer.setDraft(draft.text)
        composer.onStop = { [weak self] in self?.stop() }
        composer.workflowBar.presenter = self
        composer.backgroundTaskBar.presenter = self
        composer.show(session)
        for card in [composer.permissionBar, composer.questionCard] {
            card.connect(client: client, sessionId: session.id)
            card.onError = { [weak self] error in self?.showError(error) }
        }
        modelConfigBar.modelConfig = session.modelConfig
        modelConfigBar.usage = session.usage
        modelConfigBar.onError = { [weak self] message in self?.showError(message, title: "Couldn't change the setting") }
        composer.addAccessory(modelConfigBar)
        if client.demo == nil {
            PromptImagePicker.install(client: client, sessionId: session.id, composer: composer, presenter: self)
        }
        pullRequests.presenter = self
        pullRequests.update(session.pullRequestUrls)
        for subview in [collectionView, composer] {
            subview.translatesAutoresizingMaskIntoConstraints = false
            view.addSubview(subview)
        }
        pullRequests.install(in: view, above: collectionView)
        jumpToBottom.install(in: view, above: composer)
        NSLayoutConstraint.activate([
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
            self?.connectionNotice = state.notice
            self?.updateSubtitle()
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
        if client.demo == nil { waveform.follow() }
        updateScrollPosition()
    }

    override func viewWillDisappear(_ animated: Bool) {
        super.viewWillDisappear(animated)
        isVisible = false
        if loaded { scrollPosition.save(in: collectionView, dataSource: dataSource) }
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
        scrollPosition.layout(collectionView)
        updateJumpToBottom()
    }

    override func updateContentUnavailableConfiguration(using state: UIContentUnavailableConfigurationState) {
        if !loaded {
            contentUnavailableConfiguration = UIContentUnavailableConfiguration.loading()
        } else if turns.isEmpty {
            contentUnavailableConfiguration = UIContentUnavailableConfiguration.message("No messages yet")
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
        case .bookmarks(let snapshot):
            bookmarks.receive(snapshot)
        case .turn(let turn):
            if let index = turns.firstIndex(where: { $0.id == turn.id }) {
                guard turns[index] != turn else { return }
                turns[index] = turn
            } else {
                turns.append(turn)
            }
            apply(changed: [turn.id])
        case .sessions(let list):
            let sessions = list.pinned + list.unpinned
            if client.demo == nil { AppBadge.show(sessions) }
            let current = sessions.first { $0.id == session.id }
            composer.show(current, sessions: sessions)
            if let current {
                session = current
                snoozeMenu.update(current)
                updateSubtitle()
                pullRequests.update(current.pullRequestUrls)
                modelConfigBar.modelConfig = current.modelConfig
                modelConfigBar.usage = current.usage
                updateComposer()
            }
            if current?.unread == true { markRead() }
        case .snoozeTypes, .githubHosts:
            pullRequests.update(session.pullRequestUrls, refreshMenu: true)
        case .iosKeybindings:
            (navigationController as? SessionNavigationController)?.refreshKeybindings()
        case .turnDetail, .turnGone, .findProgress, .findChunk, .findDone, .agentUpdates, .systemLoad:
            break
        }
    }

    /// Voice keeps the app running with the screen locked, where nobody is reading. A failed call is retried
    /// by the next rail update.
    private func markRead() {
        guard UIApplication.shared.applicationState != .background else { return }
        Task { try? await client.setUnread(false, sessionId: session.id) }
    }

    private func send(_ text: String) {
        scrollPosition.followEnd()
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

    private func showFiles() {
        let files = FolderViewController(client: client, sessionId: session.id, location: .workingFolders, title: "Files")
        navigationController?.pushViewController(files, animated: true)
    }

    /// "folder · agent" so sessions with similar titles are tellable apart; the agent alone when `folder` has no name.
    private func updateSubtitle() {
        let folder = session.cwd.split(separator: "/").last.map { "\($0) · " } ?? ""
        navigationItem.subtitle = connectionNotice ?? (client.demo == nil ? folder : "Offline demo · ") + session.agent
    }

    private func showError(_ error: any Error) {
        showError(error.localizedDescription)
    }

    private func showError(_ message: String, title: String = "Couldn't reach Birdsong") {
        showAlert(title: title, message: message)
    }

    func updateJumpToBottom() {
        let hasNew = scrollPosition.hasNewMessage(newest: turns.newestMessageKey)
        // Before the first appearance the list hasn't returned to its saved place yet.
        jumpToBottom.show(isVisible && loaded && !scrollPosition.followsEnd && collectionView.isFarFromEnd, hasNew: hasNew)
    }

    func updateScrollPosition() {
        defer { updateJumpToBottom() }
        if isVisible, loaded, let bookmark = pendingBookmark {
            pendingBookmark = nil
            let row = turn(bookmark.turnId).flatMap { Row.bookmark(bookmark, in: $0) }
            if let row, scrollPosition.showBookmark(row, in: collectionView, dataSource: dataSource) { return }
            bookmarks.showList(unavailable: bookmark)
            return
        }
        scrollPosition.update(in: collectionView, dataSource: dataSource, canRestore: isVisible && loaded) { turnId in
            showDetails(turnId, openAtEnd: false)
        }
    }

    private func jump(to bookmark: MessageBookmark) {
        pendingBookmark = bookmark
        scrollPosition.prepareBookmarkJump()
        if !loaded || turn(bookmark.turnId) == nil {
            loaded = false
            subscription.updateQuery([URLQueryItem(name: "aroundTurnId", value: bookmark.turnId)])
        } else {
            updateScrollPosition()
        }
    }

    func turn(_ id: String) -> RemoteTurn? {
        turns.last { $0.id == id }
    }
}
