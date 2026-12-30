import UIKit

/// Start Fresh, in Home's long-press menu: replaces the Home chat with an empty one and opens it.
/// While Home is working, asks before it stops the turn, with the desktop's words.
@MainActor
final class StartFreshHomeAction {
    private let client: BirdsongClient
    private let onStarted: (Session) -> Void
    private let onFailed: (_ title: String, _ message: String) -> Void
    private let present: (UIAlertController) -> Void

    init(
        client: BirdsongClient,
        onStarted: @escaping (Session) -> Void,
        onFailed: @escaping (_ title: String, _ message: String) -> Void,
        present: @escaping (UIAlertController) -> Void
    ) {
        self.client = client
        self.onStarted = onStarted
        self.onFailed = onFailed
        self.present = present
    }

    func menuItem() -> UIAction {
        UIAction(title: "Start Fresh", image: UIImage(systemName: "square.and.pencil")) { [weak self] _ in
            self?.start(stop: false)
        }
    }

    private func start(stop: Bool) {
        Task {
            let title = "Couldn't start fresh"
            do {
                let home = try await client.startFreshHome(stop: stop)
                if home.status == .error {
                    onFailed(title, home.error ?? "The new Home chat failed to start.")
                } else {
                    onStarted(home)
                }
            } catch let error as ServerError where error.status == 409 && !stop {
                confirmStop()
            } catch {
                onFailed(title, error.localizedDescription)
            }
        }
    }

    private func confirmStop() {
        let alert = UIAlertController(
            title: "Home is working.",
            message: "This stops its turn and starts a new Home chat. Find in History still has the old one.",
            preferredStyle: .alert
        )
        alert.addAction(UIAlertAction(title: "Cancel", style: .cancel))
        alert.addAction(UIAlertAction(title: "Start Fresh", style: .destructive) { [weak self] _ in
            self?.start(stop: true)
        })
        present(alert)
    }
}
