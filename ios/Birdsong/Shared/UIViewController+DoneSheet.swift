import UIKit

extension UIViewController {
    /// A sheet to look at and close: Done on the right, and `stack` as its scrolling content.
    func setUpDoneSheet(_ stack: UIStackView) {
        view.backgroundColor = UIColor(resource: .canvas)
        navigationItem.rightBarButtonItem = dismissButton(.done)
        stack.axis = .vertical
        stack.spacing = 12
        embedFormStack(stack)
    }
}
