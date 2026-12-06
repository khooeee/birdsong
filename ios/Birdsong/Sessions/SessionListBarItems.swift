import UIKit

/// The rail's bar buttons, laid out right to left: More (a pull-down menu), Usage, New Session.
@MainActor
enum SessionListBarItems {
    static func make(
        newSession: @escaping () -> Void,
        usage: @escaping () -> Void,
        findHistory: @escaping () -> Void,
        reminders: @escaping () -> Void,
        crons: @escaping () -> Void,
        agentHealth: @escaping () -> Void,
        connection: @escaping () -> Void
    ) -> [UIBarButtonItem] {
        // Meatball menu: Find in History, a separator, then Agent Health, schedules and connection.
        let more = UIBarButtonItem(
            image: UIImage(systemName: "ellipsis"),
            menu: UIMenu(children: [
                UIAction(title: "Find in History", image: UIImage(systemName: "clock.arrow.circlepath")) { _ in
                    findHistory()
                },
                UIMenu(options: .displayInline, children: [
                    UIAction(title: "Agent Health", image: UIImage(systemName: "stethoscope")) { _ in agentHealth() },
                    UIAction(title: "Reminders", image: UIImage(systemName: "bell")) { _ in reminders() },
                    UIAction(title: "CRONs", image: UIImage(systemName: "clock")) { _ in crons() },
                    UIAction(title: "Connection", image: UIImage(systemName: "antenna.radiowaves.left.and.right")) { _ in
                        connection()
                    },
                ]),
            ])
        )
        more.accessibilityLabel = "More"
        let newSessionItem = UIBarButtonItem(systemItem: .add, primaryAction: UIAction { _ in newSession() })
        newSessionItem.accessibilityLabel = "New session"
        let usageItem = UIBarButtonItem(image: UIImage(resource: .usage), primaryAction: UIAction { _ in usage() })
        usageItem.accessibilityLabel = "Usage"
        return [more, usageItem, newSessionItem]
    }
}
