import UIKit

/// Crons and reminders on the Mac: view both, add either. Editing stays in the Mac's Settings.
final class SchedulesViewController: UIViewController {
    private let client: BirdsongClient
    private let stack = UIStackView()
    private var crons: CronsSnapshot?
    private var reminders: RemindersSnapshot?
    private var failure: String?
    private var readTask: Task<Void, Never>?
    private lazy var refreshButton = UIBarButtonItem(
        image: UIImage(systemName: "arrow.clockwise"),
        primaryAction: UIAction { [weak self] _ in self?.read() }
    )

    init(client: BirdsongClient) {
        self.client = client
        super.init(nibName: nil, bundle: nil)
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    deinit { readTask?.cancel() }

    override func viewDidLoad() {
        super.viewDidLoad()
        title = "Crons & Reminders"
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
            do {
                async let cronRead = client.crons()
                async let reminderRead = client.reminders()
                let (cronResult, reminderResult) = try await (cronRead, reminderRead)
                guard let self, !Task.isCancelled else { return }
                crons = cronResult
                reminders = reminderResult
                render()
            } catch {
                guard let self, !Task.isCancelled else { return }
                failure = error.localizedDescription
                render()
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

    private func render() {
        refreshButton.isEnabled = failure != nil || (crons != nil && reminders != nil)
        stack.arrangedSubviews.forEach { $0.removeFromSuperview() }
        if let failure {
            stack.addArrangedSubview(UsageMeterView.label(failure, style: .body, color: .systemRed))
            return
        }
        guard let crons, let reminders else {
            let spinner = UIActivityIndicatorView(style: .medium)
            spinner.startAnimating()
            stack.addArrangedSubview(spinner)
            return
        }
        for error in crons.errors + reminders.errors {
            stack.addArrangedSubview(UsageMeterView.label(error, style: .footnote, color: .systemRed))
        }

        stack.addArrangedSubview(Self.header("Crons"))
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

        stack.addArrangedSubview(Self.header("Reminders"))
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
                stack.addArrangedSubview(Self.row(
                    title: reminder.message,
                    detail: "Triggered \(when.map { $0.formatted(date: .abbreviated, time: .shortened) } ?? (reminder.triggeredAt ?? reminder.dueAt))"
                ))
            }
        }
        stack.addArrangedSubview(Self.addButton("Add reminder") { [weak self] in self?.showAddReminder() })
        stack.addArrangedSubview(UsageMeterView.label(
            "Edit, enable or delete them in Birdsong's Settings on the Mac.", style: .footnote, color: .secondaryLabel
        ))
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

    private static func addButton(_ title: String, action: @escaping () -> Void) -> UIButton {
        var config = UIButton.Configuration.filled()
        config.title = title
        let button = UIButton(configuration: config, primaryAction: UIAction { _ in action() })
        button.accessibilityLabel = title
        return button
    }
}
