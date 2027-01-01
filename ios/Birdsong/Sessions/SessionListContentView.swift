import UIKit

/// The rail's layout: the load meter, the filter row, then the list over its empty state.
final class SessionListContentView: UIView {
    var onSearch: ((String) -> Void)?
    let loadButton = SystemLoadButton()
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
        searchBar.delegate = self

        collectionView.backgroundColor = .clear
        collectionView.keyboardDismissMode = .onDrag
        // The clear list sits over the empty state so pull-to-refresh works there too.
        collectionView.alwaysBounceVertical = true

        let filterButtons = UIStackView(arrangedSubviews: [tagFilterButton, unreadOnlyButton])
        let filterRow = UIStackView(arrangedSubviews: [searchBar, filterButtons])
        filterRow.alignment = .center
        filterButtons.setContentHuggingPriority(.required, for: .horizontal)
        // The empty state pulls the list down to its own height, even while hidden. At the default priority the meter
        // ties with it and can fill the screen after coming back from a session.
        loadButton.setContentHuggingPriority(.required, for: .vertical)
        let header = UIStackView(arrangedSubviews: [loadButton, filterRow])
        header.axis = .vertical
        for subview in [header, emptyState, collectionView] {
            subview.translatesAutoresizingMaskIntoConstraints = false
            addSubview(subview)
        }
        keyboardLayoutGuide.usesBottomSafeArea = false
        NSLayoutConstraint.activate([
            header.topAnchor.constraint(equalTo: safeAreaLayoutGuide.topAnchor),
            header.leadingAnchor.constraint(equalTo: safeAreaLayoutGuide.leadingAnchor, constant: 8),
            header.trailingAnchor.constraint(equalTo: safeAreaLayoutGuide.trailingAnchor, constant: -12),
            // A centered stack has no height of its own, so without this it takes the space meant for the list.
            filterRow.heightAnchor.constraint(equalTo: searchBar.heightAnchor),
            collectionView.topAnchor.constraint(equalTo: header.bottomAnchor),
            collectionView.leadingAnchor.constraint(equalTo: leadingAnchor),
            collectionView.trailingAnchor.constraint(equalTo: trailingAnchor),
            collectionView.bottomAnchor.constraint(equalTo: keyboardLayoutGuide.topAnchor),
        ] + emptyState.edgeConstraints(to: collectionView))
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }
}

extension SessionListContentView: UISearchBarDelegate {
    func searchBar(_ searchBar: UISearchBar, textDidChange searchText: String) {
        onSearch?(searchText.trimmingCharacters(in: .whitespaces))
    }

    func searchBarSearchButtonClicked(_ searchBar: UISearchBar) {
        searchBar.resignFirstResponder()
    }
}
