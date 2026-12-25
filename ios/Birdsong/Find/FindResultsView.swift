import UIKit

/// The Find in History matches, in a collapsible section per session.
final class FindResultsView: UICollectionView {
    private struct HitRow: Hashable {
        let id: String
        let hit: FindInSessionsHit
    }

    var onSelect: ((FindInSessionsHit) -> Void)?
    var onToggleGroup: ((String) -> Void)?
    private var results = FindInHistoryResults()
    private var query = ""
    private lazy var rows = makeDataSource()

    init() {
        var config = UICollectionLayoutListConfiguration(appearance: .insetGrouped)
        config.headerMode = .supplementary
        config.backgroundColor = .clear
        super.init(frame: .zero, collectionViewLayout: UICollectionViewCompositionalLayout.list(using: config))
        backgroundColor = .clear
        keyboardDismissMode = .onDrag
        delegate = self
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    func show(_ results: FindInHistoryResults, query: String) {
        // Session headers hold the time of their newest match, so other matches need new headers.
        let isSameMatches = results.groups == self.results.groups
        self.results = results
        self.query = query
        var snapshot = NSDiffableDataSourceSnapshot<String, HitRow>()
        for group in results.groups {
            snapshot.appendSections([group.sessionId])
            guard results.isOpen(group.sessionId) else { continue }
            let hits = group.hits.enumerated().map { index, hit in
                HitRow(id: "\(hit.sessionId):\(hit.eventId):\(index)", hit: hit)
            }
            snapshot.appendItems(hits, toSection: group.sessionId)
        }
        if isSameMatches { rows.apply(snapshot, animatingDifferences: false) } else { rows.applySnapshotUsingReloadData(snapshot) }
    }

    private func makeDataSource() -> UICollectionViewDiffableDataSource<String, HitRow> {
        let cell = CellRegistration<FindInHistoryCell, HitRow> { [weak self] cell, _, row in
            cell.configure(with: row.hit, query: self?.query ?? "")
        }
        let header = SupplementaryRegistration<UICollectionViewListCell>(
            elementKind: UICollectionView.elementKindSectionHeader
        ) { [weak self] view, _, indexPath in
            guard let self, results.groups.indices.contains(indexPath.section) else { return }
            configure(view, for: results.groups[indexPath.section])
        }
        let dataSource = UICollectionViewDiffableDataSource<String, HitRow>(collectionView: self) {
            collectionView, indexPath, row in
            collectionView.dequeueConfiguredReusableCell(using: cell, for: indexPath, item: row)
        }
        dataSource.supplementaryViewProvider = { collectionView, _, indexPath in
            collectionView.dequeueConfiguredReusableSupplementary(using: header, for: indexPath)
        }
        return dataSource
    }

    private func configure(_ header: UICollectionViewListCell, for group: FindHitGroup) {
        let isOpen = results.isOpen(group.sessionId)
        var content = header.defaultContentConfiguration()
        content.text = group.title
        content.textProperties.numberOfLines = 2
        content.textProperties.font = .preferredFont(forTextStyle: .headline)
        content.image = UIImage(systemName: isOpen ? "chevron.down" : "chevron.right")
        content.imageProperties.tintColor = .secondaryLabel
        if !isOpen, let first = group.hits.first {
            let date = Date(timeIntervalSince1970: first.at / 1000)
            let isToday = Calendar.current.isDateInToday(date)
            content.secondaryText = date.formatted(date: isToday ? .omitted : .abbreviated, time: .shortened)
            content.secondaryTextProperties.color = .secondaryLabel
        }
        header.contentConfiguration = content
        header.gestureRecognizers?.forEach(header.removeGestureRecognizer)
        let tap = HeaderTapGesture(target: self, action: #selector(handleHeaderTap(_:)))
        tap.sessionId = group.sessionId
        header.addGestureRecognizer(tap)
    }

    @objc private func handleHeaderTap(_ sender: HeaderTapGesture) {
        if let sessionId = sender.sessionId { onToggleGroup?(sessionId) }
    }
}

private final class HeaderTapGesture: UITapGestureRecognizer {
    var sessionId: String?
}

extension FindResultsView: UICollectionViewDelegate {
    func collectionView(_ collectionView: UICollectionView, didSelectItemAt indexPath: IndexPath) {
        collectionView.deselectItem(at: indexPath, animated: true)
        if let row = rows.itemIdentifier(for: indexPath) { onSelect?(row.hit) }
    }
}
