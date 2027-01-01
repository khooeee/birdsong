import UIKit

extension UILabel {
    /// Text that wraps and follows the text size the user picked.
    static func wrapped(_ text: String = "", style: UIFont.TextStyle = .body, color: UIColor = .label) -> UILabel {
        let label = UILabel()
        label.text = text
        label.textColor = color
        label.font = .preferredFont(forTextStyle: style)
        label.adjustsFontForContentSizeCategory = true
        label.numberOfLines = 0
        return label
    }

    /// A headline naming the form field below it. VoiceOver skips it: the field carries the same label.
    static func formLabel(_ text: String) -> UILabel {
        let label = wrapped(text, style: .headline)
        label.isAccessibilityElement = false
        return label
    }
}
