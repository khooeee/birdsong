import UIKit

/// What uses the Mac's CPU and memory, live: sessions, busiest first, then Birdsong and everything else.
final class SystemLoadViewController: UITableViewController {
    private static let cellId = "Load"

    private let subscription: EventSubscription
    private let onOpen: (_ sessionId: String) -> Void
    private var load: SystemLoad?

    init(client: BirdsongClient, load: SystemLoad?, onOpen: @escaping (_ sessionId: String) -> Void) {
        subscription = EventSubscription(client: client, path: ["events"])
        self.load = load
        self.onOpen = onOpen
        super.init(style: .insetGrouped)
        title = "CPU and Memory"
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    override func viewDidLoad() {
        super.viewDidLoad()
        navigationItem.leftBarButtonItem = dismissButton()
        tableView.backgroundColor = UIColor(resource: .canvas)
        tableView.register(UITableViewCell.self, forCellReuseIdentifier: Self.cellId)
        subscription.onEvent = { [weak self] event in
            guard case .systemLoad(let load) = event else { return }
            self?.load = load
            self?.tableView.reloadData()
        }
    }

    override func viewWillAppear(_ animated: Bool) {
        super.viewWillAppear(animated)
        subscription.start()
    }

    override func viewDidDisappear(_ animated: Bool) {
        super.viewDidDisappear(animated)
        subscription.stop()
    }

    override func numberOfSections(in tableView: UITableView) -> Int { load == nil ? 0 : 2 }

    override func tableView(_ tableView: UITableView, numberOfRowsInSection section: Int) -> Int {
        section == 0 ? 1 : load?.rows.count ?? 0
    }

    override func tableView(_ tableView: UITableView, cellForRowAt indexPath: IndexPath) -> UITableViewCell {
        let cell = tableView.dequeueReusableCell(withIdentifier: Self.cellId, for: indexPath)
        guard let load else { return cell }
        var content = UIListContentConfiguration.subtitleCell()
        content.secondaryTextProperties.color = .secondaryLabel
        if indexPath.section == 0 {
            content.attributedText = SystemLoadText.make(load, style: .headline)
            content.secondaryText = "\(Self.size(load.memory.usedBytes)) of \(Self.size(load.memory.totalBytes)) memory in use"
        } else {
            let row = load.rows[indexPath.row]
            content.text = row.title
            content.textProperties.numberOfLines = 2
            content.secondaryText = "CPU \(row.cpuPercent)% · \(Self.size(row.memoryBytes))"
        }
        cell.contentConfiguration = content
        let opens = sessionId(at: indexPath) != nil
        cell.accessoryType = opens ? .disclosureIndicator : .none
        cell.selectionStyle = opens ? .default : .none
        return cell
    }

    override func tableView(_ tableView: UITableView, didSelectRowAt indexPath: IndexPath) {
        guard let id = sessionId(at: indexPath) else { return }
        dismiss(animated: true) { [onOpen] in onOpen(id) }
    }

    private func sessionId(at indexPath: IndexPath) -> String? {
        indexPath.section == 1 ? load?.rows[indexPath.row].sessionId : nil
    }

    private static func size(_ bytes: Int64) -> String {
        ByteCountFormatter.string(fromByteCount: bytes, countStyle: .memory)
    }
}
