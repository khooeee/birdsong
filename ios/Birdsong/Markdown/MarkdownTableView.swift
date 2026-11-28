import UIKit

/// A table inside a reply: scrolls sideways when wide; past seven rows it shows the first seven
/// and a centered "More..." row that opens the whole table in a sheet.
final class MarkdownTableView: UIView {
    static let previewRows = 7

    private let box = UIStackView()
    private let scrollView = UIScrollView()
    private let more = UIButton(configuration: .plain())
    private let moreLine = MarkdownTableGrid.hairline(.horizontal)
    private var grid: MarkdownTableGrid?
    private var table: MarkdownTable?
    private var color: UIColor = .label

    override init(frame: CGRect) {
        super.init(frame: frame)
        scrollView.showsHorizontalScrollIndicator = false
        scrollView.alwaysBounceHorizontal = false
        var title = AttributedString("More...")
        title.font = .preferredFont(forTextStyle: .subheadline)
        more.configuration?.attributedTitle = title
        more.addAction(UIAction { [weak self] _ in self?.showAll() }, for: .primaryActionTriggered)

        box.axis = .vertical
        box.layer.borderWidth = 1
        box.layer.borderColor = UIColor(resource: .border).cgColor
        box.layer.cornerRadius = 10
        box.clipsToBounds = true
        box.translatesAutoresizingMaskIntoConstraints = false
        [scrollView, moreLine, more].forEach(box.addArrangedSubview)
        addSubview(box)
        NSLayoutConstraint.activate([
            box.topAnchor.constraint(equalTo: topAnchor),
            box.leadingAnchor.constraint(equalTo: leadingAnchor),
            box.bottomAnchor.constraint(equalTo: bottomAnchor),
            box.trailingAnchor.constraint(lessThanOrEqualTo: trailingAnchor),
        ])
        registerForTraitChanges([UITraitUserInterfaceStyle.self]) { (view: Self, _) in
            view.box.layer.borderColor = UIColor(resource: .border).resolvedColor(with: view.traitCollection).cgColor
        }
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    func show(_ table: MarkdownTable, color: UIColor) {
        guard table != self.table || color != self.color else { return }
        self.table = table
        self.color = color
        grid?.removeFromSuperview()
        let grid = MarkdownTableGrid(table: table, rowLimit: Self.previewRows, color: color)
        grid.translatesAutoresizingMaskIntoConstraints = false
        scrollView.addSubview(grid)
        let content = scrollView.contentLayoutGuide
        let frame = scrollView.frameLayoutGuide
        let hug = frame.widthAnchor.constraint(equalTo: grid.widthAnchor)
        hug.priority = .defaultHigh
        NSLayoutConstraint.activate([
            grid.topAnchor.constraint(equalTo: content.topAnchor),
            grid.leadingAnchor.constraint(equalTo: content.leadingAnchor),
            grid.trailingAnchor.constraint(equalTo: content.trailingAnchor),
            grid.bottomAnchor.constraint(equalTo: content.bottomAnchor),
            frame.heightAnchor.constraint(equalTo: grid.heightAnchor),
            hug,
        ])
        self.grid = grid
        let clipped = table.rows.count > Self.previewRows
        more.isHidden = !clipped
        moreLine.isHidden = !clipped
        more.accessibilityLabel = "Show all \(table.rows.count) rows"
    }

    private func showAll() {
        guard let table, let presenter = owningViewController else { return }
        let sheet = MarkdownTableViewController(table: table)
        presenter.present(UINavigationController(rootViewController: sheet), animated: true)
    }

    private var owningViewController: UIViewController? {
        var responder: UIResponder? = self
        while let next = responder?.next {
            if let controller = next as? UIViewController { return controller }
            responder = next
        }
        return nil
    }
}
