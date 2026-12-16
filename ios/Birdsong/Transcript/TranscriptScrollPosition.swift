import UIKit

/// Follows live output or keeps the reader's place across transcript updates and visits.
@MainActor
final class TranscriptScrollPosition {
    typealias DataSource = UICollectionViewDiffableDataSource<Int, TranscriptScrollAnchor.Row>

    private(set) var followsEnd: Bool
    private var anchor: TranscriptScrollAnchor?
    private var targetHit: FindInSessionsHit?
    /// The newest message when the reader was last at the end; a different one now means something arrived since.
    private var seenMessage: String?
    private let saveAnchor: (TranscriptScrollAnchor?) -> Void

    init(anchor: TranscriptScrollAnchor?, targetHit: FindInSessionsHit?, saveAnchor: @escaping (TranscriptScrollAnchor?) -> Void) {
        self.anchor = targetHit == nil ? anchor : nil
        self.targetHit = targetHit
        seenMessage = anchor?.seenMessage
        self.saveAnchor = saveAnchor
        followsEnd = anchor == nil && targetHit == nil
    }

    func followEnd() {
        anchor = nil
        followsEnd = true
    }

    func didScroll(_ list: UICollectionView) {
        anchor = nil
        followsEnd = list.isNearEnd
    }

    func save(in list: UICollectionView, dataSource: DataSource) {
        guard anchor == nil else { return }
        if followsEnd {
            saveAnchor(nil)
        } else if var current = TranscriptScrollAnchor.capture(in: list, rowAt: dataSource.itemIdentifier(for:)) {
            current.seenMessage = seenMessage
            saveAnchor(current)
        }
    }

    func layout(_ list: UICollectionView) {
        if followsEnd { list.scrollToFeedEnd() }
    }

    func jumpToEnd(of list: UICollectionView) {
        // A flick still coasting would carry the list away again.
        list.stopScrollingAndZooming()
        followEnd()
        layout(list)
    }

    /// Whether a message arrived since the reader left the end. `newest` is the transcript's `newestMessageKey`.
    func hasNewMessage(newest: String?) -> Bool {
        if followsEnd || seenMessage == nil { seenMessage = newest }
        return seenMessage != newest
    }

    func prepareBookmarkJump() {
        anchor = nil
        targetHit = nil
        followsEnd = false
    }

    func showBookmark(_ row: TranscriptScrollAnchor.Row, in list: UICollectionView, dataSource: DataSource) -> Bool {
        guard let indexPath = dataSource.indexPath(for: row) else { return false }
        prepareBookmarkJump()
        list.scrollToItem(at: indexPath, at: .centeredVertically, animated: false)
        list.layoutIfNeeded()
        if let cell = list.cellForItem(at: indexPath) {
            let highlight = UIView(frame: cell.bounds)
            highlight.autoresizingMask = [.flexibleWidth, .flexibleHeight]
            highlight.backgroundColor = UIColor(resource: .accent).withAlphaComponent(0.18)
            highlight.isUserInteractionEnabled = false
            highlight.accessibilityElementsHidden = true
            cell.addSubview(highlight)
            UIView.animate(withDuration: 0.45, delay: 0.45, animations: { highlight.alpha = 0 }) { _ in
                highlight.removeFromSuperview()
            }
        }
        return true
    }

    func update(in list: UICollectionView, dataSource: DataSource, canRestore: Bool, openDetails: (String) -> Void) {
        if canRestore {
            if let hit = targetHit {
                targetHit = nil
                scroll(to: hit, in: list, dataSource: dataSource, openDetails: openDetails)
            }
            if let saved = anchor {
                anchor = nil
                if let indexPath = dataSource.indexPath(for: saved.row) {
                    saved.restore(in: list, at: indexPath)
                } else {
                    followsEnd = true
                }
            }
        }
        layout(list)
    }

    private func scroll(to hit: FindInSessionsHit, in list: UICollectionView, dataSource: DataSource, openDetails: (String) -> Void) {
        let items = dataSource.snapshot().itemIdentifiers
        let kind: TranscriptScrollAnchor.Row.Kind = hit.role == "user" ? .prompt : .reply
        let target = items.first { $0.turnId == hit.turnId && $0.kind == kind }
            ?? items.first { $0.turnId == hit.turnId }
        guard let target, let indexPath = dataSource.indexPath(for: target) else {
            followsEnd = true
            return
        }
        list.scrollToItem(at: indexPath, at: .centeredVertically, animated: false)
        if hit.role != "user", hit.role != "assistant" { openDetails(hit.turnId) }
    }
}
