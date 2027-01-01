import UIKit

/// The workflow the session runs and its current step, above the composer. It opens the steps so far.
final class WorkflowBar: ComposerSheetBar {
    private weak var details: WorkflowDetailsViewController?
    private var progress: WorkflowProgress?
    private var worker: Session?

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

    override func makeSheet(from presenter: TranscriptViewController) -> UIViewController? {
        guard let progress else { return nil }
        let sheet = WorkflowDetailsViewController(client: presenter.client, sessionId: presenter.sessionId, progress: progress)
        sheet.worker = worker
        sheet.onOpenSession = presenter.onOpenSession
        details = sheet
        return sheet
    }
}
