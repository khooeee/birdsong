import UIKit

/// The current step and the history leading up to it, kept live by the transcript.
final class WorkflowDetailsViewController: UIViewController {
    private let client: BirdsongClient
    private let sessionId: String
    private let stack = UIStackView()
    private let actionError = FormErrorLabel()
    private var pendingId: String?
    var onOpenSession: ((Session) -> Void)?
    var worker: Session? {
        didSet { if worker?.id != oldValue?.id { render() } }
    }
    var progress: WorkflowProgress {
        didSet {
            if progress.actionId != oldValue.actionId { actionError.isHidden = true }
            render()
        }
    }

    init(client: BirdsongClient, sessionId: String, progress: WorkflowProgress) {
        self.client = client
        self.sessionId = sessionId
        self.progress = progress
        super.init(nibName: nil, bundle: nil)
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(resource: .canvas)
        navigationItem.rightBarButtonItem = UIBarButtonItem(systemItem: .done, primaryAction: UIAction { [weak self] _ in
            self?.dismiss(animated: true)
        })
        stack.axis = .vertical
        stack.spacing = 12
        embedFormStack(stack)
        render()
    }

    private func render() {
        guard isViewLoaded else { return }
        title = progress.name
        stack.arrangedSubviews.forEach { $0.removeFromSuperview() }
        addLabel("\(progress.position) · \(progress.statusLabel)", style: .subheadline, color: .secondaryLabel)
        addLabel(progress.label, style: .headline)
        if let error = progress.error { addLabel(error, color: .systemRed) }
        stack.addArrangedSubview(actionError)
        if worker != nil {
            var config = UIButton.Configuration.gray()
            config.title = "Open Session"
            let open = UIButton(configuration: config, primaryAction: UIAction { [weak self] _ in
                guard let self, let worker else { return }
                dismiss(animated: true) { [onOpenSession] in onOpenSession?(worker) }
            })
            stack.addArrangedSubview(open)
        }
        if let actionId = progress.actionId {
            let row = UIStackView()
            row.spacing = 8
            row.distribution = .fillEqually
            if progress.canRetry { row.addArrangedSubview(button("Retry", .retry, actionId)) }
            if progress.requiresApproval != true { row.addArrangedSubview(button("Skip", .skip, actionId)) }
            if !row.arrangedSubviews.isEmpty { stack.addArrangedSubview(row) }
            stack.addArrangedSubview(button("Stop Workflow", .stop, actionId))
        }
        if !progress.done.isEmpty {
            addLabel("Completed steps", style: .headline)
            for step in progress.done { addLabel(step.summary) }
        }
    }

    private func addLabel(_ text: String, style: UIFont.TextStyle = .body, color: UIColor = .label) {
        let label = UILabel()
        label.font = .preferredFont(forTextStyle: style)
        label.adjustsFontForContentSizeCategory = true
        label.numberOfLines = 0
        label.text = text
        label.textColor = color
        stack.addArrangedSubview(label)
    }

    private func button(_ title: String, _ action: BirdsongClient.WorkflowAction, _ actionId: String) -> UIButton {
        var config = UIButton.Configuration.tinted()
        config.title = title
        if action == .stop { config.baseForegroundColor = .systemRed }
        let button = UIButton(configuration: config, primaryAction: UIAction { [weak self] _ in
            self?.send(action, actionId: actionId)
        })
        button.isEnabled = pendingId != actionId
        return button
    }

    private func send(_ action: BirdsongClient.WorkflowAction, actionId: String) {
        guard progress.actionId == actionId, pendingId != actionId else { return }
        pendingId = actionId
        actionError.isHidden = true
        render()
        Task {
            do {
                try await client.controlWorkflow(action, sessionId: sessionId, actionId: actionId)
            } catch {
                guard progress.actionId == actionId else { return }
                pendingId = nil
                render()
                actionError.show(error.localizedDescription)
            }
        }
    }
}
