import UIKit

/// Inline images a tool returned, stacked; tapping one opens the viewer, like the desktop's transcript images.
final class TranscriptImagesView: UIView {
    /// Called with the tapped image name and its siblings, in order.
    var onOpen: ((_ name: String, _ siblings: [String]) -> Void)?

    private let stack = UIStackView()
    private var names: [String] = []

    override init(frame: CGRect) {
        super.init(frame: frame)
        stack.axis = .vertical
        stack.alignment = .fill
        stack.spacing = 8
        stack.translatesAutoresizingMaskIntoConstraints = false
        addSubview(stack)
        NSLayoutConstraint.activate(stack.edgeConstraints(to: self))
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    func configure(names: [String], client: BirdsongClient) {
        self.names = names
        isHidden = names.isEmpty
        stack.arrangedSubviews.forEach { $0.removeFromSuperview() }
        for name in names {
            let thumbnail = TranscriptImageView(name: name, client: client)
            thumbnail.onTap = { [weak self] in self?.onOpen?(name, names) }
            stack.addArrangedSubview(thumbnail)
        }
    }
}
