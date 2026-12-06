import UIKit

/// The saved messages of one session, newest first.
final class SessionBookmarksViewController: UITableViewController {
    private var bookmarks: [MessageBookmark]
    private let unavailable: MessageBookmark?
    var onJump: ((MessageBookmark) -> Void)?
    var onRemove: ((MessageBookmark) -> Void)?

    init(bookmarks: [MessageBookmark], unavailable: MessageBookmark?) {
        self.bookmarks = bookmarks
        self.unavailable = unavailable
        super.init(style: .insetGrouped)
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    override func viewDidLoad() {
        super.viewDidLoad()
        title = "Bookmarks"
        navigationItem.rightBarButtonItem = UIBarButtonItem(systemItem: .close, primaryAction: UIAction { [weak self] _ in
            self?.dismiss(animated: true)
        })
        tableView.register(UITableViewCell.self, forCellReuseIdentifier: "Bookmark")
        update(bookmarks)
    }

    func update(_ bookmarks: [MessageBookmark]) {
        self.bookmarks = bookmarks
        guard isViewLoaded else { return }
        tableView.reloadData()
        if bookmarks.isEmpty {
            var config = UIContentUnavailableConfiguration.empty()
            config.text = "No bookmarks in this session"
            contentUnavailableConfiguration = config
        } else {
            contentUnavailableConfiguration = nil
        }
    }

    override func tableView(_ tableView: UITableView, numberOfRowsInSection section: Int) -> Int { bookmarks.count }

    override func tableView(_ tableView: UITableView, cellForRowAt indexPath: IndexPath) -> UITableViewCell {
        let bookmark = bookmarks[indexPath.row]
        let cell = tableView.dequeueReusableCell(withIdentifier: "Bookmark", for: indexPath)
        var content = cell.defaultContentConfiguration()
        content.text = bookmark.preview.isEmpty ? "No text preview" : bookmark.preview
        let date = Date(timeIntervalSince1970: bookmark.at / 1000)
        let role = bookmark.role == "user" ? "Prompt" : "Reply"
        content.secondaryText = bookmark == unavailable
            ? "Message unavailable"
            : "\(role) · \(date.formatted(date: .abbreviated, time: .shortened))"
        cell.contentConfiguration = content
        cell.selectionStyle = bookmark == unavailable ? .none : .default
        var remove = UIButton.Configuration.plain()
        remove.image = UIImage(systemName: "bookmark.slash")
        let button = UIButton(configuration: remove, primaryAction: UIAction { [weak self] _ in self?.onRemove?(bookmark) })
        button.accessibilityLabel = "Remove Bookmark"
        button.sizeToFit()
        cell.accessoryView = button
        return cell
    }

    override func tableView(_ tableView: UITableView, didSelectRowAt indexPath: IndexPath) {
        tableView.deselectRow(at: indexPath, animated: true)
        let bookmark = bookmarks[indexPath.row]
        guard bookmark != unavailable else { return }
        let jump = onJump
        dismiss(animated: true) { jump?(bookmark) }
    }
}
