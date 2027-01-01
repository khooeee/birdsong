import UIKit

extension UITextField {
    /// A form field for a GitHub link; `placeholder` shows its shape.
    static func gitHubUrl(label: String, placeholder: String, onEdit: @escaping () -> Void) -> UITextField {
        let field = UITextField.formField(label: label, placeholder: placeholder)
        field.keyboardType = .URL
        field.addAction(UIAction { _ in onEdit() }, for: .editingChanged)
        return field
    }
}
