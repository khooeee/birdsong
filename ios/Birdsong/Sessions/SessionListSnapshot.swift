import UIKit

enum SessionListSnapshot {
    enum Section: String {
        case pinned = "Pinned"
        case snoozed = "Snoozed"
        case recent = "Recent"
    }

    typealias Data = NSDiffableDataSourceSnapshot<Section, String>

    static func make(list: SessionList?, filter: SessionListFilter, changed: [String]) -> Data {
        func visibleIDs(_ sessions: [Session]) -> [String] {
            sessions.filter(filter.shows).map(\.id)
        }

        var snapshot = Data()
        let pinned = visibleIDs(list?.pinned ?? [])
        if !pinned.isEmpty {
            snapshot.appendSections([.pinned])
            snapshot.appendItems(pinned, toSection: .pinned)
        }
        let unpinned = list?.unpinned ?? []
        let snoozed = visibleIDs(unpinned.filter(\.isSnoozed))
        if !snoozed.isEmpty {
            snapshot.appendSections([.snoozed])
            snapshot.appendItems(snoozed, toSection: .snoozed)
        }
        snapshot.appendSections([.recent])
        snapshot.appendItems(visibleIDs(unpinned.filter { !$0.isSnoozed }), toSection: .recent)
        let reconfigured = changed.filter { snapshot.indexOfItem($0) != nil }
        snapshot.reconfigureItems(reconfigured)
        return snapshot
    }

    static func isUnchanged(_ snapshot: Data, from previous: Data) -> Bool {
        snapshot.reconfiguredItemIdentifiers.isEmpty
            && snapshot.sectionIdentifiers == previous.sectionIdentifiers
            && snapshot.sectionIdentifiers.allSatisfy {
                snapshot.itemIdentifiers(inSection: $0) == previous.itemIdentifiers(inSection: $0)
            }
    }

    /// Whether a pinned row moves to another section.
    static func unpinsRow(_ snapshot: Data, from previous: Data) -> Bool {
        let pinned = Set(previous.sectionIdentifiers.contains(.pinned) ? previous.itemIdentifiers(inSection: .pinned) : [])
        return snapshot.sectionIdentifiers.contains { section in
            section != .pinned && !pinned.isDisjoint(with: snapshot.itemIdentifiers(inSection: section))
        }
    }
}
