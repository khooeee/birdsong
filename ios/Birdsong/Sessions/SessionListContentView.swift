import UIKit

final class SessionListContentView: UIView {
    let searchBar = UISearchBar()
    let tagFilterButton = TagFilterButton()
    let unreadOnlyButton = UIButton.unreadOnlyToggle()
    let emptyState = UIContentUnavailableView(configuration: .loading())
    let collectionView: UICollectionView

    init() {
        var config = UICollectionLayoutListConfiguration(appearance: .insetGrouped)
        config.headerMode = .supplementary
        config.backgroundColor = .clear
        collectionView = UICollectionView(frame: .zero, collectionViewLayout: UICollectionViewCompositionalLayout.list(using: config))
        super.init(frame: .zero)

        backgroundColor = UIColor(resource: .canvas)
        searchBar.placeholder = "Filter sessions"
        searchBar.searchBarStyle = .minimal
        searchBar.returnKeyType = .done
        searchBar.searchTextField.clearButtonMode = .always

        collectionView.backgroundColor = .clear
        collectionView.keyboardDismissMode = .onDrag
        // The clear list sits over the empty state so pull-to-refresh works there too.
        collectionView.alwaysBounceVertical = true

        let filterButtons = UIStackView(arrangedSubviews: [tagFilterButton, unreadOnlyButton])
        for subview in [searchBar, filterButtons, emptyState, collectionView] {
            subview.translatesAutoresizingMaskIntoConstraints = false
            addSubview(subview)
        }
        keyboardLayoutGuide.usesBottomSafeArea = false
        NSLayoutConstraint.activate([
            searchBar.topAnchor.constraint(equalTo: safeAreaLayoutGuide.topAnchor),
            searchBar.leadingAnchor.constraint(equalTo: safeAreaLayoutGuide.leadingAnchor, constant: 8),
            searchBar.trailingAnchor.constraint(equalTo: filterButtons.leadingAnchor),
            filterButtons.centerYAnchor.constraint(equalTo: searchBar.centerYAnchor),
            filterButtons.trailingAnchor.constraint(equalTo: safeAreaLayoutGuide.trailingAnchor, constant: -12),
            collectionView.topAnchor.constraint(equalTo: searchBar.bottomAnchor),
            collectionView.leadingAnchor.constraint(equalTo: leadingAnchor),
            collectionView.trailingAnchor.constraint(equalTo: trailingAnchor),
            collectionView.bottomAnchor.constraint(equalTo: keyboardLayoutGuide.topAnchor),
        ] + emptyState.edgeConstraints(to: collectionView))
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }
}
