import UIKit

/// The session's background tasks. Tapping one shows its output.
final class BackgroundTasksViewController: UIViewController {
    private let client: BirdsongClient
    private let sessionId: String
    private let stack = UIStackView()
    private let actionError = FormErrorLabel()
    private var rows: [String: BackgroundTaskRowView] = [:]
    private var isClearingAll = false
    private var clock: Task<Void, Never>?
    private weak var output: BackgroundTaskOutputViewController?
    var tasks: [BackgroundTask] {
        didSet {
            render()
            if let output {
                if let task = tasks.first(where: { $0.id == output.task.id }) {
                    output.task = task
                } else if navigationController?.topViewController === output {
                    navigationController?.popViewController(animated: true)
                }
            }
        }
    }

    init(client: BirdsongClient, sessionId: String, tasks: [BackgroundTask]) {
        self.client = client
        self.sessionId = sessionId
        self.tasks = tasks
        super.init(nibName: nil, bundle: nil)
        title = "Background Tasks"
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    override func viewDidLoad() {
        super.viewDidLoad()
        setUpDoneSheet(stack)
        stack.addArrangedSubview(actionError)
        render()
    }

    override func viewWillAppear(_ animated: Bool) {
        super.viewWillAppear(animated)
        clock = Task { [weak self] in
            while !Task.isCancelled {
                self?.rows.values.forEach { $0.showTime() }
                do { try await Task.sleep(for: .seconds(1)) } catch { return }
            }
        }
    }

    override func viewDidDisappear(_ animated: Bool) {
        super.viewDidDisappear(animated)
        clock?.cancel()
    }

    private func render() {
        guard isViewLoaded else { return }
        updateClearAllButton()
        for (id, row) in rows where !tasks.contains(where: { $0.id == id }) {
            row.removeFromSuperview()
            rows[id] = nil
        }
        for (index, task) in tasks.enumerated() {
            let row = rows[task.id] ?? BackgroundTaskRowView(
                task,
                onOpen: { [weak self] in self?.open(task.id) },
                onStop: { [weak self] in self?.stop(task.id) },
                onClear: { [weak self] in self?.clear(task.id) }
            )
            rows[task.id] = row
            row.task = task
            // Below the error label.
            stack.insertArrangedSubview(row, at: index + 1)
        }
    }

    private func updateClearAllButton() {
        let hasFinished = tasks.contains { !$0.isRunning }
        guard hasFinished else {
            navigationItem.leftBarButtonItem = nil
            return
        }
        let title = tasks.contains(where: \.isRunning) ? "Clear Finished" : "Clear"
        let item = UIBarButtonItem(title: title, primaryAction: UIAction { [weak self] _ in
            self?.clearFinished()
        })
        item.isEnabled = !isClearingAll
        navigationItem.leftBarButtonItem = item
    }

    private func open(_ id: String) {
        guard let task = tasks.first(where: { $0.id == id }) else { return }
        let screen = BackgroundTaskOutputViewController(client: client, sessionId: sessionId, task: task)
        output = screen
        navigationController?.pushViewController(screen, animated: true)
    }

    private func stop(_ id: String) {
        actionError.isHidden = true
        rows[id]?.isStopping = true
        Task {
            do {
                try await client.stopBackgroundTask(id, sessionId: sessionId)
            } catch {
                rows[id]?.isStopping = false
                actionError.show(error.localizedDescription)
            }
        }
    }

    private func clear(_ id: String) {
        actionError.isHidden = true
        rows[id]?.isClearing = true
        Task {
            do {
                try await client.clearBackgroundTasks(id, sessionId: sessionId)
            } catch {
                rows[id]?.isClearing = false
                actionError.show(error.localizedDescription)
            }
        }
    }

    private func clearFinished() {
        guard !isClearingAll else { return }
        actionError.isHidden = true
        isClearingAll = true
        updateClearAllButton()
        Task {
            defer {
                isClearingAll = false
                updateClearAllButton()
            }
            do {
                try await client.clearBackgroundTasks(sessionId: sessionId)
            } catch {
                actionError.show(error.localizedDescription)
            }
        }
    }
}
