import UIKit

/// A form's red footnote error. Hidden until `show(_:)`, which also announces it to VoiceOver.
final class FormErrorLabel: UILabel {
    init() {
        super.init(frame: .zero)
        numberOfLines = 0
        font = .preferredFont(forTextStyle: .footnote)
        adjustsFontForContentSizeCategory = true
        textColor = .systemRed
        isHidden = true
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    func show(_ message: String) {
        text = message
        isHidden = false
        UIAccessibility.post(notification: .announcement, argument: message)
    }
}
