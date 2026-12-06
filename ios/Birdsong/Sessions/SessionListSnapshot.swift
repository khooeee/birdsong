import UIKit

enum SessionListSnapshot {
    enum Section: String {
        case pinned = "Pinned"
        case snoozed = "Snoozed"
        case recent = "Recent"
    }

    typealias Data = NSDiffableDataSourceSnapshot<Section, String>

    static func make(list: SessionList?, filter: String, changed: [String]) -> Data {
        func visibleIDs(_ sessions: [Session]) -> [String] {
            sessions.filter {
                $0.home == true || filter.isEmpty || $0.title.localizedCaseInsensitiveContains(filter)
            }.map(\.id)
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
}
