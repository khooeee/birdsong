import UIKit

/// A sheet showing what it reads from the Mac in a vertical scrolling stack, with Close and Refresh buttons.
/// Subclasses override `read()`, which runs when the sheet loads and on every refresh.
class StackSheetViewController: UIViewController {
    let stack = UIStackView()
    var readTask: Task<Void, Never>?
    private(set) lazy var refreshButton = UIBarButtonItem(
        image: UIImage(systemName: "arrow.clockwise"),
        primaryAction: UIAction { [weak self] _ in self?.read() }
    )

    deinit { readTask?.cancel() }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(resource: .canvas)
        navigationItem.leftBarButtonItem = UIBarButtonItem(
            systemItem: .close,
            primaryAction: UIAction { [weak self] _ in self?.dismiss(animated: true) }
        )
        refreshButton.accessibilityLabel = "Refresh"
        navigationItem.rightBarButtonItem = refreshButton

        let scroll = UIScrollView()
        scroll.alwaysBounceVertical = true
        scroll.translatesAutoresizingMaskIntoConstraints = false
        stack.axis = .vertical
        stack.spacing = 12
        stack.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(scroll)
        scroll.addSubview(stack)
        let content = scroll.contentLayoutGuide
        let frame = scroll.frameLayoutGuide
        NSLayoutConstraint.activate([
            scroll.topAnchor.constraint(equalTo: view.topAnchor),
            scroll.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            scroll.leadingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.leadingAnchor),
            scroll.trailingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.trailingAnchor),
            stack.topAnchor.constraint(equalTo: content.topAnchor, constant: 16),
            stack.bottomAnchor.constraint(equalTo: content.bottomAnchor, constant: -16),
            stack.leadingAnchor.constraint(equalTo: frame.leadingAnchor, constant: 16),
            stack.trailingAnchor.constraint(equalTo: frame.trailingAnchor, constant: -16),
        ])
        read()
    }

    /// Reads the content from the Mac again.
    func read() {}

    /// Removes everything from the stack, ready for a fresh render.
    func clearStack() {
        stack.arrangedSubviews.forEach { $0.removeFromSuperview() }
    }

    /// A spinner standing in for content that is still loading.
    func addSpinner() {
        let spinner = UIActivityIndicatorView(style: .medium)
        spinner.startAnimating()
        stack.addArrangedSubview(spinner)
    }
}
