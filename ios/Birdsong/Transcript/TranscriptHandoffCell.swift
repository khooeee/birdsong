import UIKit

/// "Continued with …": a rule across the transcript where Continue with moved the session to another agent.
/// Tapping it opens Turn Details, which shows the brief the new agent got.
final class TranscriptHandoffCell: UICollectionViewListCell {
    var onDetails: (() -> Void)?

    private let button = UIButton(configuration: .plain())

    override init(frame: CGRect) {
        super.init(frame: frame)
        var config = UIButton.Configuration.plain()
        config.image = UIImage(systemName: "chevron.right")
        config.imagePlacement = .trailing
        config.imagePadding = 4
        config.preferredSymbolConfigurationForImage = UIImage.SymbolConfiguration(textStyle: .caption2)
        config.baseForegroundColor = .secondaryLabel
        config.titleTextAttributesTransformer = UIConfigurationTextAttributesTransformer { attributes in
            var attributes = attributes
            attributes.font = UIFont.preferredFont(forTextStyle: .footnote)
            return attributes
        }
        button.configuration = config
        button.addAction(UIAction { [weak self] _ in self?.onDetails?() }, for: .primaryActionTriggered)

        let leading = Self.rule()
        let trailing = Self.rule()
        let stack = UIStackView(arrangedSubviews: [leading, button, trailing])
        stack.alignment = .center
        stack.spacing = 8
        stack.translatesAutoresizingMaskIntoConstraints = false
        contentView.addSubview(stack)
        contentView.directionalLayoutMargins = NSDirectionalEdgeInsets(top: 8, leading: 24, bottom: 8, trailing: 24)
        NSLayoutConstraint.activate(
            stack.edgeConstraints(to: contentView.layoutMarginsGuide)
                + [leading.widthAnchor.constraint(equalTo: trailing.widthAnchor)]
        )
        backgroundConfiguration = .clear()
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    func configure(text: String) {
        button.configuration?.title = text
    }

    private static func rule() -> UIView {
        let rule = UIView()
        rule.backgroundColor = .separator
        rule.heightAnchor.constraint(equalToConstant: 1).isActive = true
        return rule
    }
}
