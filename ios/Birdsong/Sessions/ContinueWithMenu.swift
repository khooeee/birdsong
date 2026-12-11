import UIKit

/// Continue with, in a rail row's long-press menu and the chat's meatball menu: the Mac's other installed
/// agents, alphabetically. Picking one switches the session to that agent, which gets a brief of the work so far
/// with the next prompt.
@MainActor
final class ContinueWithMenu {
    private let client: BirdsongClient
    private let onPicked: () -> Void
    private let onStarted: (Session) -> Void
    private let onFailed: (_ title: String, _ message: String) -> Void
    /// The Mac's last answer, so reopening the menu doesn't wait on it.
    private var agents: [SessionAgent]?

    init(
        client: BirdsongClient,
        onPicked: @escaping () -> Void = {},
        onStarted: @escaping (Session) -> Void = { _ in },
        onFailed: @escaping (_ title: String, _ message: String) -> Void
    ) {
        self.client = client
        self.onPicked = onPicked
        self.onStarted = onStarted
        self.onFailed = onFailed
    }

    /// A submenu, for a rail row's long-press menu.
    func submenu(for session: Session) -> UIMenuElement {
        let image = UIImage(systemName: "arrow.turn.up.right")
        guard hasFolder(session) else {
            return UIAction(title: "Continue with", image: image, attributes: .disabled) { _ in }
        }
        return UIMenu(title: "Continue with", image: image, children: [agentItems { session }])
    }

    /// A titled section, for the chat's meatball menu. A submenu there shows only three agents at a time.
    func section(for session: @escaping () -> Session?) -> UIMenu {
        // Ask ahead of the first opening, so the menu opens at its full height.
        Task { await loadAgents() }
        return UIMenu(title: "Continue with", options: .displayInline, children: [agentItems(session)])
    }

    /// Built on each opening, since it leaves out the session's current agent.
    private func agentItems(_ current: @escaping () -> Session?) -> UIMenuElement {
        UIDeferredMenuElement.uncached { [weak self] completion in
            guard let self, let session = current() else { return completion([]) }
            if let agents {
                completion(actions(agents, session: session))
                Task { await self.loadAgents() }
                return
            }
            Task {
                await self.loadAgents()
                let items = self.agents.map { self.actions($0, session: session) }
                completion(items ?? [self.note("Couldn't reach your Mac")])
            }
        }
    }

    private func loadAgents() async {
        agents = try? await client.availableAgents()
    }

    private func hasFolder(_ session: Session) -> Bool {
        !session.cwd.trimmingCharacters(in: .whitespaces).isEmpty
    }

    private func note(_ title: String) -> UIAction {
        UIAction(title: title, attributes: .disabled) { _ in }
    }

    private func actions(_ agents: [SessionAgent], session: Session) -> [UIMenuElement] {
        guard hasFolder(session) else { return [note("No folder to continue in")] }
        let others = agents.filter { $0.rawValue != session.agent }
        guard !others.isEmpty else { return [note("No other agents installed")] }
        return others.sorted { $0.label.localizedCompare($1.label) == .orderedAscending }.map { agent in
            UIAction(title: agent.label) { [weak self] _ in self?.start(agent, from: session) }
        }
    }

    private func start(_ agent: SessionAgent, from source: Session) {
        onPicked()
        Task {
            let title = "Couldn't continue with \(agent.label)"
            do {
                let session = try await client.continueSession(source.id, with: agent)
                if session.status == .error {
                    onFailed(title, session.error ?? "The session failed to start.")
                } else {
                    onStarted(session)
                }
            } catch {
                onFailed(title, error.localizedDescription)
            }
        }
    }
}
