import UIKit

/// The Continue with submenu, in a rail row's long-press menu and the chat's meatball menu: the Mac's other installed
/// agents, alphabetically. Picking one switches the session to that agent, which gets a brief of the work so far
/// with the next prompt.
@MainActor
final class ContinueWithMenu {
    private let client: BirdsongClient
    private let onPicked: () -> Void
    private let onStarted: (Session) -> Void
    private let onFailed: (_ title: String, _ message: String) -> Void
    /// The Mac's last answer, so reopening the submenu doesn't wait on it.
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

    func element(for session: Session) -> UIMenuElement {
        let image = UIImage(systemName: "arrow.turn.up.right")
        guard !session.cwd.trimmingCharacters(in: .whitespaces).isEmpty else {
            return UIAction(title: "Continue with", image: image, attributes: .disabled) { _ in }
        }
        let agents = UIDeferredMenuElement.uncached { [weak self] completion in
            guard let self else { return completion([]) }
            if let agents {
                completion(actions(agents, session: session))
                Task { self.agents = try? await self.client.availableAgents() }
                return
            }
            Task {
                do {
                    let agents = try await self.client.availableAgents()
                    self.agents = agents
                    completion(self.actions(agents, session: session))
                } catch {
                    completion([UIAction(title: "Couldn't reach your Mac", attributes: .disabled) { _ in }])
                }
            }
        }
        return UIMenu(title: "Continue with", image: image, children: [agents])
    }

    private func actions(_ agents: [SessionAgent], session: Session) -> [UIMenuElement] {
        let others = agents.filter { $0.rawValue != session.agent }
        guard !others.isEmpty else { return [UIAction(title: "No other agents installed", attributes: .disabled) { _ in }] }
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
