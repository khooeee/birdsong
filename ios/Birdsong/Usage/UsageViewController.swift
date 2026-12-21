import UIKit

/// Usage and limits for every agent installed on the Mac, refreshed while the sheet is visible.
final class UsageViewController: StackSheetViewController {
    private let client: BirdsongClient
    private var agents: [UsageAgent]?
    private var cards: [String: AgentUsageView] = [:]
    private let notice = UsageMeterView.label("", style: .body, color: .systemRed)
    private var resetting = false
    private var busy: Bool { readTask != nil || resetting }
    private var nextRefresh = ContinuousClock.now
    private var refreshTask: Task<Void, Never>?

    init(client: BirdsongClient) {
        self.client = client
        super.init(nibName: nil, bundle: nil)
        title = "Usage"
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        let center = NotificationCenter.default
        center.addObserver(self, selector: #selector(scheduleRefresh), name: UIApplication.didBecomeActiveNotification, object: nil)
        center.addObserver(self, selector: #selector(pauseRefresh), name: UIApplication.willResignActiveNotification, object: nil)
        scheduleRefresh()
    }

    override func viewDidDisappear(_ animated: Bool) {
        super.viewDidDisappear(animated)
        NotificationCenter.default.removeObserver(self, name: UIApplication.didBecomeActiveNotification, object: nil)
        NotificationCenter.default.removeObserver(self, name: UIApplication.willResignActiveNotification, object: nil)
        pauseRefresh()
    }

    @objc private func pauseRefresh() {
        refreshTask?.cancel()
        refreshTask = nil
    }

    /// Sleep only for the remainder of the minute, including time spent in the background.
    @objc private func scheduleRefresh() {
        pauseRefresh()
        guard !busy, view.window != nil, UIApplication.shared.applicationState == .active else { return }
        refreshTask = Task { [weak self, nextRefresh] in
            do { try await Task.sleep(until: nextRefresh, clock: .continuous) } catch { return }
            guard !Task.isCancelled else { return }
            self?.read()
        }
    }

    /// Ask in parallel and replace each card's contents only when its own CLI answers.
    override func read() {
        guard !busy else { return }
        pauseRefresh()
        nextRefresh = .now + .seconds(60)
        if agents == nil {
            clearStack()
            addSpinner()
        }
        readTask = Task { [weak self, client] in
            defer {
                self?.readTask = nil
                self?.updateButtons()
                self?.scheduleRefresh()
            }
            do {
                let list = try await client.usageAgents()
                guard !Task.isCancelled else { return }
                self?.showAgents(list)
                await withTaskGroup(of: AgentUsage.self) { group in
                    for agent in list {
                        group.addTask {
                            do { return try await client.usage(agent: agent.agent) } catch {
                                return AgentUsage(agent: agent.agent, name: agent.name, error: error.localizedDescription)
                            }
                        }
                    }
                    for await result in group where !Task.isCancelled {
                        self?.cards[result.agent]?.show(result)
                    }
                }
            } catch {
                guard let self, !Task.isCancelled else { return }
                if agents == nil { clearStack() }
                showNotice(error.localizedDescription)
            }
        }
        updateButtons()
    }

    private func showAgents(_ list: [UsageAgent]) {
        notice.removeFromSuperview()
        guard agents != list else { return }
        agents = list
        clearStack()
        if list.isEmpty {
            stack.addArrangedSubview(UsageMeterView.label("No agents with usage are installed on the Mac.", style: .body, color: .secondaryLabel))
        }
        var updated: [String: AgentUsageView] = [:]
        for agent in list {
            let card = cards[agent.agent] ?? AgentUsageView(name: agent.name) { [weak self] credit in
                self?.confirmReset(agent: agent.agent, credit: credit)
            }
            updated[agent.agent] = card
            stack.addArrangedSubview(card)
        }
        cards = updated
    }

    private func showNotice(_ message: String) {
        notice.text = message
        if notice.superview == nil { stack.insertArrangedSubview(notice, at: 0) }
    }

    private func updateButtons() {
        refreshButton.isEnabled = !busy
        for card in cards.values { card.setResetEnabled(!busy) }
    }

    /// Keep the displayed credit stable until the user cancels or the Mac answers.
    private func confirmReset(agent: String, credit: UsageResetCredit) {
        guard !busy else { return }
        resetting = true
        pauseRefresh()
        updateButtons()
        let alert = UIAlertController(
            title: "Use this reset?",
            message: "\(credit.title) restores your usage limits and can't be undone.",
            preferredStyle: .alert
        )
        alert.addAction(UIAlertAction(title: "Cancel", style: .cancel) { [weak self] _ in
            self?.finishReset()
        })
        alert.addAction(UIAlertAction(title: "Use reset", style: .destructive) { [weak self] _ in
            self?.useReset(agent: agent, creditId: credit.id)
        })
        present(alert, animated: true)
    }

    private func finishReset() {
        resetting = false
        updateButtons()
        scheduleRefresh()
    }

    private func useReset(agent: String, creditId: String) {
        notice.removeFromSuperview()
        Task { [weak self, client] in
            var message: String?
            do {
                message = ResetOutcomeText.message(for: try await client.useResetCredit(creditId, agent: agent))
            } catch {
                message = error.localizedDescription
            }
            guard let self else { return }
            if let message { showNotice(message) } else { nextRefresh = .now }
            finishReset()
        }
    }
}
