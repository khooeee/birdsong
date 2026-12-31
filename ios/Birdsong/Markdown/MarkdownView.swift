import UIKit

/// A reply's markdown as a column of selectable prose, table grids and diagrams, reusing views as a streamed reply grows.
final class MarkdownView: UIStackView {
    /// The gap between paragraphs, code blocks and tables.
    static let blockSpacing: CGFloat = 12

    private var shown: [MarkdownBlock] = []
    private var color: UIColor = .label

    init() {
        super.init(frame: .zero)
        axis = .vertical
        spacing = Self.blockSpacing
    }

    @available(*, unavailable)
    required init(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    func show(markdown: String, client: BirdsongClient, color: UIColor = .label) {
        let blocks = MarkdownBlock.split(markdown)
        guard blocks != shown || color != self.color else { return }
        shown = blocks
        self.color = color
        for (index, block) in blocks.enumerated() {
            switch block {
            case .text(let text): view(at: index) { SelectableTextView() }.attributedText = MarkdownText.attributed(text, color: color)
            case .table(let table): view(at: index) { MarkdownTableView() }.show(table, color: color)
            case .diagram(let source): view(at: index) { DiagramView() }.show(source, color: color, client: client)
            }
        }
        arrangedSubviews.dropFirst(blocks.count).forEach { $0.removeFromSuperview() }
    }

    /// Plain styled text, such as a tool call, in one text view.
    func show(_ text: NSAttributedString) {
        shown = []
        view(at: 0) { SelectableTextView() }.attributedText = text
        arrangedSubviews.dropFirst().forEach { $0.removeFromSuperview() }
    }

    /// The view at `index` when it is already a `View`; otherwise a new one in its place.
    private func view<View: UIView>(at index: Int, _ make: () -> View) -> View {
        if index < arrangedSubviews.count, let view = arrangedSubviews[index] as? View { return view }
        if index < arrangedSubviews.count { arrangedSubviews[index].removeFromSuperview() }
        let view = make()
        insertArrangedSubview(view, at: index)
        return view
    }
}
