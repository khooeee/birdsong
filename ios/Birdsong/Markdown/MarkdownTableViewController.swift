import UIKit

/// The whole of a Markdown table in a sheet, scrollable both ways.
final class MarkdownTableViewController: UIViewController {
    private let table: MarkdownTable

    init(table: MarkdownTable) {
        self.table = table
        super.init(nibName: nil, bundle: nil)
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    override func viewDidLoad() {
        super.viewDidLoad()
        title = "\(table.rows.count) rows"
        view.backgroundColor = UIColor(resource: .canvas)
        navigationItem.rightBarButtonItem = UIBarButtonItem(
            systemItem: .close,
            primaryAction: UIAction { [weak self] _ in self?.dismiss(animated: true) }
        )

        let scrollView = UIScrollView()
        scrollView.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(scrollView)
        let grid = MarkdownTableGrid(table: table)
        grid.layer.borderWidth = 1
        grid.layer.borderColor = UIColor(resource: .border).resolvedColor(with: traitCollection).cgColor
        grid.layer.cornerRadius = 10
        grid.clipsToBounds = true
        grid.translatesAutoresizingMaskIntoConstraints = false
        scrollView.addSubview(grid)
        let content = scrollView.contentLayoutGuide
        NSLayoutConstraint.activate([
            scrollView.topAnchor.constraint(equalTo: view.topAnchor),
            scrollView.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            scrollView.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            scrollView.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            grid.topAnchor.constraint(equalTo: content.topAnchor, constant: 16),
            grid.leadingAnchor.constraint(equalTo: content.leadingAnchor, constant: 16),
            grid.trailingAnchor.constraint(equalTo: content.trailingAnchor, constant: -16),
            grid.bottomAnchor.constraint(equalTo: content.bottomAnchor, constant: -16),
        ])
    }
}
