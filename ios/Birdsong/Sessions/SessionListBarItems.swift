import UIKit

/// The rail's right-side actions: New Session and the meatball menu.
@MainActor
enum SessionListBarItems {
    static func rightItems(
        newSession: @escaping () -> Void,
        usage: @escaping () -> Void,
        findHistory: @escaping () -> Void,
        crons: @escaping () -> Void,
        agentHealth: @escaping () -> Void,
        connection: @escaping () -> Void
    ) -> [UIBarButtonItem] {
        // Meatball menu: Find in History and Usage, a separator, then Agent Health, crons and connection.
        let more = UIBarButtonItem(
            image: UIImage(systemName: "ellipsis"),
            menu: UIMenu(children: [
                UIAction(title: "Find in History", image: UIImage(systemName: "clock.arrow.circlepath")) { _ in
                    findHistory()
                },
                UIAction(title: "Usage", image: UIImage(resource: .usage)) { _ in usage() },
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
        let newSessionItem = UIBarButtonItem(
            image: UIImage(systemName: "plus"),
            primaryAction: UIAction { _ in newSession() }
        )
        newSessionItem.accessibilityLabel = "New Session"
        // Right bar items run right to left.
        return [more, newSessionItem]
    }
}
