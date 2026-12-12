import UIKit

/// Checks CLI installations and available updates on the Mac each time the sheet opens or refreshes.
/// Update runs on the Mac and its result arrives on a live stream, so a phone locked mid-update still hears how it went.
final class AgentHealthViewController: StackSheetViewController {
    private let client: BirdsongClient
    private let subscription: EventSubscription
    private var agents = SessionAgent.allCases
    private var health: [String: AgentHealth] = [:]
    private var readErrors: [String: String] = [:]
    private var notes: [String: AgentUpdateNote] = [:]
    private var tracker = AgentUpdateTracker()
    /// Asked for here and not yet acknowledged by the Mac.
    private var starting: String?
    private var connection: EventSubscription.State?

    init(client: BirdsongClient) {
        self.client = client
        subscription = EventSubscription(client: client, path: ["agent-health", "events"])
        super.init(nibName: nil, bundle: nil)
        title = "Agent Health"
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    override func viewDidLoad() {
        super.viewDidLoad()
        subscription.onEvent = { [weak self] event in
            if case .agentUpdates(let updates) = event { self?.apply(updates) }
        }
        subscription.onState = { [weak self] state in
            self?.connection = state
            self?.render()
        }
        Task { [weak self] in
            guard let self, let order = try? await client.agentOrder(), !order.isEmpty else { return }
            agents = SessionAgent.arranged(order)
            render()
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

    /// Asks the Mac about each agent at once, so every row fills in as soon as its own CLI answers.
    override func read() {
        readTask?.cancel()
        health = [:]
        readErrors = [:]
        notes = [:]
        render()
        readTask = Task { [weak self, client, agents] in
            await withTaskGroup(of: (String, AgentHealth?, String?).self) { group in
                for agent in agents.map(\.rawValue) {
                    group.addTask {
                        do { return (agent, try await client.agentHealth(agent: agent), nil) } catch {
                            return (agent, nil, error.localizedDescription)
                        }
                    }
                }
                for await (agent, result, error) in group {
                    guard let self, !Task.isCancelled else { return }
                    self.health[agent] = result
                    self.readErrors[agent] = error
                    self.render()
                }
            }
        }
    }

    /// Starts the update on the Mac, which answers at once; how it went arrives on the stream.
    private func update(_ agent: String) {
        guard starting == nil, tracker.running.isEmpty else { return }
        starting = agent
        notes[agent] = nil
        render()
        Task { [weak self, client] in
            do {
                let updates = try await client.startAgentUpdate(agent: agent)
                self?.starting = nil
                self?.apply(updates)
            } catch {
                guard let self else { return }
                starting = nil
                notes[agent] = AgentUpdateNote(ok: false, message: error.localizedDescription)
                render()
            }
        }
    }

    private func apply(_ updates: AgentUpdates) {
        for result in tracker.apply(updates) {
            let agent = result.health.agent
            health[agent] = result.health
            readErrors[agent] = nil
            notes[agent] = AgentUpdateNote(ok: result.ok, message: result.message)
        }
        render()
    }

    private func render() {
        let busy = starting != nil || !tracker.running.isEmpty
        refreshButton.isEnabled = !busy && health.count + readErrors.count >= agents.count
        clearStack()
        if case .offline(let message) = connection {
            stack.addArrangedSubview(UsageMeterView.label("Reconnecting: \(message)", style: .footnote, color: .systemRed))
        }
        let outdated = agents.filter { health[$0.rawValue]?.updateAvailable == true }
        if !outdated.isEmpty {
            let summary = outdated.count == 1 ? "1 update available" : "\(outdated.count) updates available"
            stack.addArrangedSubview(UsageMeterView.label(summary, style: .subheadline, color: .secondaryLabel))
        }
        for agent in agents {
            let kind = agent.rawValue
            let model = AgentHealthView.Model(
                name: agent.label, health: health[kind], readError: readErrors[kind], note: notes[kind],
                updating: starting == kind || tracker.running.contains(kind), updateBusy: busy
            )
            stack.addArrangedSubview(AgentHealthView(model) { [weak self] in self?.update(kind) })
        }
    }
}
