import UIKit

/// A turn's reply (or what the agent is doing), with the Turn Details chevron at the bottom right, as on the desktop.
/// While the turn runs, the chevron gives way to a tappable Thinking line.
final class TranscriptReplyCell: UICollectionViewListCell {
    var onDetails: (() -> Void)?
    var onBuild: (() -> Void)?
    /// Tapping an image opens the viewer; called with its name and siblings.
    var onOpenImage: ((_ name: String, _ siblings: [String]) -> Void)?

    private let replyView = MarkdownView()
    private let thinkingLabel = ThinkingLabel()
    private let statusLabel = UILabel()
    private let imagesView = TranscriptImagesView()
    private let stack = UIStackView()
    private let actions = UIStackView()
    private let buildRow = UIStackView()
    private lazy var buildButton: UIButton = {
        var config = UIButton.Configuration.filled()
        config.title = "Build"
        config.buttonSize = .small
        return UIButton(configuration: config, primaryAction: UIAction { [weak self] _ in self?.onBuild?() })
    }()
    private lazy var detailsButton = TurnDetailsButton { [weak self] in self?.onDetails?() }

    override init(frame: CGRect) {
        super.init(frame: frame)
        backgroundConfiguration = .clear()

        statusLabel.numberOfLines = 0
        statusLabel.textColor = .secondaryLabel
        statusLabel.adjustsFontForContentSizeCategory = true
        thinkingLabel.isHidden = true
        thinkingLabel.onTap = { [weak self] in self?.onDetails?() }

        [UIView(), detailsButton].forEach(actions.addArrangedSubview)
        // Into the margin, so this chevron lines up with the one under the prompt.
        actions.isLayoutMarginsRelativeArrangement = true
        actions.directionalLayoutMargins = NSDirectionalEdgeInsets(top: 0, leading: 0, bottom: 0, trailing: -8)
        [buildButton, UIView()].forEach(buildRow.addArrangedSubview)
        buildRow.isLayoutMarginsRelativeArrangement = true
        buildRow.directionalLayoutMargins = NSDirectionalEdgeInsets(top: 12, leading: 0, bottom: 0, trailing: 0)
        imagesView.isHidden = true
        imagesView.onOpen = { [weak self] name, siblings in self?.onOpenImage?(name, siblings) }
        [replyView, thinkingLabel, imagesView, statusLabel, buildRow, actions].forEach(stack.addArrangedSubview)
        stack.axis = .vertical
        stack.spacing = 3
        stack.translatesAutoresizingMaskIntoConstraints = false
        contentView.addSubview(stack)
        contentView.directionalLayoutMargins = NSDirectionalEdgeInsets(top: 8, leading: 24, bottom: 8, trailing: 24)
        let margins = contentView.layoutMarginsGuide
        NSLayoutConstraint.activate(stack.edgeConstraints(to: margins))
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    func configure(with turn: RemoteTurn, client: BirdsongClient, canBuild: Bool) {
        let reply = turn.assistant.flatMap { $0.isEmpty ? nil : $0 }
        if let reply { replyView.show(markdown: reply) }
        replyView.isHidden = reply == nil

        let running = turn.status == .running
        thinkingLabel.isHidden = !running
        actions.isHidden = running
        buildRow.isHidden = running || turn.plan == nil
        buildButton.isEnabled = canBuild
        // Under a streaming reply, Thinking reads as its next paragraph.
        stack.setCustomSpacing(running ? MarkdownView.blockSpacing : stack.spacing, after: replyView)
        imagesView.configure(names: running ? [] : (turn.imageNames ?? []), client: client)
        statusLabel.isHidden = running || reply != nil
        if !statusLabel.isHidden {
            statusLabel.font = .preferredFont(forTextStyle: .body)
            statusLabel.text = turn.status == .stopped ? "Stopped" : "No reply"
        }
    }
}
