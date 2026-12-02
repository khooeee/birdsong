import UIKit

/// One Find in History match: role pill, snippet with bolded matches, and timestamp.
final class FindInHistoryCell: UICollectionViewListCell {
    private let roleLabel = UILabel()
    private let timeLabel = UILabel()
    private let snippetLabel = UILabel()

    override init(frame: CGRect) {
        super.init(frame: frame)
        configurationUpdateHandler = { cell, state in
            var background = UIBackgroundConfiguration.listCell()
            let active = state.isHighlighted || state.isSelected
            background.backgroundColor = UIColor(resource: active ? .accentSoft : .raised)
            cell.backgroundConfiguration = background
        }

        roleLabel.font = UIFontMetrics(forTextStyle: .caption2).scaledFont(for: .systemFont(ofSize: 11, weight: .semibold))
        roleLabel.textColor = .secondaryLabel
        roleLabel.backgroundColor = UIColor(resource: .recessed)
        roleLabel.layer.cornerRadius = 5
        roleLabel.layer.masksToBounds = true
        roleLabel.setContentHuggingPriority(.required, for: .horizontal)

        timeLabel.font = .preferredFont(forTextStyle: .caption1)
        timeLabel.adjustsFontForContentSizeCategory = true
        timeLabel.textColor = .secondaryLabel
        timeLabel.setContentCompressionResistancePriority(.required, for: .horizontal)

        snippetLabel.numberOfLines = 3
        snippetLabel.adjustsFontForContentSizeCategory = true

        let header = UIStackView(arrangedSubviews: [roleLabel, UIView(), timeLabel])
        header.alignment = .center
        header.spacing = 8

        let stack = UIStackView(arrangedSubviews: [header, snippetLabel])
        stack.axis = .vertical
        stack.spacing = 4
        stack.translatesAutoresizingMaskIntoConstraints = false
        contentView.addSubview(stack)
        contentView.directionalLayoutMargins = NSDirectionalEdgeInsets(top: 10, leading: 16, bottom: 10, trailing: 16)
        NSLayoutConstraint.activate(stack.edgeConstraints(to: contentView.layoutMarginsGuide))
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    func configure(with hit: FindInSessionsHit, query: String) {
        roleLabel.text = "  \(hit.role)  "
        let date = Date(timeIntervalSince1970: hit.at / 1000)
        let isToday = Calendar.current.isDateInToday(date)
        timeLabel.text = date.formatted(date: isToday ? .omitted : .abbreviated, time: .shortened)
        snippetLabel.attributedText = Self.highlightedSnippet(hit.snippet, query: query)
    }

    private static func highlightedSnippet(_ text: String, query: String) -> NSAttributedString {
        let baseFont = UIFont.preferredFont(forTextStyle: .subheadline)
        let boldFont = UIFont.systemFont(ofSize: baseFont.pointSize, weight: .bold)
        let result = NSMutableAttributedString(
            string: text,
            attributes: [.font: baseFont, .foregroundColor: UIColor.label]
        )
        let needle = query.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !needle.isEmpty else { return result }
        var searchRange = text.startIndex..<text.endIndex
        while let found = text.range(of: needle, options: [.caseInsensitive], range: searchRange) {
            let nsRange = NSRange(found, in: text)
            result.addAttribute(.font, value: boldFont, range: nsRange)
            result.addAttribute(.foregroundColor, value: UIColor(resource: .accent), range: nsRange)
            searchRange = found.upperBound..<text.endIndex
        }
        return result
    }
}
