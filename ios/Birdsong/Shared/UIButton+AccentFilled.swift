import UIKit

extension UIButton.Configuration {
    /// Filled in the accent, with a foreground that stays legible on it in light and dark.
    static func accentFilled() -> UIButton.Configuration {
        var config = UIButton.Configuration.filled()
        config.baseBackgroundColor = UIColor(resource: .accent)
        config.baseForegroundColor = UIColor(resource: .onAccent)
        return config
    }
}
