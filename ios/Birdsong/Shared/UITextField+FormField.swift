import UIKit

extension UITextField {
    /// A single-line form field for paths, schedules and names: no capitals or autocorrect.
    static func formField(label: String, placeholder: String) -> UITextField {
        let field = UITextField()
        field.accessibilityLabel = label
        field.placeholder = placeholder
        field.borderStyle = .roundedRect
        field.backgroundColor = UIColor(resource: .raised)
        field.font = .preferredFont(forTextStyle: .body)
        field.adjustsFontForContentSizeCategory = true
        field.autocapitalizationType = .none
        field.autocorrectionType = .no
        field.spellCheckingType = .no
        field.smartDashesType = .no
        return field
    }
}
