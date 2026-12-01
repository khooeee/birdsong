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
        title = "Table"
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
        NSLayoutConstraint.activate(scrollView.edgeConstraints(to: view) + grid.edgeConstraints(to: content, inset: 16))
    }
}
