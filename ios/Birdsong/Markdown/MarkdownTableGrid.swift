import UIKit

/// A Markdown table as a grid of labels: a bold header on a recessed band and hairlines between cells.
/// Each column is as wide as its widest cell, up to a cap past which cells wrap.
final class MarkdownTableGrid: UIStackView {
    private static let maxColumnWidth: CGFloat = 240
    private static let padding = NSDirectionalEdgeInsets(top: 6, leading: 10, bottom: 6, trailing: 10)

    /// The header plus at most `rowLimit` body rows; all of them when nil.
    init(table: MarkdownTable, rowLimit: Int? = nil, color: UIColor = .label) {
        super.init(frame: .zero)
        axis = .vertical
        let body = UIFont.preferredFont(forTextStyle: .subheadline)
        let bold = UIFont(descriptor: body.fontDescriptor.withSymbolicTraits(.traitBold) ?? body.fontDescriptor, size: 0)
        let header = table.header.map { MarkdownText.inline($0, font: bold, color: color) }
        let rows = table.rows.prefix(rowLimit ?? table.rows.count).map { row in
            row.map { MarkdownText.inline($0, font: body, color: color) }
        }
        let widths = Self.columnWidths([header] + rows)

        addArrangedSubview(row(header, widths: widths, alignments: table.alignments))
        arrangedSubviews.first?.backgroundColor = UIColor(resource: .recessed)
        for cells in rows {
            addArrangedSubview(Self.hairline(.horizontal))
            addArrangedSubview(row(cells, widths: widths, alignments: table.alignments))
        }
    }

    @available(*, unavailable)
    required init(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    private func row(_ cells: [NSAttributedString], widths: [CGFloat], alignments: [MarkdownTable.Alignment]) -> UIStackView {
        let row = UIStackView()
        row.alignment = .fill
        for (index, text) in cells.enumerated() {
            if index > 0 { row.addArrangedSubview(Self.hairline(.vertical)) }
            row.addArrangedSubview(Self.cell(text, width: widths[index], alignment: alignments[index]))
        }
        return row
    }

    private static func cell(_ text: NSAttributedString, width: CGFloat, alignment: MarkdownTable.Alignment) -> UIView {
        let label = UILabel()
        label.attributedText = text
        label.numberOfLines = 0
        label.textAlignment = switch alignment {
        case .leading: .natural
        case .center: .center
        case .trailing: .right
        }
        label.translatesAutoresizingMaskIntoConstraints = false
        let cell = UIView()
        cell.directionalLayoutMargins = padding
        cell.addSubview(label)
        let margins = cell.layoutMarginsGuide
        NSLayoutConstraint.activate([
            cell.widthAnchor.constraint(equalToConstant: width + padding.leading + padding.trailing),
            label.topAnchor.constraint(equalTo: margins.topAnchor),
            label.leadingAnchor.constraint(equalTo: margins.leadingAnchor),
            label.trailingAnchor.constraint(equalTo: margins.trailingAnchor),
            label.bottomAnchor.constraint(lessThanOrEqualTo: margins.bottomAnchor),
        ])
        return cell
    }

    private static func columnWidths(_ rows: [[NSAttributedString]]) -> [CGFloat] {
        let count = rows.first?.count ?? 0
        return (0..<count).map { column in
            let widest = rows.map { ceil($0[column].size().width) }.max() ?? 0
            return min(max(widest, 24), maxColumnWidth)
        }
    }

    static func hairline(_ axis: NSLayoutConstraint.Axis) -> UIView {
        let line = UIView()
        line.backgroundColor = UIColor(resource: .border)
        let thickness: CGFloat = 1
        let anchor = axis == .horizontal ? line.heightAnchor : line.widthAnchor
        anchor.constraint(equalToConstant: thickness).isActive = true
        return line
    }
}
