import UIKit

enum SessionListSnapshot {
    enum Section: Hashable {
        case pinned, recent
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
        snapshot.appendSections([.recent])
        snapshot.appendItems(visibleIDs(list?.unpinned ?? []), toSection: .recent)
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
