import UIKit

/// A pending quota retry, with a menu to hand the work to another agent now and an action to cancel the retry.
final class ResumeNoticeView: UIView {
    var onCancel: (() -> Void)?
    /// The agents that can take over now; nil hides Continue with.
    var continueMenu: UIMenu? {
        didSet {
            continueButton.menu = continueMenu
            continueButton.isHidden = continueMenu == nil
        }
    }
    var message: String? {
        didSet {
            label.text = message
            isHidden = message == nil
        }
    }

    private let label = UILabel()
    private let continueButton = ResumeNoticeView.button("Continue with")

    override init(frame: CGRect) {
        super.init(frame: frame)
        isHidden = true
        label.font = .preferredFont(forTextStyle: .footnote)
        label.adjustsFontForContentSizeCategory = true
        label.textColor = .secondaryLabel
        label.numberOfLines = 0

        continueButton.showsMenuAsPrimaryAction = true
        continueButton.isHidden = true
        continueButton.accessibilityLabel = "Continue with another agent now"
        let cancel = Self.button("Cancel")
        cancel.addAction(UIAction { [weak self] _ in self?.onCancel?() }, for: .primaryActionTriggered)
        cancel.accessibilityLabel = "Cancel automatic continuation"
        let row = UIStackView(arrangedSubviews: [label, continueButton, cancel])
        row.alignment = .center
        row.spacing = 8
        row.translatesAutoresizingMaskIntoConstraints = false
        addSubview(row)
        NSLayoutConstraint.activate([
            row.topAnchor.constraint(equalTo: topAnchor),
            row.leadingAnchor.constraint(equalTo: leadingAnchor),
            row.trailingAnchor.constraint(equalTo: trailingAnchor),
            row.bottomAnchor.constraint(equalTo: bottomAnchor),
        ])
    }

    private static func button(_ title: String) -> UIButton {
        var config = UIButton.Configuration.plain()
        config.title = title
        let button = UIButton(configuration: config)
        button.setContentHuggingPriority(.required, for: .horizontal)
        button.setContentCompressionResistancePriority(.required, for: .horizontal)
        return button
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }
}
