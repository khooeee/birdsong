import UIKit

/// A rail row's long-press menu.
@MainActor
final class SessionContextMenu {
    private let client: BirdsongClient
    private weak var presenter: UIViewController?
    private var pendingPinUpdates = Set<String>()
    private lazy var continueWith = ContinueWithMenu(
        client: client,
        onStarted: onStarted,
        onFailed: { [weak self] title, message in self?.showError(title: title, message: message) }
    )
    private lazy var startFresh = StartFreshHomeAction(
        client: client,
        onStarted: onStarted,
        onFailed: { [weak self] title, message in self?.showError(title: title, message: message) },
        present: { [weak self] alert in self?.availablePresenter()?.present(alert, animated: true) }
    )
    private let onMoved: (SessionRowReveal) -> Void
    private let onStarted: (Session) -> Void
    /// The rail's sessions, which a snooze can wait for and tags are suggested from.
    private let sessions: () -> [Session]

    init(
        client: BirdsongClient,
        presenter: UIViewController,
        sessions: @escaping () -> [Session],
        onMoved: @escaping (SessionRowReveal) -> Void,
        onStarted: @escaping (Session) -> Void
    ) {
        self.client = client
        self.presenter = presenter
        self.sessions = sessions
        self.onMoved = onMoved
        self.onStarted = onStarted
    }

    func configuration(for session: Session, pinned: Bool) -> UIContextMenuConfiguration {
        var actions: [UIMenuElement] = []
        if !pendingPinUpdates.contains(session.id) {
            if session.home != true { actions.append(pinAction(session.id, pin: !pinned)) }
            if client.demo == nil { actions.append(snoozeAction(session)) }
            if session.home == true, session.isSnoozed { actions.append(cancelHomeSnoozeAction(session)) }
        }
        actions += [
            renameAction(session),
            unreadAction(session),
            forkAction(session),
        ]
        if session.home == true { actions.append(startFresh.menuItem()) }
        actions.append(tagsAction(session))
        if client.demo == nil { actions.append(runWorkflowAction(session)) }
        actions.append(continueWith.submenu(for: session))
        let configuration = UIContextMenuConfiguration(actionProvider: { _ in UIMenu(children: actions) })
        configuration.preferredMenuElementOrder = .fixed
        return configuration
    }

    private func snoozeAction(_ session: Session) -> UIAction {
        let title = session.isSnoozed ? "Edit Snooze…" : "Snooze…"
        return UIAction(title: title, image: UIImage(systemName: "clock")) { [weak self] _ in
            guard let self, let presenter = availablePresenter() else { return }
            let form = SnoozeSessionViewController(client: client, session: session, sessions: sessions()) { [weak self] pinned in
                self?.onMoved(SessionRowReveal(sessionId: session.id, section: pinned ? .pinned : .snoozed))
            }
            presenter.present(UINavigationController(rootViewController: form), animated: true)
        }
    }

    private func pinAction(_ id: String, pin: Bool) -> UIAction {
        UIAction(title: pin ? "Pin" : "Unpin", image: UIImage(systemName: pin ? "pin" : "pin.slash")) { [weak self] _ in
            guard let self, pendingPinUpdates.insert(id).inserted else { return }
            Task {
                defer { self.pendingPinUpdates.remove(id) }
                do {
                    try await self.client.setPinned(pin, sessionId: id)
                    self.onMoved(SessionRowReveal(sessionId: id, section: pin ? .pinned : .recent))
                } catch {
                    self.showError(
                        title: pin ? "Couldn't pin session" : "Couldn't unpin session",
                        message: error.localizedDescription
                    )
                }
            }
        }
    }

    /// Pinning ends the snooze; Home is already pinned, so this only cancels it.
    private func cancelHomeSnoozeAction(_ session: Session) -> UIAction {
        UIAction(title: "Cancel Snooze", image: UIImage(systemName: "clock.badge.xmark")) { [weak self] _ in
            Task {
                do {
                    try await self?.client.setPinned(true, sessionId: session.id)
                } catch {
                    self?.showError(title: "Couldn't cancel snooze", message: error.localizedDescription)
                }
            }
        }
    }

    private func renameAction(_ session: Session) -> UIAction {
        UIAction(title: "Rename…", image: UIImage(systemName: "pencil")) { [weak self] _ in
            guard let self, let presenter = availablePresenter() else { return }
            let form = RenameSessionViewController(client: client, session: session)
            presenter.present(UINavigationController(rootViewController: form), animated: true)
        }
    }

    private func tagsAction(_ session: Session) -> UIAction {
        UIAction(title: "Tag…", image: UIImage(systemName: "tag")) { [weak self] _ in
            guard let self, let presenter = availablePresenter() else { return }
            let form = SessionTagsViewController(client: client, session: session, tagsInUse: sessions().tagsInUse)
            presenter.present(UINavigationController(rootViewController: form), animated: true)
        }
    }

    private func runWorkflowAction(_ session: Session) -> UIAction {
        let running = session.workflow != nil
        return UIAction(
            title: "Run Workflow…",
            subtitle: running ? "Stop the current workflow first" : nil,
            image: UIImage(systemName: "flowchart"),
            attributes: running ? .disabled : []
        ) { [weak self] _ in
            guard let self, let presenter = availablePresenter() else { return }
            let form = RunWorkflowViewController(client: client, session: session)
            presenter.present(UINavigationController(rootViewController: form), animated: true)
        }
    }

    private func unreadAction(_ session: Session) -> UIAction {
        let unread = session.unread != true
        let title = unread ? "Mark as Unread" : "Mark as Read"
        return UIAction(title: title, image: UIImage(systemName: unread ? "envelope.badge" : "envelope.open")) { [weak self] _ in
            Task {
                do {
                    try await self?.client.setUnread(unread, sessionId: session.id)
                } catch {
                    self?.showError(title: "Couldn't \(title.lowercased())", message: error.localizedDescription)
                }
            }
        }
    }

    private func forkAction(_ session: Session) -> UIAction {
        let attributes: UIMenuElement.Attributes = session.supportsFork == false ? .disabled : []
        return UIAction(title: "Fork", image: UIImage(systemName: "arrow.triangle.branch"), attributes: attributes) { [weak self] _ in
            guard let self else { return }
            Task {
                let title = "Couldn't fork session"
                do {
                    let fork = try await self.client.forkSession(session.id)
                    if fork.status == .error {
                        self.showError(title: title, message: fork.error ?? "The fork failed to start.")
                    } else {
                        self.onStarted(fork)
                    }
                } catch {
                    self.showError(title: title, message: error.localizedDescription)
                }
            }
        }
    }

    private func showError(title: String, message: String) {
        guard let presenter = availablePresenter() else { return }
        let alert = UIAlertController(title: title, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "OK", style: .default))
        presenter.present(alert, animated: true)
    }

    private func availablePresenter() -> UIViewController? {
        guard let presenter, presenter.viewIfLoaded?.window != nil, presenter.presentedViewController == nil else { return nil }
        return presenter
    }
}
