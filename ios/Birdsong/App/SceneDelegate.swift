import UIKit

final class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?
    private var coordinator: AppCoordinator?

    func scene(
        _ scene: UIScene,
        willConnectTo session: UISceneSession,
        options connectionOptions: UIScene.ConnectionOptions
    ) {
        guard let windowScene = scene as? UIWindowScene else { return }
        let window = UIWindow(windowScene: windowScene)
        let coordinator = AppCoordinator(window: window)
        self.window = window
        self.coordinator = coordinator
        coordinator.start()
        window.tintColor = UIColor(resource: .accent)
        window.makeKeyAndVisible()
        if let url = connectionOptions.urlContexts.first?.url { coordinator.openPairingLink(url) }
        if let notification = connectionOptions.notificationResponse?.notification {
            coordinator.openNotification(notification)
        }
    }

    func sceneWillResignActive(_ scene: UIScene) {
        coordinator?.flushComposerDrafts()
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        if let url = URLContexts.first?.url { coordinator?.openPairingLink(url) }
    }
}
