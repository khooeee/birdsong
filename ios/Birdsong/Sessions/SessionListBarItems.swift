import UIKit

/// The rail's bar buttons, laid out right to left: Settings (a pull-down menu), Usage, Find in History, New Session.
@MainActor
enum SessionListBarItems {
    static func make(
        newSession: @escaping () -> Void,
        usage: @escaping () -> Void,
        findHistory: @escaping () -> Void,
        reminders: @escaping () -> Void,
        crons: @escaping () -> Void,
        connection: @escaping () -> Void
    ) -> [UIBarButtonItem] {
        // Pull-down menu: schedules and connection live here instead of on the bar.
        let settings = UIBarButtonItem(
            image: UIImage(systemName: "gearshape"),
            menu: UIMenu(children: [
                UIAction(title: "Reminders", image: UIImage(systemName: "bell")) { _ in reminders() },
                UIAction(title: "CRONs", image: UIImage(systemName: "clock")) { _ in crons() },
                UIAction(title: "Connection", image: UIImage(systemName: "antenna.radiowaves.left.and.right")) { _ in
                    connection()
                },
            ])
        )
        settings.accessibilityLabel = "Settings"
        let newSessionItem = UIBarButtonItem(systemItem: .add, primaryAction: UIAction { _ in newSession() })
        newSessionItem.accessibilityLabel = "New session"
        let usageItem = UIBarButtonItem(image: UIImage(resource: .usage), primaryAction: UIAction { _ in usage() })
        usageItem.accessibilityLabel = "Usage"
        let findHistoryItem = UIBarButtonItem(
            image: UIImage(systemName: "doc.text.magnifyingglass"),
            primaryAction: UIAction { _ in findHistory() }
        )
        findHistoryItem.accessibilityLabel = "Find in History"
        return [settings, usageItem, findHistoryItem, newSessionItem]
    }
}
