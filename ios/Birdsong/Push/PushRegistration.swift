import UIKit
import UserNotifications

/// Asks for alerts and the badge, registers this phone with the desktop, and opens the session a tap names.
@MainActor
final class PushRegistration: NSObject, UNUserNotificationCenterDelegate {
    static weak var current: PushRegistration?

    var onSession: ((String) -> Void)?

    private var client: BirdsongClient?
    private var postedToken: String?
    /// Last APNs token; reused when switching Macs because the system may not call back again.
    private var deviceToken: String?

    override init() {
        super.init()
        Self.current = self
    }

    func start(client: BirdsongClient) {
        self.client = client
        postedToken = nil
        UNUserNotificationCenter.current().delegate = self
        Task {
            await request()
            if let token = deviceToken { post(token) }
        }
    }

    func stop() {
        if let client { unregister(old: client) }
        client = nil
        deviceToken = nil
        postedToken = nil
        UIApplication.shared.unregisterForRemoteNotifications()
    }

    /// Stops alerts from a Mac this phone no longer pairs with. Best effort.
    func unregister(old: BirdsongClient) {
        guard let token = deviceToken, let topic = Bundle.main.bundleIdentifier else { return }
        Task {
            try? await old.unregisterDevice(token: token, sandbox: PushEnvironment.isSandbox, topic: topic)
        }
    }

    func tokenArrived(_ token: String) {
        deviceToken = token
        post(token)
    }

    private func post(_ token: String) {
        guard let client, token != postedToken else { return }
        postedToken = token
        Task {
            do {
                guard let topic = Bundle.main.bundleIdentifier else {
                    postedToken = nil
                    return
                }
                try await client.registerDevice(token: token, sandbox: PushEnvironment.isSandbox, topic: topic)
            } catch {
                postedToken = nil
            }
        }
    }

    func open(_ notification: UNNotification) {
        guard let id = notification.request.content.userInfo["sessionId"] as? String, !id.isEmpty else { return }
        onSession?(id)
    }

    /// A finished turn is already on screen, so a foreground push only sets the badge. A failed cron is the alert.
    nonisolated func userNotificationCenter(
        _ center: UNUserNotificationCenter,
        willPresent notification: UNNotification,
        withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void
    ) {
        let kind = notification.request.content.userInfo["kind"] as? String
        let alerts = kind == "cron"
        completionHandler(alerts ? [.banner, .list, .sound, .badge] : [.badge])
    }

    nonisolated func userNotificationCenter(
        _ center: UNUserNotificationCenter,
        didReceive response: UNNotificationResponse,
        withCompletionHandler completionHandler: @escaping () -> Void
    ) {
        let id = response.notification.request.content.userInfo["sessionId"] as? String
        MainActor.assumeIsolated {
            if let id, !id.isEmpty { self.onSession?(id) }
        }
        completionHandler()
    }

    /// Asks every launch, which prompts only once: an install that allowed alerts before badges existed gains the badge.
    private func request() async {
        let center = UNUserNotificationCenter.current()
        let granted = (try? await center.requestAuthorization(options: [.alert, .sound, .badge])) ?? false
        guard granted, client != nil else { return }
        UIApplication.shared.registerForRemoteNotifications()
    }
}
