import UIKit

/// Compact enough to leave room for the approval card and keyboard.
final class WorkflowBar: UIButton {
    weak var presenter: TranscriptViewController?
    private weak var details: WorkflowDetailsViewController?
    private var progress: WorkflowProgress?
    private var worker: Session?

    init() {
        super.init(frame: .zero)
        isHidden = true
        configuration = .gray()
        configuration?.image = UIImage(systemName: "chevron.up")
        configuration?.imagePlacement = .trailing
        configuration?.imagePadding = 8
        configuration?.titleLineBreakMode = .byTruncatingTail
        configuration?.subtitleLineBreakMode = .byTruncatingTail
        contentHorizontalAlignment = .fill
        addAction(UIAction { [weak self] _ in self?.showDetails() }, for: .primaryActionTriggered)
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    func update(_ next: WorkflowProgress?, sessions: [Session]) {
        worker = next?.sessionId.flatMap { id in sessions.first { $0.id == id } }
        details?.worker = worker
        guard progress != next else { return }
        // Reveal the question card when a new result needs review.
        if next?.status == "approval" && progress?.status != "approval" { details?.dismiss(animated: true) }
        progress = next
        isHidden = next == nil
        guard let next else {
            details?.dismiss(animated: true)
            return
        }
        configuration?.title = "\(next.name) · \(next.position)"
        configuration?.subtitle = "\(next.statusLabel) · \(next.label)"
        accessibilityLabel = "Workflow, \(next.name), \(next.position), \(next.statusLabel), \(next.label)"
        details?.progress = next
    }

    private func showDetails() {
        guard let presenter, let progress else { return }
        let sheet = WorkflowDetailsViewController(client: presenter.client, sessionId: presenter.sessionId, progress: progress)
        sheet.worker = worker
        sheet.onOpenSession = presenter.onOpenSession
        details = sheet
        let navigation = UINavigationController(rootViewController: sheet)
        navigation.sheetPresentationController?.detents = [.medium(), .large()]
        navigation.sheetPresentationController?.prefersEdgeAttachedInCompactHeight = true
        presenter.present(navigation, animated: true)
    }
}
