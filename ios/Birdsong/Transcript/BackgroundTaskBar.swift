import UIKit

/// How many commands the agent left running, above the composer, plus Clear once none are running.
/// Tapping the summary opens the full list, kept live by the transcript.
final class BackgroundTaskBar: UIStackView {
    var presenter: TranscriptViewController? {
        get { summaryBar.presenter }
        set { summaryBar.presenter = newValue }
    }
    private let summaryBar = SummaryBar()
    private let clearButton: UIButton
    private var tasks: [BackgroundTask] = []
    private var isClearing = false {
        didSet { clearButton.isEnabled = !isClearing }
    }

    init() {
        var clear = UIButton.Configuration.gray()
        clear.title = "Clear"
        clearButton = UIButton(configuration: clear)
        clearButton.accessibilityLabel = "Clear finished background tasks"
        clearButton.setContentCompressionResistancePriority(.required, for: .horizontal)
        clearButton.setContentHuggingPriority(.required, for: .horizontal)
        clearButton.isHidden = true
        super.init(frame: .zero)
        isHidden = true
        axis = .horizontal
        spacing = 8
        addArrangedSubview(summaryBar)
        addArrangedSubview(clearButton)
        clearButton.addAction(UIAction { [weak self] _ in self?.clearFinished() }, for: .primaryActionTriggered)
    }

    @available(*, unavailable)
    required init(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    func update(_ next: [BackgroundTask]) {
        guard tasks != next else { return }
        tasks = next
        isHidden = next.isEmpty
        summaryBar.update(next)
        clearButton.isHidden = next.isEmpty || next.contains(where: \.isRunning)
        if clearButton.isHidden { isClearing = false }
    }

    private func clearFinished() {
        guard let presenter, !isClearing else { return }
        isClearing = true
        Task {
            defer { isClearing = false }
            do {
                try await presenter.client.clearBackgroundTasks(sessionId: presenter.sessionId)
            } catch {
                presenter.showAlert(title: "Couldn't clear tasks", message: error.localizedDescription)
            }
        }
    }
}

private final class SummaryBar: ComposerSheetBar {
    private weak var list: BackgroundTasksViewController?
    private var tasks: [BackgroundTask] = []

    func update(_ next: [BackgroundTask]) {
        tasks = next
        isHidden = next.isEmpty
        guard !next.isEmpty else {
            list?.dismiss(animated: true)
            return
        }
        configuration?.title = next.summary
        list?.tasks = next
    }

    override func makeSheet(from presenter: TranscriptViewController) -> UIViewController? {
        let sheet = BackgroundTasksViewController(client: presenter.client, sessionId: presenter.sessionId, tasks: tasks)
        list = sheet
        return sheet
    }
}
