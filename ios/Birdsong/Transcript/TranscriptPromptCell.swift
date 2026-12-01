import UIKit

/// A prompt or mid-turn steering message, in a rounded box, with the Turn Details chevron at the bottom right.
/// A steer sits indented past a line on its left, as on the desktop.
final class TranscriptPromptCell: UICollectionViewListCell {
    /// A steer's line, and whether it runs on into the steer above or below so a group reads as one line.
    struct Rail {
        var joinsAbove: Bool
        var joinsBelow: Bool
    }

    var onDetails: (() -> Void)?

    private static let bubbleInset: CGFloat = 12
    private static let bubbleGap: CGFloat = 6
    private static let textInset: CGFloat = 24
    private static let railWidth: CGFloat = 2
    /// The desktop's 2pt line plus 12pt to the bubble.
    private static let steerIndent: CGFloat = 14

    private let rail = UIView()
    private lazy var railTop = rail.topAnchor.constraint(equalTo: contentView.topAnchor)
    private lazy var railBottom = rail.bottomAnchor.constraint(equalTo: contentView.bottomAnchor)
    private let promptLabel = UILabel()
    private let queuedLabel = UILabel()
    private lazy var detailsButton = TurnDetailsButton { [weak self] in self?.onDetails?() }

    override init(frame: CGRect) {
        super.init(frame: frame)

        promptLabel.numberOfLines = 0
        promptLabel.font = .preferredFont(forTextStyle: .body)
        promptLabel.adjustsFontForContentSizeCategory = true

        queuedLabel.font = .preferredFont(forTextStyle: .subheadline)
        queuedLabel.textColor = .secondaryLabel
        queuedLabel.adjustsFontForContentSizeCategory = true
        queuedLabel.text = "Queued"

        let actions = UIStackView(arrangedSubviews: [UIView(), detailsButton])
        // Into the margin, so this chevron lines up with the one under the reply.
        actions.isLayoutMarginsRelativeArrangement = true
        actions.directionalLayoutMargins = NSDirectionalEdgeInsets(top: 0, leading: 0, bottom: 0, trailing: -8)
        let stack = UIStackView(arrangedSubviews: [promptLabel, queuedLabel, actions])
        stack.axis = .vertical
        stack.spacing = 3
        stack.translatesAutoresizingMaskIntoConstraints = false
        contentView.addSubview(stack)
        contentView.directionalLayoutMargins = NSDirectionalEdgeInsets(
            top: 16, leading: Self.textInset, bottom: 8, trailing: Self.textInset
        )
        let margins = contentView.layoutMarginsGuide

        rail.backgroundColor = UIColor(resource: .accentSoft)
        rail.translatesAutoresizingMaskIntoConstraints = false
        rail.isHidden = true
        contentView.addSubview(rail)

        NSLayoutConstraint.activate([
            stack.topAnchor.constraint(equalTo: margins.topAnchor),
            stack.leadingAnchor.constraint(equalTo: margins.leadingAnchor),
            stack.trailingAnchor.constraint(equalTo: margins.trailingAnchor),
            stack.bottomAnchor.constraint(equalTo: margins.bottomAnchor),
            rail.leadingAnchor.constraint(equalTo: contentView.leadingAnchor, constant: Self.bubbleInset),
            rail.widthAnchor.constraint(equalToConstant: Self.railWidth),
            railTop,
            railBottom,
        ])

        var background = UIBackgroundConfiguration.listCell()
        background.backgroundColor = UIColor(resource: .userMessage)
        background.cornerRadius = 16
        background.backgroundInsets = NSDirectionalEdgeInsets(
            top: Self.bubbleGap, leading: Self.bubbleInset, bottom: Self.bubbleGap, trailing: Self.bubbleInset
        )
        backgroundConfiguration = background
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    /// Pass a rail for a steer; a prompt has none.
    func configure(text: String, queued: Bool, rail line: Rail? = nil) {
        promptLabel.text = text
        queuedLabel.isHidden = !queued

        rail.isHidden = line == nil
        // Span the bubble, or the whole row where the next steer's line picks up.
        railTop.constant = line?.joinsAbove == true ? 0 : Self.bubbleGap
        railBottom.constant = line?.joinsBelow == true ? 0 : -Self.bubbleGap
        let indent = line == nil ? 0 : Self.steerIndent
        contentView.directionalLayoutMargins.leading = Self.textInset + indent
        backgroundConfiguration?.backgroundInsets.leading = Self.bubbleInset + indent
    }
}
