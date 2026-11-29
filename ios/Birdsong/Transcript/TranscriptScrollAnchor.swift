import UIKit

/// The prompt or reply at the top of the transcript and how far into it the reader was.
struct TranscriptScrollAnchor {
    struct Row: Hashable {
        let turnId: String
        let isReply: Bool
    }

    let row: Row
    private let offset: CGFloat
    private let height: CGFloat
    private let width: CGFloat

    @MainActor
    static func capture(in list: UICollectionView, rowAt: (IndexPath) -> Row?) -> Self? {
        let top = list.contentOffset.y + list.adjustedContentInset.top
        let bottom = list.contentOffset.y + list.bounds.height - list.adjustedContentInset.bottom
        guard let first = list.indexPathsForVisibleItems
            .compactMap({ list.layoutAttributesForItem(at: $0) })
            .filter({ $0.frame.maxY > top && $0.frame.minY < bottom })
            .min(by: { $0.frame.minY < $1.frame.minY }),
            let row = rowAt(first.indexPath)
        else { return nil }
        return Self(row: row, offset: top - first.frame.minY, height: first.frame.height, width: list.bounds.width)
    }

    @MainActor
    func restore(in list: UICollectionView, at indexPath: IndexPath) {
        // Bring the cell into view first so its self-sizing layout can measure the message.
        list.scrollToItem(at: indexPath, at: .top, animated: false)
        list.layoutIfNeeded()
        guard let frame = list.layoutAttributesForItem(at: indexPath)?.frame else { return }
        let inset = list.adjustedContentInset.top
        let distance = width == list.bounds.width || height == 0 ? offset : offset / height * frame.height
        let top = frame.minY + min(distance, max(0, frame.height - 1)) - inset
        list.contentOffset.y = min(max(-inset, top), list.endContentOffsetY)
    }
}
