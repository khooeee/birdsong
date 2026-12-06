import UIKit

/// The current session's shared bookmarks and its header and message actions.
@MainActor
final class TranscriptBookmarks {
    private let client: BirdsongClient
    private let sessionId: String
    private var snapshot: SessionBookmarkSnapshot?
    private weak var list: SessionBookmarksViewController?
    weak var presenter: UIViewController?
    var onJump: ((MessageBookmark) -> Void)?

    init(client: BirdsongClient, sessionId: String) {
        self.client = client
        self.sessionId = sessionId
    }

    lazy var header: UIBarButtonItem = {
        let button = UIBarButtonItem(image: UIImage(systemName: "bookmark"), primaryAction: UIAction { [weak self] _ in
            self?.open()
        })
        button.accessibilityLabel = "Bookmarks"
        return button
    }()

    func receive(_ next: SessionBookmarkSnapshot) {
        guard next.revision > (snapshot?.revision ?? -1) else { return }
        snapshot = next
        header.image = UIImage(systemName: next.bookmarks.isEmpty ? "bookmark" : "bookmark.fill")
        list?.update(next.bookmarks)
    }

    func action(turn: RemoteTurn, kind: TranscriptScrollAnchor.Row.Kind) -> UIAction? {
        guard let snapshot, let eventId = TurnCellConfigurator.bookmarkEventId(turn, kind: kind) else { return nil }
        let saved = snapshot.bookmarks.contains { $0.turnId == turn.id && $0.eventId == eventId }
        return UIAction(
            title: saved ? "Remove Bookmark" : "Bookmark Message",
            image: UIImage(systemName: saved ? "bookmark.slash" : "bookmark")
        ) { [weak self] _ in
            self?.set(turnId: turn.id, eventId: eventId, saved: !saved)
        }
    }

    func showList(unavailable: MessageBookmark? = nil) {
        let list = SessionBookmarksViewController(bookmarks: snapshot?.bookmarks ?? [], unavailable: unavailable)
        list.onJump = { [weak self] bookmark in self?.onJump?(bookmark) }
        list.onRemove = { [weak self] bookmark in
            self?.set(turnId: bookmark.turnId, eventId: bookmark.eventId, saved: false)
        }
        self.list = list
        presenter?.present(UINavigationController(rootViewController: list), animated: true)
    }

    private func open() {
        Task {
            do {
                if snapshot == nil { receive(try await client.readBookmarks(sessionId: sessionId)) }
                if let bookmarks = snapshot?.bookmarks, bookmarks.count == 1, let only = bookmarks.first {
                    onJump?(only)
                } else {
                    showList()
                }
            } catch {
                presenter?.showAlert(title: "Couldn't load bookmarks", message: error.localizedDescription)
            }
        }
    }

    private func set(turnId: String, eventId: String, saved: Bool) {
        Task {
            do {
                receive(try await client.setBookmark(sessionId: sessionId, turnId: turnId, eventId: eventId, saved: saved))
            } catch {
                (list ?? presenter)?.showAlert(title: "Couldn't update bookmark", message: error.localizedDescription)
            }
        }
    }
}
