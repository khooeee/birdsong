import UIKit

extension UIButton {
    /// A leading checkbox and title that toggles its selection when tapped.
    static func checkbox(title: String) -> UIButton {
        let button = UIButton(configuration: .plain())
        button.configuration?.title = title
        button.configuration?.baseForegroundColor = .label
        button.configuration?.contentInsets = .zero
        button.configuration?.imagePadding = 8
        button.configuration?.background.backgroundColorTransformer = .init { _ in .clear }
        button.contentHorizontalAlignment = .leading
        button.changesSelectionAsPrimaryAction = true
        button.accessibilityTraits.insert(.toggleButton)
        button.configurationUpdateHandler = { button in
            let checked = button.isSelected
            button.configuration?.image = UIImage(systemName: checked ? "checkmark.square.fill" : "square")
            button.accessibilityValue = checked ? "Checked" : "Unchecked"
        }
        return button
    }
}
