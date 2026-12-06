import UIKit

extension UICollectionViewListCell {
    func installMessageStack(_ stack: UIStackView, spacing: CGFloat, margins: NSDirectionalEdgeInsets) {
        stack.axis = .vertical
        stack.spacing = spacing
        stack.translatesAutoresizingMaskIntoConstraints = false
        contentView.addSubview(stack)
        contentView.directionalLayoutMargins = margins
        NSLayoutConstraint.activate(stack.edgeConstraints(to: contentView.layoutMarginsGuide))
    }
}
