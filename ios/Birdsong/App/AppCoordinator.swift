import UIKit
import UserNotifications

/// Chooses the root screen: pairing until a link works, then the session list.
@MainActor
final class AppCoordinator {
    private let window: UIWindow
    private let store = PairingStore()
    private let push = PushRegistration()
    /// The app's one CallKit provider, shared by each pairing's voice.
    private let call = VoiceCall()
    /// One per pairing: voice is on one session at a time, so every session's mic shares it.
    private var voice: VoiceController?
    private var client: BirdsongClient?

    init(window: UIWindow) {
        self.window = window
    }

    func start() {
        push.onSession = { [weak self] id in self?.openSession(id) }
        if let config = store.load() { showSessions(config) } else { showPairing(prefill: nil) }
    }

    func flushComposerDrafts() {
        client?.flushCachedComposerDrafts()
    }

    /// A tapped turn alert. Ignored until the phone is paired.
    func openNotification(_ notification: UNNotification) {
        push.open(notification)
    }

    private func openSession(_ id: String) {
        guard store.load() != nil, let list = sessionList() else { return }
        list.dismiss(animated: false)
        list.reveal(sessionId: id)
    }

    private func sessionList() -> SessionListViewController? {
        let navigation = window.rootViewController as? UINavigationController
        return navigation?.viewControllers.first as? SessionListViewController
    }

    /// A tapped Live Activity is `birdsong://session/<id>`; every other link is a pairing link.
    func openLink(_ url: URL) {
        if url.host == "session" {
            let id = url.path.trimmingCharacters(in: CharacterSet(charactersIn: "/"))
            if !id.isEmpty { return openSession(id) }
        }
        openPairingLink(url)
    }

    /// A tapped `birdsong://` link fills in the pairing form; the user still confirms it.
    func openPairingLink(_ url: URL) {
        window.rootViewController?.dismiss(animated: false)
        guard store.load() != nil else { return showPairing(prefill: url.absoluteString) }
        presentPairing(prefill: url.absoluteString)
    }

    private func showSessions(_ config: ServerConfig) {
        voice?.stop()
        let next = BirdsongClient(config: config)
        let voice = VoiceController(client: next, call: call)
        self.voice = voice
        // Compare servers, not link text: two links to one Mac can differ in spelling but not in server.
        if let previous = client, previous.config.baseURL != next.config.baseURL {
            push.unregister(old: previous)
        }
        client = next
        push.start(client: next)
        let list = SessionListViewController(client: next, voice: voice) { [weak self] in
            self?.presentPairing(prefill: nil)
        }
        window.rootViewController = SessionNavigationController(client: next, root: list)
    }

    private func showPairing(prefill: String?) {
        let pair = PairViewController(prefill: prefill, savedServers: store.loadAll()) { [weak self] config in
            self?.didPair(config)
        }
        window.rootViewController = UINavigationController(rootViewController: pair)
    }

    private func presentPairing(prefill: String?) {
        let pair = PairViewController(prefill: prefill ?? store.load()?.link, savedServers: store.loadAll()) { [weak self] config in
            self?.didPair(config)
        }
        pair.navigationItem.leftBarButtonItem = pair.dismissButton(.cancel)
        window.rootViewController?.present(UINavigationController(rootViewController: pair), animated: true)
    }

    private func didPair(_ config: ServerConfig) {
        store.save(config)
        window.rootViewController?.dismiss(animated: false)
        showSessions(config)
    }
}
