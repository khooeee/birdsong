import UIKit

/// The rail's cells and section headers. `row` gives the row for an id, or nil while the session is unknown.
@MainActor
enum SessionListDataSource {
    typealias Source = UICollectionViewDiffableDataSource<SessionListSnapshot.Section, String>

    static func make(collectionView: UICollectionView, row: @escaping (String) -> SessionRow?) -> Source {
        let cell = UICollectionView.CellRegistration<SessionCell, String> { cell, _, id in
            if let row = row(id) { cell.configure(with: row) }
        }
        let dataSource = Source(collectionView: collectionView) { collectionView, indexPath, id in
            collectionView.dequeueConfiguredReusableCell(using: cell, for: indexPath, item: id)
        }
        let header = UICollectionView.SupplementaryRegistration<UICollectionViewListCell>(
            elementKind: UICollectionView.elementKindSectionHeader
        ) { [weak dataSource] view, _, indexPath in
            var content = UIListContentConfiguration.header()
            content.text = dataSource?.sectionIdentifier(for: indexPath.section)?.rawValue
            view.contentConfiguration = content
        }
        dataSource.supplementaryViewProvider = { collectionView, _, indexPath in
            collectionView.dequeueConfiguredReusableSupplementary(using: header, for: indexPath)
        }
        return dataSource
    }
}
