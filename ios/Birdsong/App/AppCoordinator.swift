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
    private var pendingLink: URL?
    private var pendingSession: String?

    init(window: UIWindow) {
        self.window = window
    }

    func start() {
        push.onSession = { [weak self] id in self?.openSession(id) }
        if AIConsent.granted { resume() } else { showConsent() }
    }

    private func showConsent() {
        let notice = AIConsentViewController()
        notice.onAllow = { [weak self] in self?.resume() }
        notice.onDemo = { [weak self] in self?.showDemo() }
        window.rootViewController = UINavigationController(rootViewController: notice)
    }

    private func resume() {
        if let config = store.load() {
            showSessions(config)
            if let pendingLink { presentPairing(prefill: pendingLink.absoluteString) }
            else if let pendingSession { openSession(pendingSession) }
        } else {
            showPairing(prefill: pendingLink?.absoluteString)
        }
        pendingLink = nil
        pendingSession = nil
    }

    private func withdraw() {
        voice?.stop()
        voice = nil
        push.stop()
        client = nil
        window.rootViewController?.dismiss(animated: false)
        showConsent()
    }

    private func showDemo() {
        let demo = BirdsongClient(config: .demo)
        let list = SessionListViewController(client: demo, voice: VoiceController(client: demo, call: call)) { [weak self] in
            self?.window.rootViewController?.dismiss(animated: true)
        }
        let navigation = SessionNavigationController(client: demo, root: list)
        navigation.modalPresentationStyle = .fullScreen
        window.rootViewController?.present(navigation, animated: true)
    }

    func flushComposerDrafts() {
        client?.flushCachedComposerDrafts()
    }

    /// A tapped turn alert. Ignored until the phone is paired.
    func openNotification(_ notification: UNNotification) {
        push.open(notification)
    }

    private func openSession(_ id: String) {
        guard let list = sessionList() else {
            if !AIConsent.granted { pendingSession = id }
            return
        }
        list.dismiss(animated: false)
        list.reveal(sessionId: id)
    }

    private func sessionList() -> SessionListViewController? {
        let navigation = window.rootViewController as? UINavigationController
        return navigation?.viewControllers.first as? SessionListViewController
    }

    /// A tapped `birdsong://` link fills in the pairing form; the user still confirms it.
    func openPairingLink(_ url: URL) {
        window.rootViewController?.dismiss(animated: false)
        guard AIConsent.granted else {
            pendingLink = url
            return
        }
        guard store.load() != nil else { return showPairing(prefill: url.absoluteString) }
        presentPairing(prefill: url.absoluteString)
    }

    private func showSessions(_ config: ServerConfig) {
        voice?.stop()
        let next = BirdsongClient(config: config)
        let voice = VoiceController(client: next, call: call)
        self.voice = voice
        // Moving between one Mac's Tailscale and local network links must keep its alerts.
        if let previous = client, !previous.config.isSameMac(as: next.config) {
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
        pair.onRename = { [weak self] config in self?.didRename(config) }
        pair.onDelete = { [weak self] config in self?.store.delete(config) }
        pair.onDemo = { [weak self] in self?.showDemo() }
        pair.onWithdraw = { [weak self] in self?.withdraw() }
        window.rootViewController = UINavigationController(rootViewController: pair)
    }

    private func presentPairing(prefill: String?) {
        let pair = PairViewController(prefill: prefill ?? store.load()?.link, savedServers: store.loadAll()) { [weak self] config in
            self?.didPair(config)
        }
        pair.onRename = { [weak self] config in self?.didRename(config) }
        pair.onDelete = { [weak self] config in self?.store.delete(config) }
        pair.onWithdraw = { [weak self] in self?.withdraw() }
        pair.navigationItem.leftBarButtonItem = pair.dismissButton(.cancel)
        window.rootViewController?.present(UINavigationController(rootViewController: pair), animated: true)
    }

    private func didRename(_ config: ServerConfig) {
        store.rename(config)
        guard client?.config.baseURL == config.baseURL else { return }
        sessionList()?.navigationItem.title = config.displayName
    }

    private func didPair(_ config: ServerConfig) {
        store.save(config)
        window.rootViewController?.dismiss(animated: false)
        showSessions(config)
    }
}
