import UIKit

/// The tool call a session waits on while the Mac asks before agents act: what it runs, and the agent's choices.
final class PermissionBarView: AgentRequestView {
    var request: PermissionRequest? {
        didSet {
            guard request != oldValue else { return }
            requestId = request?.requestId
            show(request)
        }
    }

    private let titleLabel = UILabel()
    private let detailLabel = UILabel()
    private let buttons = UIStackView()

    override init(frame: CGRect) {
        super.init(frame: frame)
        titleLabel.adjustsFontForContentSizeCategory = true
        titleLabel.numberOfLines = 3
        let mono = UIFont.monospacedSystemFont(ofSize: 13, weight: .regular)
        detailLabel.font = UIFontMetrics(forTextStyle: .footnote).scaledFont(for: mono)
        detailLabel.adjustsFontForContentSizeCategory = true
        detailLabel.textColor = .secondaryLabel
        detailLabel.numberOfLines = 6
        buttons.spacing = 8
        buttons.distribution = .fillEqually
        setUpCard([titleLabel, detailLabel, buttons])
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    private func show(_ request: PermissionRequest?) {
        let body = UIFont.preferredFont(forTextStyle: .subheadline)
        let bold = body.fontDescriptor.withSymbolicTraits(.traitBold).map { UIFont(descriptor: $0, size: 0) } ?? body
        let title = NSMutableAttributedString(string: "Needs approval ", attributes: [.font: bold])
        title.append(NSAttributedString(string: request?.title ?? "", attributes: [.font: body]))
        titleLabel.attributedText = title
        detailLabel.text = request?.detail
        detailLabel.isHidden = request?.detail == nil
        buttons.arrangedSubviews.forEach { $0.removeFromSuperview() }
        let options = request?.options ?? []
        // Three choices fit across a phone; more stack so their names stay readable.
        buttons.axis = options.count > 3 ? .vertical : .horizontal
        for option in options { buttons.addArrangedSubview(button(for: option)) }
        updateControls()
    }

    private func button(for option: PermissionRequest.Option) -> UIButton {
        var config: UIButton.Configuration = option.kind == "allow_once" ? .accentFilled() : .gray()
        config.title = option.name
        config.titleLineBreakMode = .byTruncatingTail
        return UIButton(configuration: config, primaryAction: UIAction { [weak self] _ in self?.choose(option.optionId) })
    }

    private func choose(_ optionId: String) {
        send { client, requestId, sessionId in
            try await client.answerPermission(optionId, requestId: requestId, sessionId: sessionId)
        }
    }

    override func updateControls() {
        for case let button as UIButton in buttons.arrangedSubviews { button.isEnabled = !busy }
    }
}
