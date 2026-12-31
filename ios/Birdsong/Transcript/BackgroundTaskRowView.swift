import UIKit

/// One background task: its name, state and running time, and Stop while the agent can stop it.
final class BackgroundTaskRowView: UIStackView {
    var task: BackgroundTask {
        didSet { if task != oldValue { render() } }
    }
    var isStopping = false {
        didSet { stopButton.isEnabled = !isStopping }
    }
    private let openButton: UIButton
    private let stopButton: UIButton

    init(_ task: BackgroundTask, onOpen: @escaping () -> Void, onStop: @escaping () -> Void) {
        self.task = task
        var open = UIButton.Configuration.gray()
        open.imagePadding = 10
        open.titleAlignment = .leading
        open.titleLineBreakMode = .byTruncatingTail
        open.subtitleLineBreakMode = .byTruncatingTail
        openButton = UIButton(configuration: open, primaryAction: UIAction { _ in onOpen() })
        openButton.contentHorizontalAlignment = .leading
        var stop = UIButton.Configuration.tinted()
        stop.title = "Stop"
        stop.baseForegroundColor = .systemRed
        stopButton = UIButton(configuration: stop, primaryAction: UIAction { _ in onStop() })
        stopButton.setContentCompressionResistancePriority(.required, for: .horizontal)
        stopButton.setContentHuggingPriority(.required, for: .horizontal)
        super.init(frame: .zero)
        spacing = 8
        addArrangedSubview(openButton)
        addArrangedSubview(stopButton)
        render()
    }

    @available(*, unavailable)
    required init(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    /// Called every second while the list shows.
    func showTime() {
        let subtitle = task.subtitle
        guard openButton.configuration?.subtitle != subtitle else { return }
        openButton.configuration?.subtitle = subtitle
    }

    private func render() {
        openButton.configuration?.title = task.displayName
        openButton.configuration?.image = UIImage(systemName: symbol)
        openButton.isEnabled = task.hasOutput
        openButton.accessibilityHint = task.webSocket == true ? "No output for web connections" : nil
        stopButton.isHidden = !task.canStop
        stopButton.accessibilityLabel = "Stop \(task.displayName)"
        showTime()
    }

    private var symbol: String {
        switch task.state {
        case .running: "terminal"
        case .completed: "checkmark"
        case .failed: "xmark"
        case .stopped: "minus"
        case .expired: "clock"
        }
    }
}
