import UIKit

/// The rail's right-side actions: New Session and the meatball menu.
@MainActor
enum SessionListBarItems {
    /// Also returns the New Session item, so its enabled state can follow the connection.
    static func rightItems(
        demo: Bool,
        newSession: @escaping () -> Void,
        usage: @escaping () -> Void,
        findHistory: @escaping () -> Void,
        agentHealth: @escaping () -> Void,
        connection: @escaping () -> Void,
        snoozeGroups: @escaping () -> [String],
        wakeGroup: @escaping (String) async throws -> Void,
        wakeError: @escaping (Error) -> Void
    ) -> (items: [UIBarButtonItem], newSession: UIBarButtonItem) {
        let more = UIBarButtonItem(
            image: UIImage(systemName: "ellipsis"),
            menu: UIMenu(children: [
                UIDeferredMenuElement.uncached { completion in
                    let groups = snoozeGroups()
                    let bell = UIImage(systemName: "bell")
                    let actions = groups.map { group in
                        UIAction(
                            title: groups.count == 1 ? "Wake snoozed group" : group,
                            image: groups.count == 1 ? bell : nil
                        ) { _ in
                            Task {
                                do { try await wakeGroup(group) }
                                catch { wakeError(error) }
                            }
                        }
                    }
                    if groups.count > 1 {
                        completion([UIMenu(title: "Wake snoozed groups", image: bell, children: actions)])
                    } else {
                        completion(actions)
                    }
                },
                UIAction(title: "Find in History", image: UIImage(systemName: "clock.arrow.circlepath")) { _ in
                    findHistory()
                },
                UIAction(title: "Usage", image: UIImage(resource: .usage)) { _ in usage() },
                UIMenu(options: .displayInline, children: [
                    UIAction(title: "Agent Health", image: UIImage(systemName: "stethoscope")) { _ in agentHealth() },
                    UIAction(title: "Connect to Desktop", image: UIImage(systemName: "antenna.radiowaves.left.and.right")) { _ in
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
        if demo {
            let exit = UIBarButtonItem(title: "Exit Demo", primaryAction: UIAction { _ in connection() })
            return ([exit, newSessionItem], newSessionItem)
        }
        return ([more, newSessionItem], newSessionItem)
    }
}
