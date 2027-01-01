import UIKit

extension UIButton {
    /// "Open URL" under a link field, opening the link the form holds at the time.
    static func openUrl(_ url: @escaping () -> URL?) -> UIButton {
        let button = UIButton(type: .system)
        button.setTitle("Open URL", for: .normal)
        button.contentHorizontalAlignment = .leading
        button.addAction(UIAction { _ in
            guard let url = url() else { return }
            UIApplication.shared.open(url)
        }, for: .touchUpInside)
        return button
    }
}
