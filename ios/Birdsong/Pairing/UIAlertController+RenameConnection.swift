import UIKit

extension UIAlertController {
    /// Asks for a saved connection's new name, and hands over the connection with it.
    static func renameConnection(_ config: ServerConfig, onSave: @escaping (ServerConfig) -> Void) -> UIAlertController {
        let alert = UIAlertController(title: "Rename Connection", message: nil, preferredStyle: .alert)
        let save = UIAlertAction(title: "Save", style: .default) { [weak alert] _ in
            guard let renamed = ServerConfig(link: config.link, name: alert?.textFields?.first?.text), renamed.name != nil else { return }
            onSave(renamed)
        }
        alert.addTextField { [save] field in
            field.text = config.displayName
            field.placeholder = "Connection name"
            field.accessibilityLabel = "Connection name"
            field.autocorrectionType = .no
            field.clearButtonMode = .whileEditing
            field.returnKeyType = .done
            field.addAction(UIAction { [weak save, weak field] _ in
                save?.isEnabled = field?.text?.contains { !$0.isWhitespace } == true
            }, for: .editingChanged)
        }
        alert.addAction(UIAlertAction(title: "Cancel", style: .cancel))
        alert.addAction(save)
        alert.preferredAction = save
        return alert
    }
}
