import UIKit

extension UITextView {
    /// Fills `view` with text to read and select, such as a diff or a command's output.
    func installAsReadOnlyPage(in view: UIView) {
        frame = view.bounds
        autoresizingMask = [.flexibleWidth, .flexibleHeight]
        backgroundColor = .clear
        isEditable = false
        alwaysBounceVertical = true
        textContainerInset = UIEdgeInsets(top: 12, left: 12, bottom: 12, right: 12)
        view.addSubview(self)
    }
}
