import UIKit

/// Anything with edge anchors: a view or a layout guide.
@MainActor
protocol EdgeAnchored {
    var topAnchor: NSLayoutYAxisAnchor { get }
    var bottomAnchor: NSLayoutYAxisAnchor { get }
    var leadingAnchor: NSLayoutXAxisAnchor { get }
    var trailingAnchor: NSLayoutXAxisAnchor { get }
}

extension UIView: EdgeAnchored {}
extension UILayoutGuide: EdgeAnchored {}

extension UIView {
    /// Constraints holding all four edges `inset` points inside `target`.
    func edgeConstraints(to target: EdgeAnchored, inset: CGFloat = 0) -> [NSLayoutConstraint] {
        [
            topAnchor.constraint(equalTo: target.topAnchor, constant: inset),
            leadingAnchor.constraint(equalTo: target.leadingAnchor, constant: inset),
            trailingAnchor.constraint(equalTo: target.trailingAnchor, constant: -inset),
            bottomAnchor.constraint(equalTo: target.bottomAnchor, constant: -inset),
        ]
    }
}
