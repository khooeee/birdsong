import UIKit

/// One level of a session's files on the Mac: its working folders, or one folder's children. Pull to refresh.
final class FolderViewController: UIViewController {
    enum Location {
        case workingFolders
        case folder(String)
    }

    private struct Item: Hashable {
        let path: String
        let name: String
        let isFolder: Bool
    }

    private struct Failure: LocalizedError {
        let errorDescription: String?
    }

    private let client: BirdsongClient
    private let sessionId: String
    private let location: Location
    private var items: [Item] = []
    private var failure: String?
    private var loaded = false
    private var loadTask: Task<Void, Never>?
    private lazy var collectionView = UICollectionView(frame: .zero, collectionViewLayout: makeLayout())
    private lazy var dataSource = makeDataSource()

    init(client: BirdsongClient, sessionId: String, location: Location, title: String) {
        self.client = client
        self.sessionId = sessionId
        self.location = location
        super.init(nibName: nil, bundle: nil)
        self.title = title
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    deinit { loadTask?.cancel() }

    override func viewDidLoad() {
        super.viewDidLoad()
        navigationItem.largeTitleDisplayMode = .never
        view.backgroundColor = UIColor(resource: .canvas)
        collectionView.frame = view.bounds
        collectionView.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        collectionView.delegate = self
        collectionView.refreshControl = UIRefreshControl(frame: .zero, primaryAction: UIAction { [weak self] _ in self?.load() })
        view.addSubview(collectionView)
        load()
    }

    override func updateContentUnavailableConfiguration(using state: UIContentUnavailableConfigurationState) {
        if !loaded {
            contentUnavailableConfiguration = UIContentUnavailableConfiguration.loading()
        } else if let failure {
            var config = UIContentUnavailableConfiguration.empty()
            config.image = UIImage(systemName: "exclamationmark.triangle")
            config.text = "Couldn't open this folder"
            config.secondaryText = failure
            contentUnavailableConfiguration = config
        } else if items.isEmpty {
            var config = UIContentUnavailableConfiguration.empty()
            if case .workingFolders = location {
                config.text = "No working folders"
                config.secondaryText = "Add one in Files on your Mac."
            } else {
                config.text = "Empty folder"
            }
            contentUnavailableConfiguration = config
        } else {
            contentUnavailableConfiguration = nil
        }
    }

    private func load() {
        loadTask?.cancel()
        loadTask = Task { [weak self] in
            guard let self else { return }
            do {
                let next = try await fetch()
                guard !Task.isCancelled else { return }
                items = next
                failure = nil
            } catch {
                guard !Task.isCancelled else { return }
                failure = error.localizedDescription
            }
            loaded = true
            render()
        }
    }

    /// Outside the load task, so `apply` is the synchronous overload rather than the async one.
    private func render() {
        collectionView.refreshControl?.endRefreshing()
        var snapshot = NSDiffableDataSourceSnapshot<Int, Item>()
        snapshot.appendSections([0])
        snapshot.appendItems(failure == nil ? items : [])
        dataSource.apply(snapshot, animatingDifferences: false)
        setNeedsUpdateContentUnavailableConfiguration()
    }

    private func fetch() async throws -> [Item] {
        switch location {
        case .workingFolders:
            let session = try await client.session(id: sessionId)
            return (session.workingFolders ?? []).map { Item(path: $0.path, name: $0.name, isFolder: true) }
        case .folder(let path):
            switch try await client.listFolder(path, sessionId: sessionId) {
            case .entries(let entries):
                return entries.map {
                    Item(path: (path as NSString).appendingPathComponent($0.name), name: $0.name, isFolder: $0.kind == .dir)
                }
            case .failed(let message):
                throw Failure(errorDescription: message)
            }
        }
    }

    private func makeLayout() -> UICollectionViewLayout {
        var config = UICollectionLayoutListConfiguration(appearance: .plain)
        config.backgroundColor = UIColor(resource: .canvas)
        return UICollectionViewCompositionalLayout.list(using: config)
    }

    private func makeDataSource() -> UICollectionViewDiffableDataSource<Int, Item> {
        let cell = UICollectionView.CellRegistration<UICollectionViewListCell, Item> { cell, _, item in
            var content = UIListContentConfiguration.cell()
            content.text = item.name
            content.image = UIImage(systemName: item.isFolder ? "folder" : "doc.text")
            cell.contentConfiguration = content
            cell.accessories = item.isFolder ? [.disclosureIndicator()] : []
            cell.backgroundConfiguration = UIBackgroundConfiguration.listCell()
            cell.backgroundConfiguration?.backgroundColor = .clear
        }
        return UICollectionViewDiffableDataSource(collectionView: collectionView) { collectionView, indexPath, item in
            collectionView.dequeueConfiguredReusableCell(using: cell, for: indexPath, item: item)
        }
    }
}

extension FolderViewController: UICollectionViewDelegate {
    func collectionView(_ collectionView: UICollectionView, didSelectItemAt indexPath: IndexPath) {
        collectionView.deselectItem(at: indexPath, animated: true)
        guard let item = dataSource.itemIdentifier(for: indexPath) else { return }
        let next: UIViewController = item.isFolder
            ? FolderViewController(client: client, sessionId: sessionId, location: .folder(item.path), title: item.name)
            : FileEditorViewController(client: client, sessionId: sessionId, path: item.path)
        navigationController?.pushViewController(next, animated: true)
    }
}
