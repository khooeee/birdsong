import UIKit

extension UIViewController {
    /// Titles a form sheet and gives it Cancel on the left and the prominent `confirm` on the right.
    func setUpFormSheet(title: String, confirm: UIBarButtonItem) {
        self.title = title
        view.backgroundColor = UIColor(resource: .canvas)
        navigationItem.leftBarButtonItem = UIBarButtonItem(
            systemItem: .cancel,
            primaryAction: UIAction { [weak self] _ in self?.dismiss(animated: true) }
        )
        confirm.style = .prominent
        navigationItem.rightBarButtonItem = confirm
    }

    /// Keeps a form sheet open while its request is in flight.
    func setFormSubmitting(_ submitting: Bool, confirmTitle: String? = nil) {
        navigationController?.isModalInPresentation = submitting
        navigationItem.leftBarButtonItem?.isEnabled = !submitting
        if let confirmTitle { navigationItem.rightBarButtonItem?.title = confirmTitle }
    }

    /// Lays `stack` out as the form's content, scrolling above the keyboard with a 20-point margin.
    func embedFormStack(_ stack: UIStackView) {
        let scroll = UIScrollView()
        scroll.keyboardDismissMode = .interactive
        scroll.translatesAutoresizingMaskIntoConstraints = false
        stack.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(scroll)
        scroll.addSubview(stack)
        NSLayoutConstraint.activate(stack.edgeConstraints(to: scroll.contentLayoutGuide, inset: 20))
        NSLayoutConstraint.activate([
            scroll.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
            scroll.bottomAnchor.constraint(equalTo: view.keyboardLayoutGuide.topAnchor),
            scroll.leadingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.leadingAnchor),
            scroll.trailingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.trailingAnchor),
            stack.widthAnchor.constraint(equalTo: scroll.frameLayoutGuide.widthAnchor, constant: -40),
        ])
    }
}
