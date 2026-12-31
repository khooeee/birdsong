import UIKit

/// A diagram full screen, to pinch or double-tap larger. Opens with the chat's picture, then swaps in the sharpest one.
final class DiagramViewController: UIViewController {
    private let source: String
    private let client: BirdsongClient
    private let imageView: ZoomableImageView
    private var task: Task<Void, Never>?

    init(source: String, image: UIImage, client: BirdsongClient) {
        self.source = source
        self.client = client
        imageView = ZoomableImageView(image: image)
        super.init(nibName: nil, bundle: nil)
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    deinit { task?.cancel() }

    override func viewDidLoad() {
        super.viewDidLoad()
        title = "Diagram"
        view.backgroundColor = UIColor(resource: .canvas)
        navigationItem.leftBarButtonItem = dismissButton()
        navigationItem.rightBarButtonItem = UIBarButtonItem(title: "Copy Code", primaryAction: UIAction { [source] action in
            UIPasteboard.general.string = source
            (action.sender as? UIBarButtonItem)?.title = "Copied"
        })
        imageView.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(imageView)
        NSLayoutConstraint.activate(imageView.edgeConstraints(to: view.safeAreaLayoutGuide))
        registerForTraitChanges([UITraitUserInterfaceStyle.self]) { (page: Self, _) in page.loadSharpest() }
        loadSharpest()
    }

    private func loadSharpest() {
        task?.cancel()
        let request = DiagramLoader.Request(source: source, dark: traitCollection.userInterfaceStyle == .dark, scale: 16)
        task = Task { [weak self, client] in
            guard let drawing = await DiagramLoader.shared.drawing(request, client: client), !Task.isCancelled else { return }
            self?.imageView.image = drawing.image
        }
    }
}
