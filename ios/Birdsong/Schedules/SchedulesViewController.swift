import UIKit

/// One schedule kind on the Mac: crons or reminders. Add one or delete a triggered reminder; other edits stay in the Mac's Settings.
final class SchedulesViewController: UIViewController {
    enum Kind {
        case crons, reminders

        var title: String {
            switch self {
            case .crons: return "CRONs"
            case .reminders: return "Reminders"
            }
        }
    }

    private let client: BirdsongClient
    private let kind: Kind
    private let stack = UIStackView()
    private var crons: CronsSnapshot?
    private var reminders: RemindersSnapshot?
    private var failure: String?
    private var readTask: Task<Void, Never>?
    private lazy var refreshButton = UIBarButtonItem(
        image: UIImage(systemName: "arrow.clockwise"),
        primaryAction: UIAction { [weak self] _ in self?.read() }
    )

    init(client: BirdsongClient, kind: Kind) {
        self.client = client
        self.kind = kind
        super.init(nibName: nil, bundle: nil)
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    deinit { readTask?.cancel() }

    override func viewDidLoad() {
        super.viewDidLoad()
        title = kind.title
        view.backgroundColor = UIColor(resource: .canvas)
        navigationItem.leftBarButtonItem = UIBarButtonItem(
            systemItem: .close,
            primaryAction: UIAction { [weak self] _ in self?.dismiss(animated: true) }
        )
        refreshButton.accessibilityLabel = "Refresh"
        navigationItem.rightBarButtonItem = refreshButton

        let scroll = UIScrollView()
        scroll.alwaysBounceVertical = true
        scroll.translatesAutoresizingMaskIntoConstraints = false
        stack.axis = .vertical
        stack.spacing = 12
        stack.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(scroll)
        scroll.addSubview(stack)
        let content = scroll.contentLayoutGuide
        let frame = scroll.frameLayoutGuide
        NSLayoutConstraint.activate([
            scroll.topAnchor.constraint(equalTo: view.topAnchor),
            scroll.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            scroll.leadingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.leadingAnchor),
            scroll.trailingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.trailingAnchor),
            stack.topAnchor.constraint(equalTo: content.topAnchor, constant: 16),
            stack.bottomAnchor.constraint(equalTo: content.bottomAnchor, constant: -16),
            stack.leadingAnchor.constraint(equalTo: frame.leadingAnchor, constant: 16),
            stack.trailingAnchor.constraint(equalTo: frame.trailingAnchor, constant: -16),
        ])
        read()
    }

    private func read() {
        readTask?.cancel()
        crons = nil
        reminders = nil
        failure = nil
        render()
        readTask = Task { [weak self, client] in
            guard let self else { return }
            do {
                switch kind {
                case .crons: crons = try await client.crons()
                case .reminders: reminders = try await client.reminders()
                }
                guard !Task.isCancelled else { return }
                render()
            } catch {
                guard !Task.isCancelled else { return }
                failure = error.localizedDescription
                render()
            }
        }
    }

    private func render() {
        refreshButton.isEnabled = failure != nil || (kind == .crons ? crons != nil : reminders != nil)
        stack.arrangedSubviews.forEach { $0.removeFromSuperview() }
        if let failure {
            stack.addArrangedSubview(UsageMeterView.label(failure, style: .body, color: .systemRed))
            return
        }
        switch kind {
        case .crons: renderCrons()
        case .reminders: renderReminders()
        }
    }

    private func renderCrons() {
        guard let crons else { stack.addArrangedSubview(Self.spinner()); return }
        for error in crons.errors {
            stack.addArrangedSubview(UsageMeterView.label(error, style: .footnote, color: .systemRed))
        }
        if crons.crons.isEmpty {
            stack.addArrangedSubview(UsageMeterView.label("No crons yet.", style: .body, color: .secondaryLabel))
        }
        for cron in crons.crons {
            stack.addArrangedSubview(Self.row(
                title: cron.displayTitle,
                detail: "\(cron.cron) · \(cron.agentLabel) · \(cron.isEnabled ? "Enabled" : "Disabled")\n\(cron.cwd)\n\(cron.prompt)"
            ))
        }
        stack.addArrangedSubview(Self.addButton("Add cron") { [weak self] in self?.showAddCron() })
    }

    private func renderReminders() {
        guard let reminders else { stack.addArrangedSubview(Self.spinner()); return }
        for error in reminders.errors {
            stack.addArrangedSubview(UsageMeterView.label(error, style: .footnote, color: .systemRed))
        }
        if reminders.reminders.isEmpty {
            stack.addArrangedSubview(UsageMeterView.label("No pending reminders.", style: .body, color: .secondaryLabel))
        }
        for reminder in reminders.reminders {
            stack.addArrangedSubview(Self.row(
                title: reminder.message,
                detail: reminder.dueDate.map { $0.formatted(date: .abbreviated, time: .shortened) } ?? reminder.dueAt
            ))
        }
        if !reminders.done.isEmpty {
            stack.addArrangedSubview(Self.header("Triggered"))
            for reminder in reminders.done {
                let when = reminder.triggeredDate ?? reminder.dueDate
                let row = Self.row(
                    title: reminder.message,
                    detail: "Triggered \(when.map { $0.formatted(date: .abbreviated, time: .shortened) } ?? (reminder.triggeredAt ?? reminder.dueAt))"
                )
                let label = "Delete triggered reminder: \(reminder.message)"
                stack.addArrangedSubview(Self.withDeleteButton(row, label: label) { [weak self] in
                    self?.deleteTriggered(reminder)
                })
            }
        }
        stack.addArrangedSubview(Self.addButton("Add reminder") { [weak self] in self?.showAddReminder() })
        stack.addArrangedSubview(UsageMeterView.label(
            "Edit or cancel pending reminders in Birdsong's Settings on the Mac.", style: .footnote, color: .secondaryLabel
        ))
    }

    private func deleteTriggered(_ reminder: ReminderItem) {
        Task { [weak self, client] in
            do {
                try await client.deleteTriggeredReminder(id: reminder.id)
                self?.read()
            } catch {
                self?.showAlert(title: "Couldn't delete reminder", message: error.localizedDescription)
                self?.read()
            }
        }
    }

    private func showAddCron() {
        let form = NewCronViewController(client: client, recentFolders: []) { [weak self] in self?.read() }
        present(UINavigationController(rootViewController: form), animated: true)
    }

    private func showAddReminder() {
        let form = NewReminderViewController(client: client) { [weak self] in self?.read() }
        present(UINavigationController(rootViewController: form), animated: true)
    }

    private static func spinner() -> UIActivityIndicatorView {
        let spinner = UIActivityIndicatorView(style: .medium)
        spinner.startAnimating()
        return spinner
    }

    private static func header(_ text: String) -> UILabel {
        let label = UsageMeterView.label(text, style: .headline, color: .label)
        return label
    }

    private static func row(title: String, detail: String) -> UIStackView {
        let rows = UIStackView(arrangedSubviews: [
            UsageMeterView.label(title, style: .body, color: .label),
            UsageMeterView.label(detail, style: .footnote, color: .secondaryLabel),
        ])
        rows.axis = .vertical
        rows.spacing = 2
        return rows
    }

    /// `content` with a trash button after it; the button disables itself once tapped.
    private static func withDeleteButton(_ content: UIView, label: String, action: @escaping () -> Void) -> UIStackView {
        var config = UIButton.Configuration.plain()
        config.image = UIImage(systemName: "trash")
        let button = UIButton(configuration: config, primaryAction: UIAction { tap in
            (tap.sender as? UIButton)?.isEnabled = false
            action()
        })
        button.tintColor = .systemRed
        button.accessibilityLabel = label
        button.setContentHuggingPriority(.required, for: .horizontal)
        button.setContentCompressionResistancePriority(.required, for: .horizontal)
        let line = UIStackView(arrangedSubviews: [content, button])
        line.axis = .horizontal
        line.alignment = .center
        line.spacing = 8
        return line
    }

    private static func addButton(_ title: String, action: @escaping () -> Void) -> UIButton {
        var config = UIButton.Configuration.filled()
        config.title = title
        let button = UIButton(configuration: config, primaryAction: UIAction { _ in action() })
        button.accessibilityLabel = title
        return button
    }
}
