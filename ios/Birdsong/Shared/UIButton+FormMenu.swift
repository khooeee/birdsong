import UIKit

extension UIButton {
    /// A full-width menu showing the selected value with a trailing chevron.
    static func formMenu(label: String) -> UIButton {
        let button = UIButton(configuration: .gray())
        button.configuration?.image = UIImage(systemName: "chevron.down")
        button.configuration?.imagePlacement = .trailing
        button.configuration?.imagePadding = 8
        button.contentHorizontalAlignment = .fill
        button.showsMenuAsPrimaryAction = true
        button.accessibilityLabel = label
        return button
    }

    func showSelection(_ title: String) {
        configuration?.title = title
        accessibilityValue = title
    }
}
