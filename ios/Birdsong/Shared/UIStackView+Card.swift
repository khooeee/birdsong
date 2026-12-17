import UIKit

extension UIStackView {
    /// A raised, rounded vertical card, like each agent in the Usage and Agent Health sheets.
    func styleAsCard(spacing: CGFloat) {
        axis = .vertical
        self.spacing = spacing
        isLayoutMarginsRelativeArrangement = true
        directionalLayoutMargins = NSDirectionalEdgeInsets(top: 14, leading: 16, bottom: 14, trailing: 16)
        backgroundColor = UIColor(resource: .raised)
        layer.cornerRadius = 10
    }
}
