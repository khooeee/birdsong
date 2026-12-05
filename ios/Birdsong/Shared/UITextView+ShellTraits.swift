import UIKit

extension UITextView {
    /// Shell commands read in monospace, and the keyboard stops correcting, capitalizing and curling quotes in them.
    /// Off restores the body font and the prose keyboard.
    func setShellTraits(_ on: Bool) {
        font = on
            ? UIFontMetrics(forTextStyle: .body).scaledFont(for: .monospacedSystemFont(ofSize: 17, weight: .regular))
            : .preferredFont(forTextStyle: .body)
        autocorrectionType = on ? .no : .default
        autocapitalizationType = on ? .none : .sentences
        spellCheckingType = on ? .no : .default
        smartQuotesType = on ? .no : .default
        smartDashesType = on ? .no : .default
        smartInsertDeleteType = on ? .no : .default
        if isFirstResponder { reloadInputViews() }
    }
}
