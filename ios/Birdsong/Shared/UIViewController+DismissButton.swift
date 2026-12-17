import UIKit

extension UIViewController {
    /// A Close, Cancel or Done bar button that dismisses this view controller.
    func dismissButton(_ kind: UIBarButtonItem.SystemItem = .close) -> UIBarButtonItem {
        UIBarButtonItem(systemItem: kind, primaryAction: UIAction { [weak self] _ in self?.dismiss(animated: true) })
    }
}
