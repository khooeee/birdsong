import UIKit

extension UIButton {
    /// A table row's trailing button that takes the row's item off the list.
    static func rowRemove(label: String, icon: String = "xmark", onRemove: @escaping () -> Void) -> UIButton {
        var config = UIButton.Configuration.plain()
        config.image = UIImage(systemName: icon)
        let button = UIButton(configuration: config, primaryAction: UIAction { _ in onRemove() })
        button.accessibilityLabel = label
        button.sizeToFit()
        return button
    }
}
