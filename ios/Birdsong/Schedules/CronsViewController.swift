import UIKit

/// The Mac's crons. Add one here; other edits stay in the Mac's Settings.
final class CronsViewController: StackSheetViewController {
    private let client: BirdsongClient
    private var crons: CronsSnapshot?
    private var failure: String?

    init(client: BirdsongClient) {
        self.client = client
        super.init(nibName: nil, bundle: nil)
        title = "CRONs"
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    override func read() {
        readTask?.cancel()
        crons = nil
        failure = nil
        render()
        readTask = Task { [weak self, client] in
            guard let self else { return }
            do {
                crons = try await client.crons()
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
        refreshButton.isEnabled = failure != nil || crons != nil
        clearStack()
        if let failure {
            stack.addArrangedSubview(UsageMeterView.label(failure, style: .body, color: .systemRed))
            return
        }
        guard let crons else { addSpinner(); return }
        for error in crons.errors {
            stack.addArrangedSubview(UsageMeterView.label(error, style: .footnote, color: .systemRed))
        }
        if crons.crons.isEmpty {
            stack.addArrangedSubview(UsageMeterView.label("No crons yet.", style: .body, color: .secondaryLabel))
        }
        for cron in crons.crons {
            stack.addArrangedSubview(Self.row(
                title: cron.displayTitle,
                detail: "\(cron.cron) · \(cron.destinationLabel) · \(cron.isEnabled ? "Enabled" : "Disabled")\(cron.isPinned ? " · Pinned" : "")\n\(cron.cwd.map { "\($0)\n" } ?? "")\(cron.prompt)"
            ))
        }
        stack.addArrangedSubview(Self.addButton("Add cron") { [weak self] in self?.showAddCron() })
    }

    private func showAddCron() {
        let form = NewCronViewController(client: client, recentFolders: []) { [weak self] in self?.read() }
        present(UINavigationController(rootViewController: form), animated: true)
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
