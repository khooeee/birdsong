import UIKit

extension UIView {
    /// The screen this view is on, to present another from.
    var owningViewController: UIViewController? {
        sequence(first: self as UIResponder, next: \.next).lazy.compactMap { $0 as? UIViewController }.first
    }
}
