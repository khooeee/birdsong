import UIKit

/// The pairing form's saved connections: tap one to switch to it, or rename or delete it with the buttons beside it.
/// Hidden while there are none. The buttons sit well apart, so a tap doesn't land on a neighbor.
final class SavedConnectionsView: UIStackView {
    var onSelect: ((ServerConfig) -> Void)?
    var onRename: ((ServerConfig) -> Void)?
    var onDelete: ((ServerConfig) -> Void)?
    var connections: [ServerConfig] { didSet { render() } }
    var isEnabled = true { didSet { buttons.forEach { $0.isEnabled = isEnabled } } }
    private var buttons: [UIButton] = []

    init(connections: [ServerConfig]) {
        self.connections = connections
        super.init(frame: .zero)
        axis = .vertical
        spacing = 28
        render()
    }

    @available(*, unavailable)
    required init(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    private func render() {
        arrangedSubviews.forEach { $0.removeFromSuperview() }
        buttons = []
        isHidden = connections.isEmpty
        let header = UILabel()
        header.text = "Saved connections"
        header.font = .preferredFont(forTextStyle: .headline)
        addArrangedSubview(header)
        setCustomSpacing(16, after: header)
        connections.forEach { addArrangedSubview(row($0)) }
        buttons.forEach { $0.isEnabled = isEnabled }
    }

    private func row(_ config: ServerConfig) -> UIStackView {
        let select = UIButton(
            configuration: .tinted(),
            primaryAction: UIAction(title: "Switch to \(config.displayName)") { [weak self] _ in self?.onSelect?(config) }
        )
        select.contentHorizontalAlignment = .leading
        select.setContentHuggingPriority(UILayoutPriority(rawValue: 1), for: .horizontal)
        select.setContentCompressionResistancePriority(.defaultLow, for: .horizontal)
        let rename = iconButton("pencil", label: "Rename \(config.displayName)") { [weak self] in self?.onRename?(config) }
        let delete = iconButton("trash", label: "Delete \(config.displayName)") { [weak self] in self?.onDelete?(config) }
        delete.configuration?.baseForegroundColor = .systemRed
        buttons += [select, rename, delete]

        let row = UIStackView(arrangedSubviews: [select, rename, delete])
        row.spacing = 16
        row.alignment = .center
        return row
    }

    private func iconButton(_ symbol: String, label: String, onTap: @escaping () -> Void) -> UIButton {
        var configuration = UIButton.Configuration.plain()
        configuration.image = UIImage(systemName: symbol)
        let button = UIButton(configuration: configuration, primaryAction: UIAction { _ in onTap() })
        button.accessibilityLabel = label
        button.widthAnchor.constraint(equalToConstant: 44).isActive = true
        return button
    }
}
