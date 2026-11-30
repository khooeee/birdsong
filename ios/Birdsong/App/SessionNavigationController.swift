import UIKit

/// Routes Show Diff throughout the open session, including its folders and file editor.
final class SessionNavigationController: UINavigationController, UINavigationControllerDelegate {
    private let client: BirdsongClient
    private let subscription: EventSubscription
    private let diffShortcut = IOSShortcut(.selectDiff, title: "Show Diff", action: #selector(showDiff))

    private var activeSessionID: String? {
        viewControllers.reversed().lazy.compactMap { ($0 as? TranscriptViewController)?.sessionId }.first
    }

    init(client: BirdsongClient, root: SessionListViewController) {
        self.client = client
        subscription = EventSubscription(client: client, path: ["events"])
        super.init(rootViewController: root)
        delegate = self
        subscription.onEvent = { [weak self] event in
            if case .iosKeybindings = event { self?.refreshKeybindings() }
        }
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        if let topViewController { updateForVisibleScreen(topViewController) }
    }

    override func viewDidDisappear(_ animated: Bool) {
        super.viewDidDisappear(animated)
        subscription.stop()
    }

    func navigationController(
        _ navigationController: UINavigationController, didShow viewController: UIViewController, animated: Bool
    ) {
        updateForVisibleScreen(viewController)
    }

    private func updateForVisibleScreen(_ viewController: UIViewController) {
        // The session list and transcript already listen for keybindings on their own streams.
        if activeSessionID == nil || viewController is TranscriptViewController {
            subscription.stop()
        } else {
            subscription.start()
        }
        refreshKeybindings()
    }

    func refreshKeybindings() {
        diffShortcut.update(on: self, using: client.keybindings, enabled: activeSessionID != nil)
        (topViewController as? FileEditorViewController)?.refreshKeybindings()
    }

    @objc func showDiff() {
        guard presentedViewController == nil, let sessionID = activeSessionID else { return }
        if let diff = viewControllers.last(where: { $0 is DiffViewController }) {
            if topViewController !== diff { popToViewController(diff, animated: true) }
        } else {
            pushViewController(DiffViewController(client: client, sessionId: sessionID), animated: true)
        }
    }
}
