import UIKit

extension UILabel {
    /// A headline naming the form field below it. VoiceOver skips it: the field carries the same label.
    static func formLabel(_ text: String) -> UILabel {
        let label = UILabel()
        label.text = text
        label.font = .preferredFont(forTextStyle: .headline)
        label.adjustsFontForContentSizeCategory = true
        label.numberOfLines = 0
        label.isAccessibilityElement = false
        return label
    }
}
