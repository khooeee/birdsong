import UIKit

/// The chat's meatball menu: Files and Diff, then the agents to Continue with.
@MainActor
enum TranscriptMoreMenu {
    static func barButtonItem(
        files: @escaping () -> Void,
        diff: @escaping () -> Void,
        continueWith: UIMenu
    ) -> UIBarButtonItem {
        let more = UIBarButtonItem(
            image: UIImage(systemName: "ellipsis"),
            menu: UIMenu(children: [
                UIAction(title: "Files", image: UIImage(systemName: "folder")) { _ in files() },
                UIAction(title: "Diff", image: UIImage(systemName: "plus.forwardslash.minus")) { _ in diff() },
                continueWith,
            ])
        )
        more.accessibilityLabel = "More"
        return more
    }
}
