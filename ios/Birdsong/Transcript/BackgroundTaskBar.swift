import UIKit

/// How many commands the agent left running, above the composer. It opens their list, kept live by the transcript.
final class BackgroundTaskBar: ComposerSheetBar {
    private weak var list: BackgroundTasksViewController?
    private var tasks: [BackgroundTask] = []

    func update(_ next: [BackgroundTask]) {
        guard tasks != next else { return }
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
