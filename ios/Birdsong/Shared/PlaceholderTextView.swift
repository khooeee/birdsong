import UIKit

/// A multi-line field on the raised fill that shows placeholder text while empty and grows with its text.
final class PlaceholderTextView: UITextView {
    var placeholder: String? {
        get { placeholderLabel.text }
        set { placeholderLabel.text = newValue }
    }

    override var text: String! {
        didSet { updatePlaceholder() }
    }

    private let placeholderLabel = UILabel()

    init() {
        super.init(frame: .zero, textContainer: nil)
        font = .preferredFont(forTextStyle: .body)
        adjustsFontForContentSizeCategory = true
        backgroundColor = UIColor(resource: .raised)
        layer.cornerRadius = 10
        textContainerInset = UIEdgeInsets(top: 10, left: 8, bottom: 10, right: 8)
        // The enclosing form scrolls, so the field grows instead.
        isScrollEnabled = false

        placeholderLabel.font = font
        placeholderLabel.adjustsFontForContentSizeCategory = true
        placeholderLabel.textColor = .placeholderText
        placeholderLabel.numberOfLines = 0
        placeholderLabel.isAccessibilityElement = false
        placeholderLabel.translatesAutoresizingMaskIntoConstraints = false
        addSubview(placeholderLabel)
        let inset = textContainerInset.left + textContainer.lineFragmentPadding
        NSLayoutConstraint.activate([
            placeholderLabel.topAnchor.constraint(equalTo: topAnchor, constant: textContainerInset.top),
            placeholderLabel.leadingAnchor.constraint(equalTo: leadingAnchor, constant: inset),
            placeholderLabel.widthAnchor.constraint(equalTo: widthAnchor, constant: -2 * inset),
        ])
        NotificationCenter.default.addObserver(
            self, selector: #selector(updatePlaceholder), name: UITextView.textDidChangeNotification, object: self
        )
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    @objc private func updatePlaceholder() {
        placeholderLabel.isHidden = !text.isEmpty
    }
}
