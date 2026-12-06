import UIKit

/// The rail's New Session button and the actions on the right.
@MainActor
enum SessionListBarItems {
    static func newSession(_ action: @escaping () -> Void) -> UIBarButtonItem {
        var config = UIButton.Configuration.plain()
        config.title = "New Session"
        config.image = UIImage(systemName: "plus")
        config.imagePadding = 6
        let button = UIButton(configuration: config, primaryAction: UIAction { _ in action() })
        return UIBarButtonItem(customView: button)
    }

    static func rightItems(
        usage: @escaping () -> Void,
        findHistory: @escaping () -> Void,
        crons: @escaping () -> Void,
        agentHealth: @escaping () -> Void,
        connection: @escaping () -> Void
    ) -> [UIBarButtonItem] {
        // Meatball menu: Find in History, a separator, then Agent Health, crons and connection.
        let more = UIBarButtonItem(
            image: UIImage(systemName: "ellipsis"),
            menu: UIMenu(children: [
                UIAction(title: "Find in History", image: UIImage(systemName: "clock.arrow.circlepath")) { _ in
                    findHistory()
                },
                UIMenu(options: .displayInline, children: [
                    UIAction(title: "Agent Health", image: UIImage(systemName: "stethoscope")) { _ in agentHealth() },
                    UIAction(title: "Crons", image: UIImage(systemName: "clock")) { _ in crons() },
                    UIAction(title: "Connection", image: UIImage(systemName: "antenna.radiowaves.left.and.right")) { _ in
                        connection()
                    },
                ]),
            ])
        )
        more.accessibilityLabel = "More"
        let usageItem = UIBarButtonItem(image: UIImage(resource: .usage), primaryAction: UIAction { _ in usage() })
        usageItem.accessibilityLabel = "Usage"
        return [more, usageItem]
    }
}
