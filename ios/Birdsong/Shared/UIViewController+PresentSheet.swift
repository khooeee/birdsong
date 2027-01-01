import UIKit

extension UIViewController {
    /// Presents `screen` as a sheet with its own navigation bar.
    func presentSheet(_ screen: UIViewController) {
        present(UINavigationController(rootViewController: screen), animated: true)
    }
}
