import UIKit

/// Usage and limits for every agent installed on the Mac, read fresh each time it opens or refreshes.
final class UsageViewController: StackSheetViewController {
    private let client: BirdsongClient
    private var agents: [UsageAgent]?
    private var usage: [String: AgentUsage] = [:]
    private var failure: String?
    private var notice: String?
    private var resetting = false

    init(client: BirdsongClient) {
        self.client = client
        super.init(nibName: nil, bundle: nil)
        title = "Usage"
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    /// Asks the Mac for each agent at once, so every agent fills in as soon as its own CLI answers.
    override func read() {
        readTask?.cancel()
        agents = nil
        usage = [:]
        failure = nil
        notice = nil
        render()
        readTask = Task { [weak self, client] in
            do {
                let list = try await client.usageAgents()
                guard let self, !Task.isCancelled else { return }
                agents = list
                render()
                await withTaskGroup(of: AgentUsage.self) { group in
                    for agent in list {
                        group.addTask {
                            do { return try await client.usage(agent: agent.agent) } catch {
                                return AgentUsage(agent: agent.agent, name: agent.name, error: error.localizedDescription)
                            }
                        }
                    }
                    for await result in group where !Task.isCancelled {
                        usage[result.agent] = result
                        render()
                    }
                }
            } catch {
                guard let self, !Task.isCancelled else { return }
                failure = error.localizedDescription
                render()
            }
        }
    }

    /// Asks before spending a reset, since it cannot be undone.
    private func confirmReset(agent: String, credit: UsageResetCredit) {
        guard !resetting else { return }
        let alert = UIAlertController(
            title: "Use this reset?",
            message: "\(credit.title) restores your usage limits and can't be undone.",
            preferredStyle: .alert
        )
        alert.addAction(UIAlertAction(title: "Cancel", style: .cancel))
        alert.addAction(UIAlertAction(title: "Use reset", style: .destructive) { [weak self] _ in
            self?.useReset(agent: agent, creditId: credit.id)
        })
        present(alert, animated: true)
    }

    /// Spends one reset on the Mac. Re-reads usage only when a credit was actually spent.
    private func useReset(agent: String, creditId: String) {
        resetting = true
        notice = nil
        render()
        Task { [weak self, client] in
            var message: String?
            do {
                message = ResetOutcomeText.message(for: try await client.useResetCredit(creditId, agent: agent))
            } catch {
                message = error.localizedDescription
            }
            guard let self else { return }
            resetting = false
            notice = message
            if message == nil { read() } else { render() }
        }
    }

    private func render() {
        refreshButton.isEnabled = !resetting && (failure != nil || agents.map { $0.count == usage.count } ?? false)
        clearStack()
        if let notice {
            stack.addArrangedSubview(UsageMeterView.label(notice, style: .body, color: .systemRed))
        }
        let now = Date.now
        if let failure {
            stack.addArrangedSubview(UsageMeterView.label(failure, style: .body, color: .systemRed))
        } else if let agents {
            if agents.isEmpty {
                stack.addArrangedSubview(UsageMeterView.label("No agents with usage are installed on the Mac.", style: .body, color: .secondaryLabel))
            }
            for agent in agents {
                stack.addArrangedSubview(AgentUsageView(
                    name: agent.name, usage: usage[agent.agent], now: now, resetBusy: resetting,
                    onUseReset: { [weak self] credit in self?.confirmReset(agent: agent.agent, credit: credit) }
                ))
            }
        } else {
            addSpinner()
        }
    }
}
