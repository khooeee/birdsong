import UIKit

/// A pending quota retry, with an action to cancel it before it runs.
final class ResumeNoticeView: UIView {
    var onCancel: (() -> Void)?
    var message: String? {
        didSet {
            label.text = message
            isHidden = message == nil
        }
    }

    private let label = UILabel.wrapped(style: .footnote, color: .secondaryLabel)

    override init(frame: CGRect) {
        super.init(frame: frame)
        isHidden = true

        var config = UIButton.Configuration.plain()
        config.title = "Cancel"
        let cancel = UIButton(configuration: config, primaryAction: UIAction { [weak self] _ in self?.onCancel?() })
        cancel.accessibilityLabel = "Cancel automatic continuation"
        cancel.setContentHuggingPriority(.required, for: .horizontal)
        cancel.setContentCompressionResistancePriority(.required, for: .horizontal)
        let row = UIStackView(arrangedSubviews: [label, cancel])
        row.alignment = .center
        row.spacing = 8
        row.translatesAutoresizingMaskIntoConstraints = false
        addSubview(row)
        NSLayoutConstraint.activate(row.edgeConstraints(to: self))
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }
}
