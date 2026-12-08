import UIKit

/// The tool call a session waits on while the Mac asks before agents act: what it runs, and the agent's choices.
final class PermissionBarView: UIView {
    /// A failed answer; the buttons turn back on.
    var onError: ((any Error) -> Void)?
    var request: PermissionRequest? {
        didSet {
            guard request != oldValue else { return }
            isHidden = request == nil
            show(request)
        }
    }

    private var client: BirdsongClient?
    private var sessionId = ""
    private let titleLabel = UILabel()
    private let detailLabel = UILabel()
    private let buttons = UIStackView()

    override init(frame: CGRect) {
        super.init(frame: frame)
        isHidden = true
        backgroundColor = UIColor(resource: .accentSoft)
        layer.cornerRadius = 12
        titleLabel.adjustsFontForContentSizeCategory = true
        titleLabel.numberOfLines = 3
        let mono = UIFont.monospacedSystemFont(ofSize: 13, weight: .regular)
        detailLabel.font = UIFontMetrics(forTextStyle: .footnote).scaledFont(for: mono)
        detailLabel.adjustsFontForContentSizeCategory = true
        detailLabel.textColor = .secondaryLabel
        detailLabel.numberOfLines = 6
        buttons.spacing = 8
        buttons.distribution = .fillEqually
        let stack = UIStackView(arrangedSubviews: [titleLabel, detailLabel, buttons])
        stack.axis = .vertical
        stack.spacing = 8
        stack.translatesAutoresizingMaskIntoConstraints = false
        addSubview(stack)
        NSLayoutConstraint.activate(stack.edgeConstraints(to: self, inset: 12))
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    /// Answers go to this session on the Mac.
    func connect(client: BirdsongClient, sessionId: String) {
        self.client = client
        self.sessionId = sessionId
    }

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
    }

    private func button(for option: PermissionRequest.Option) -> UIButton {
        var config: UIButton.Configuration = option.kind == "allow_once" ? .accentFilled() : .gray()
        config.title = option.name
        config.titleLineBreakMode = .byTruncatingTail
        return UIButton(configuration: config, primaryAction: UIAction { [weak self] _ in self?.choose(option.optionId) })
    }

    private func choose(_ optionId: String) {
        guard let request, let client else { return }
        setButtonsEnabled(false)
        Task {
            do {
                try await client.answerPermission(optionId, requestId: request.requestId, sessionId: sessionId)
            } catch {
                setButtonsEnabled(true)
                onError?(error)
            }
        }
    }

    private func setButtonsEnabled(_ enabled: Bool) {
        for case let button as UIButton in buttons.arrangedSubviews { button.isEnabled = enabled }
    }
}
