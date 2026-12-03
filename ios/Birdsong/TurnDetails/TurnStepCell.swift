import UIKit

/// One step in Turn Details: what it is, its state and time, then its text.
final class TurnStepCell: UICollectionViewListCell {
    /// Tapping an image opens the viewer; called with its name and siblings.
    var onOpenImage: ((_ name: String, _ siblings: [String]) -> Void)?
    private let roleLabel = UILabel()
    private let statusLabel = UILabel()
    private let timeLabel = UILabel()
    private let textView = MarkdownView()
    private let noteLabel = UILabel()
    private let imagesView = TranscriptImagesView()

    override init(frame: CGRect) {
        super.init(frame: frame)
        for label in [roleLabel, statusLabel, timeLabel, noteLabel] {
            label.font = .preferredFont(forTextStyle: .caption1)
            label.adjustsFontForContentSizeCategory = true
            label.textColor = .secondaryLabel
        }
        roleLabel.font = UIFontMetrics(forTextStyle: .caption1).scaledFont(for: .systemFont(ofSize: 12, weight: .semibold))
        noteLabel.font = .preferredFont(forTextStyle: .footnote)
        noteLabel.numberOfLines = 0
        timeLabel.setContentCompressionResistancePriority(.required, for: .horizontal)

        let header = UIStackView(arrangedSubviews: [roleLabel, statusLabel, UIView(), timeLabel])
        header.spacing = 8
        header.alignment = .firstBaseline
        imagesView.isHidden = true
        imagesView.onOpen = { [weak self] name, siblings in self?.onOpenImage?(name, siblings) }
        let stack = UIStackView(arrangedSubviews: [header, textView, noteLabel, imagesView])
        stack.axis = .vertical
        stack.spacing = 4
        stack.translatesAutoresizingMaskIntoConstraints = false
        contentView.addSubview(stack)
        contentView.directionalLayoutMargins = NSDirectionalEdgeInsets(top: 12, leading: 24, bottom: 12, trailing: 24)
        let margins = contentView.layoutMarginsGuide
        NSLayoutConstraint.activate(stack.edgeConstraints(to: margins))
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    func configure(with item: RemoteTurnItem, client: BirdsongClient) {
        roleLabel.text = item.role.capitalized
        statusLabel.text = item.queued == true ? "Queued" : item.status?.replacingOccurrences(of: "_", with: " ")
        statusLabel.textColor = item.status == "failed" ? .systemRed : .secondaryLabel
        let date = Date(timeIntervalSince1970: item.at / 1000)
        let isToday = Calendar.current.isDateInToday(date)
        timeLabel.text = date.formatted(date: isToday ? .omitted : .abbreviated, time: .shortened)

        TurnStepText.show(item, in: textView)
        textView.isHidden = item.text.isEmpty
        noteLabel.text = item.task ?? ""
        noteLabel.isHidden = noteLabel.text?.isEmpty != false
        imagesView.configure(names: item.imageNames ?? [], client: client)

        var background = UIBackgroundConfiguration.listCell()
        background.backgroundColor = item.role == "user" ? UIColor(resource: .userMessage) : .clear
        background.cornerRadius = 16
        background.backgroundInsets = NSDirectionalEdgeInsets(top: 4, leading: 12, bottom: 4, trailing: 12)
        backgroundConfiguration = background
    }
}
