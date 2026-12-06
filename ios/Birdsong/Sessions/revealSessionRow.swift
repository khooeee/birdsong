import UIKit

extension UICollectionView {
    /// Scrolls just far enough to reveal a session row once it is in the collection view.
    @discardableResult
    func revealSessionRow(at indexPath: IndexPath?, animated: Bool) -> Bool {
        guard let indexPath else { return false }
        layoutIfNeeded()
        guard let frame = layoutAttributesForItem(at: indexPath)?.frame else { return false }
        scrollRectToVisible(frame, animated: animated)
        return true
    }
}
