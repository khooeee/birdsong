import UIKit

/// Continue with: the Mac's installed agents, alphabetically. Picking one starts a session with that agent in the same
/// folders and asks it to take over. The long-press menu offers every agent; a session a usage limit stopped offers
/// the others, since its own is out of quota.
@MainActor
final class ContinueWithMenu {
    private let client: BirdsongClient
    private let onStarted: (Session) -> Void
    private let onFailed: (_ title: String, _ message: String) -> Void
    /// The Mac's last answer, so reopening the submenu doesn't wait on it.
    private var agents: [SessionAgent]?

    init(
        client: BirdsongClient,
        onStarted: @escaping (Session) -> Void,
        onFailed: @escaping (_ title: String, _ message: String) -> Void
    ) {
        self.client = client
        self.onStarted = onStarted
        self.onFailed = onFailed
    }

    /// The long-press menu's submenu.
    func element(for session: Session, pinned: Bool) -> UIMenuElement {
        let image = UIImage(systemName: "arrow.turn.up.right")
        guard !session.cwd.trimmingCharacters(in: .whitespaces).isEmpty else {
            return UIAction(title: "Continue with", image: image, attributes: .disabled) { _ in }
        }
        return UIMenu(title: "Continue with", image: image, children: [agentItems(for: session, pinned: { pinned })])
    }

    /// The usage-limit notice's menu: every installed agent but the session's own. `pinned` is read at the pick, so
    /// the menu can be built once.
    func otherAgents(for session: Session, pinned: @escaping () -> Bool) -> UIMenu {
        UIMenu(children: [agentItems(for: session, pinned: pinned, excluding: session.agent)])
    }

    private func agentItems(
        for session: Session, pinned: @escaping () -> Bool, excluding own: String? = nil
    ) -> UIMenuElement {
        UIDeferredMenuElement.uncached { [weak self] completion in
            guard let self else { return completion([]) }
            let offered = { (agents: [SessionAgent]) in
                self.actions(agents.filter { $0.rawValue != own }, session: session, pinned: pinned, others: own != nil)
            }
            if let agents {
                completion(offered(agents))
                Task { self.agents = try? await self.client.availableAgents() }
                return
            }
            Task {
                do {
                    let agents = try await self.client.availableAgents()
                    self.agents = agents
                    completion(offered(agents))
                } catch {
                    completion([UIAction(title: "Couldn't reach your Mac", attributes: .disabled) { _ in }])
                }
            }
        }
    }

    private func actions(
        _ agents: [SessionAgent], session: Session, pinned: @escaping () -> Bool, others: Bool
    ) -> [UIMenuElement] {
        guard !agents.isEmpty else {
            return [UIAction(title: others ? "No other agents installed" : "No agents installed", attributes: .disabled) { _ in }]
        }
        return agents.sorted { $0.label.localizedCompare($1.label) == .orderedAscending }.map { agent in
            UIAction(title: agent.label) { [weak self] _ in self?.start(agent, from: session, pin: pinned()) }
        }
    }

    private func start(_ agent: SessionAgent, from source: Session, pin: Bool) {
        Task {
            let title = "Couldn't continue with \(agent.label)"
            do {
                let session = try await client.continueSession(source.id, with: agent, pin: pin)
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
