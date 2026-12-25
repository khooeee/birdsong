import UIKit

/// The "Send to" list: New Session, then pinned and recent sessions, with a filter once the list is long. One row is
/// ticked at a time.
final class ShareTargetPicker: UIStackView {
    private enum Pick: Equatable {
        case newSession
        case session(String)
    }

    let fields: NewSessionShareFields
    var onChange: (() -> Void)?
    /// Try Again after the list failed to load.
    var onRetry: (() -> Void)?
    private let filterField = UITextField.formField(label: "Filter sessions", placeholder: "Filter")
    private let rows = UIStackView()
    private var pinned: [ShareTarget] = []
    private var recent: [ShareTarget] = []
    private var pick: Pick?
    private var isEnabled = true

    /// Lists this long get a filter.
    private static let filterAfter = 8
    private static let maxRecent = 50

    var destination: ShareDestination? {
        switch pick {
        case .newSession: .newSession(agent: fields.agent, cwd: fields.cwd)
        case .session(let id): (pinned + recent).first { $0.id == id }.map { .session($0) }
        case nil: nil
        }
    }

    init(fields: NewSessionShareFields) {
        self.fields = fields
        super.init(frame: .zero)
        axis = .vertical
        spacing = 12
        rows.axis = .vertical
        rows.spacing = 8
        filterField.clearButtonMode = .whileEditing
        filterField.isHidden = true
        filterField.addAction(UIAction { [weak self] _ in self?.render() }, for: .editingChanged)
        addArrangedSubview(filterField)
        addArrangedSubview(rows)
    }

    @available(*, unavailable)
    required init(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    func showLoading() {
        clearRows()
        let spinner = UIActivityIndicatorView(style: .medium)
        spinner.startAnimating()
        rows.addArrangedSubview(spinner)
    }

    func showFailure(_ message: String) {
        clearRows()
        let label = UILabel()
        label.text = message
        label.numberOfLines = 0
        label.font = .preferredFont(forTextStyle: .body)
        label.adjustsFontForContentSizeCategory = true
        label.textColor = .secondaryLabel
        let button = UIButton(configuration: .gray(), primaryAction: UIAction(title: "Try Again") { [weak self] _ in
            self?.onRetry?()
        })
        rows.addArrangedSubview(label)
        rows.addArrangedSubview(UIStackView(arrangedSubviews: [button, UIView()]))
    }

    /// Ticks `lastSessionId` when it's still on the Mac.
    func show(pinned: [ShareTarget], recent: [ShareTarget], lastSessionId: String?) {
        self.pinned = pinned
        self.recent = recent
        if let lastSessionId, (pinned + recent).contains(where: { $0.id == lastSessionId }) {
            pick = .session(lastSessionId)
        }
        filterField.isHidden = pinned.count + recent.count <= Self.filterAfter
        render()
        onChange?()
    }

    func setEnabled(_ enabled: Bool) {
        isEnabled = enabled
        filterField.isEnabled = enabled
        fields.setEnabled(enabled)
        render()
    }

    private func render() {
        clearRows()
        let newSession = card([row("New Session", subtitle: nil, pick: .newSession)])
        if pick == .newSession { newSession.addArrangedSubview(fields) }
        rows.addArrangedSubview(newSession)
        let query = filterField.text?.trimmed?.lowercased()
        let matches = { (target: ShareTarget) in query.map { target.title.lowercased().contains($0) } ?? true }
        let shownPinned = pinned.filter(matches)
        let shownRecent = Array(recent.filter(matches).prefix(Self.maxRecent))
        addSection("Pinned", shownPinned)
        addSection("Recent", shownRecent)
        if query != nil, shownPinned.isEmpty, shownRecent.isEmpty { rows.addArrangedSubview(Self.header("No sessions match.")) }
    }

    private func addSection(_ title: String, _ targets: [ShareTarget]) {
        guard !targets.isEmpty else { return }
        rows.addArrangedSubview(Self.header(title))
        rows.addArrangedSubview(card(targets.map { row($0.title, subtitle: $0.folderName, pick: .session($0.id)) }))
    }

    private func card(_ views: [UIView]) -> UIStackView {
        let card = UIStackView(arrangedSubviews: views)
        card.styleAsCard(spacing: 0)
        card.directionalLayoutMargins.top = 4
        card.directionalLayoutMargins.bottom = 4
        return card
    }

    private func row(_ title: String, subtitle: String?, pick choice: Pick) -> UIButton {
        let picked = pick == choice
        var config = UIButton.Configuration.plain()
        config.title = title
        config.subtitle = subtitle
        config.titleLineBreakMode = .byTruncatingTail
        config.subtitleLineBreakMode = .byTruncatingMiddle
        config.baseForegroundColor = .label
        config.subtitleTextAttributesTransformer = .init { attributes in
            var attributes = attributes
            attributes.foregroundColor = UIColor.secondaryLabel
            return attributes
        }
        let accent = UIColor(resource: .accent)
        config.image = UIImage(systemName: picked ? "checkmark.circle.fill" : (choice == .newSession ? "plus.circle" : "circle"))?
            .withTintColor(picked ? accent : .tertiaryLabel, renderingMode: .alwaysOriginal)
        config.imagePadding = 12
        config.contentInsets = NSDirectionalEdgeInsets(top: 10, leading: 0, bottom: 10, trailing: 0)
        let button = UIButton(configuration: config, primaryAction: UIAction { [weak self] _ in
            guard let self, pick != choice else { return }
            pick = choice
            render()
            onChange?()
        })
        button.contentHorizontalAlignment = .leading
        button.isEnabled = isEnabled
        if picked { button.accessibilityTraits.insert(.selected) }
        return button
    }

    private static func header(_ text: String) -> UILabel {
        let label = UILabel()
        label.text = text
        label.font = .preferredFont(forTextStyle: .footnote)
        label.adjustsFontForContentSizeCategory = true
        label.textColor = .secondaryLabel
        return label
    }

    private func clearRows() {
        rows.arrangedSubviews.forEach { $0.removeFromSuperview() }
    }
}
