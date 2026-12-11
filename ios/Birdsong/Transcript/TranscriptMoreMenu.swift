import UIKit

/// The chat's meatball menu: Files and Diff, a separator, then Continue with.
@MainActor
enum TranscriptMoreMenu {
    static func barButtonItem(
        files: @escaping () -> Void,
        diff: @escaping () -> Void,
        continueWith: @escaping () -> UIMenuElement
    ) -> UIBarButtonItem {
        let more = UIBarButtonItem(
            image: UIImage(systemName: "ellipsis"),
            menu: UIMenu(children: [
                UIAction(title: "Files", image: UIImage(systemName: "folder")) { _ in files() },
                UIAction(title: "Diff", image: UIImage(systemName: "plus.forwardslash.minus")) { _ in diff() },
                UIMenu(options: .displayInline, children: [
                    // Built on each opening, since it leaves out the session's current agent.
                    UIDeferredMenuElement.uncached { completion in completion([continueWith()]) },
                ]),
            ])
        )
        more.accessibilityLabel = "More"
        return more
    }
}
