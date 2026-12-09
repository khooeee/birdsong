import UIKit

extension UIButton {
    /// The rail filter's Unread only switch: a dot, hollow when off and filled when on.
    static func unreadOnlyToggle() -> UIButton {
        let button = UIButton(configuration: .plain())
        button.configuration?.preferredSymbolConfigurationForImage = .init(pointSize: 15, weight: .semibold)
        button.changesSelectionAsPrimaryAction = true
        button.accessibilityLabel = "Unread only"
        button.accessibilityTraits.insert(.toggleButton)
        button.configurationUpdateHandler = { button in
            let on = button.isSelected
            button.configuration?.image = UIImage(systemName: on ? "circle.fill" : "circle")
            button.configuration?.baseForegroundColor = on ? UIColor(resource: .unread) : .secondaryLabel
            button.configuration?.background.backgroundColorTransformer = .init { _ in on ? .tertiarySystemFill : .clear }
            button.accessibilityValue = on ? "On" : "Off"
        }
        return button
    }
}
