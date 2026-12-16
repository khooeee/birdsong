import UIKit

/// Helpers for bottom-anchored feeds (transcript, turn details) that follow new rows as they arrive.
extension UICollectionView {
    /// Full-width plain list on the warm canvas, without separators.
    static func plainFeedLayout() -> UICollectionViewLayout {
        var config = UICollectionLayoutListConfiguration(appearance: .plain)
        config.showsSeparators = false
        config.backgroundColor = UIColor(resource: .canvas)
        return UICollectionViewCompositionalLayout.list(using: config)
    }

    /// Offset that shows the last row above the bottom inset, or the top when content is short.
    var endContentOffsetY: CGFloat {
        let inset = adjustedContentInset
        return max(-inset.top, contentSize.height - bounds.height + inset.bottom)
    }

    /// Self-sizing rows settle after the first jump, so lay out and jump once more.
    func scrollToFeedEnd() {
        layoutIfNeeded()
        guard abs(contentOffset.y - endContentOffsetY) > 0.5 else { return }
        contentOffset.y = endContentOffsetY
        layoutIfNeeded()
        contentOffset.y = endContentOffsetY
    }

    /// True when the bottom of the content is within 40 points of view.
    var isNearEnd: Bool {
        contentOffset.y + bounds.height - adjustedContentInset.bottom >= contentSize.height - 40
    }

    /// True when scrolled more than one screen above the end.
    var isFarFromEnd: Bool {
        endContentOffsetY - contentOffset.y > bounds.height
    }
}
