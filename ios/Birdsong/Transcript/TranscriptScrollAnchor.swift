import UIKit

/// The prompt or reply at the top of the transcript and how far into it the reader was.
struct TranscriptScrollAnchor {
    struct Row: Hashable {
        enum Kind: Hashable {
            case prompt
            case steer(Int)
            case reply
            case handoff
        }

        let turnId: String
        let kind: Kind

        var opensDetailsAtEnd: Bool {
            if case .reply = kind { return true }
            return false
        }

        static func bookmark(_ bookmark: MessageBookmark, in turn: RemoteTurn) -> Row? {
            let kind: Kind
            if turn.userEventId == bookmark.eventId {
                kind = .prompt
            } else if turn.assistantEventId == bookmark.eventId {
                kind = .reply
            } else if let index = turn.steerEventIds?.firstIndex(of: bookmark.eventId) {
                kind = .steer(index)
            } else {
                return nil
            }
            return Row(turnId: turn.id, kind: kind)
        }

        /// Prompt, then each steer, then the reply. An agent-started turn has no prompt; a Continue with divider is one row.
        static func rows(for turns: [RemoteTurn]) -> [Row] {
            turns.flatMap { turn in
                if turn.handoff == true { return [Row(turnId: turn.id, kind: .handoff)] }
                var rows: [Row] = []
                if turn.agentStarted != true {
                    rows.append(Row(turnId: turn.id, kind: .prompt))
                }
                for (index, text) in (turn.steers ?? []).enumerated() where !text.isEmpty {
                    rows.append(Row(turnId: turn.id, kind: .steer(index)))
                }
                rows.append(Row(turnId: turn.id, kind: .reply))
                return rows
            }
        }
    }

    let row: Row
    /// The newest message when the reader was last at the end.
    var seenMessage: String?
    private let offset: CGFloat
    private let height: CGFloat
    private let width: CGFloat

    /// The top edge of a row, for jumping straight to it.
    static func top(of row: Row) -> Self {
        Self(row: row, offset: 0, height: 0, width: 0)
    }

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
