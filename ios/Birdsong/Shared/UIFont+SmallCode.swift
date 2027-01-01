import UIKit

extension UIFont {
    /// Commands, output and diffs: monospaced, at the footnote size the user picked.
    static var smallCode: UIFont {
        UIFontMetrics(forTextStyle: .footnote).scaledFont(for: .monospacedSystemFont(ofSize: 13, weight: .regular))
    }
}
