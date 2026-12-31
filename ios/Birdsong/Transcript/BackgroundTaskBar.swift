import UIKit

/// How many commands the agent left running, above the composer. It opens their list, kept live by the transcript.
final class BackgroundTaskBar: UIButton {
    weak var presenter: TranscriptViewController?
    private weak var list: BackgroundTasksViewController?
    private var tasks: [BackgroundTask] = []

    init() {
        super.init(frame: .zero)
        isHidden = true
        configuration = .gray()
        configuration?.image = UIImage(systemName: "chevron.up")
        configuration?.imagePlacement = .trailing
        configuration?.imagePadding = 8
        configuration?.titleLineBreakMode = .byTruncatingTail
        contentHorizontalAlignment = .fill
        addAction(UIAction { [weak self] _ in self?.showList() }, for: .primaryActionTriggered)
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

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

    private func showList() {
        guard let presenter else { return }
        let sheet = BackgroundTasksViewController(client: presenter.client, sessionId: presenter.sessionId, tasks: tasks)
        list = sheet
        let navigation = UINavigationController(rootViewController: sheet)
        navigation.sheetPresentationController?.detents = [.medium(), .large()]
        navigation.sheetPresentationController?.prefersEdgeAttachedInCompactHeight = true
        presenter.present(navigation, animated: true)
    }
}
