import UIKit

extension UIContentUnavailableConfiguration {
    /// An empty-state message, with an optional SF Symbol, detail line and bordered Retry button.
    static func message(
        _ text: String,
        detail: String? = nil,
        systemImage: String? = nil,
        retry: UIAction? = nil
    ) -> UIContentUnavailableConfiguration {
        var config = UIContentUnavailableConfiguration.empty()
        config.image = systemImage.flatMap { UIImage(systemName: $0) }
        config.text = text
        config.secondaryText = detail
        if let retry {
            config.button = .bordered()
            config.button.title = "Retry"
            config.buttonProperties.primaryAction = retry
        }
        return config
    }
}
