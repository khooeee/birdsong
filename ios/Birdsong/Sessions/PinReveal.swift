import UIKit

/// A row the user just pinned or unpinned from its long-press menu, waiting for the rail to show it in its new section.
struct PinReveal {
    let sessionId: String
    let pinned: Bool

    /// Whether `list` has the row in its new section yet.
    func landed(in list: SessionList) -> Bool {
        (pinned ? list.pinned : list.unpinned).contains { $0.id == sessionId }
    }

    /// Scrolls the row's new place into view, only as far as needed. No-op when search hides it.
    @MainActor
    func scroll(_ collectionView: UICollectionView, to indexPath: IndexPath?) {
        guard let indexPath, let frame = collectionView.layoutAttributesForItem(at: indexPath)?.frame else { return }
        collectionView.scrollRectToVisible(frame, animated: true)
    }
}
