import SwiftUI
import UserNotifications
import WatchKit

@main
struct BirdsongWatchApp: App {
    @WKApplicationDelegateAdaptor(WatchAppDelegate.self) private var delegate

    var body: some Scene {
        WindowGroup {
            WatchSessionList(phone: .shared)
        }
    }
}

@MainActor
private final class WatchAppDelegate: NSObject, WKApplicationDelegate, UNUserNotificationCenterDelegate {
    func applicationDidFinishLaunching() {
        UNUserNotificationCenter.current().delegate = self
        WatchPhoneConnection.shared.start()
    }

    nonisolated func userNotificationCenter(
        _ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse
    ) async {
        guard let id = response.notification.request.content.userInfo["sessionId"] as? String,
              !id.isEmpty else { return }
        await MainActor.run {
            WatchPhoneConnection.shared.openedSession = .init(id: id, server: nil)
            WatchPhoneConnection.shared.replyRevision += 1
        }
    }

    nonisolated func userNotificationCenter(
        _ center: UNUserNotificationCenter, willPresent notification: UNNotification,
        withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void
    ) {
        Task { @MainActor in WatchPhoneConnection.shared.replyRevision += 1 }
        completionHandler([.banner, .list, .sound])
    }
}
