import UIKit

/// A Mermaid diagram in a reply, drawn by the Mac: its code until the picture arrives, or for good when it has a
/// mistake. A wide one shrinks while its labels stay readable, then scrolls sideways. A tap opens it full screen.
final class DiagramView: UIStackView {
    /// How far a wide diagram shrinks to fit: its 16-point text to about 11.
    private static let smallestZoom = 0.7

    private let codeView = SelectableTextView()
    private let scrollView = UIScrollView()
    private let imageView = UIImageView()
    private var sizing: [NSLayoutConstraint] = []
    private var source = ""
    private var color: UIColor = .label
    private var client: BirdsongClient?
    private var task: Task<Void, Never>?

    init() {
        super.init(frame: .zero)
        axis = .vertical
        scrollView.showsHorizontalScrollIndicator = false
        scrollView.isHidden = true
        imageView.layer.cornerRadius = 10
        imageView.clipsToBounds = true
        imageView.isUserInteractionEnabled = true
        imageView.addGestureRecognizer(UITapGestureRecognizer(target: self, action: #selector(open)))
        imageView.isAccessibilityElement = true
        imageView.accessibilityLabel = "Diagram"
        imageView.accessibilityTraits = [.image, .button]
        imageView.accessibilityHint = "Opens full screen"
        // The constraints in `fit` decide the size, never the picture's pixels.
        for axis in [NSLayoutConstraint.Axis.horizontal, .vertical] {
            imageView.setContentCompressionResistancePriority(.init(1), for: axis)
            imageView.setContentHuggingPriority(.init(1), for: axis)
        }
        imageView.translatesAutoresizingMaskIntoConstraints = false
        scrollView.addSubview(imageView)
        NSLayoutConstraint.activate(imageView.edgeConstraints(to: scrollView.contentLayoutGuide))
        [codeView, scrollView].forEach(addArrangedSubview)
        registerForTraitChanges([UITraitUserInterfaceStyle.self]) { (view: Self, _) in view.load() }
    }

    @available(*, unavailable)
    required init(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    deinit { task?.cancel() }

    func show(_ source: String, color: UIColor, client: BirdsongClient) {
        guard source != self.source || color != self.color || client !== self.client else { return }
        self.source = source
        self.color = color
        self.client = client
        codeView.attributedText = MarkdownText.attributed("```\n\(source)\n```", color: color)
        show(DiagramLoader.shared.cached(request, client: client))
        load()
    }

    /// Off screen, a reused cell shouldn't keep asking the Mac.
    override func didMoveToWindow() {
        super.didMoveToWindow()
        load()
    }

    private var request: DiagramLoader.Request {
        .init(source: source, dark: traitCollection.userInterfaceStyle == .dark, scale: max(traitCollection.displayScale, 1))
    }

    private func load() {
        task?.cancel()
        guard window != nil, let client else { return }
        let request = request
        task = Task { [weak self] in
            guard let drawing = await DiagramLoader.shared.drawing(request, client: client), !Task.isCancelled, let self else { return }
            guard imageView.image !== drawing.image else { return }
            show(drawing)
            resizeRow()
        }
    }

    private func show(_ drawing: DiagramLoader.Drawing?) {
        imageView.image = drawing?.image
        codeView.isHidden = drawing != nil
        scrollView.isHidden = drawing == nil
        fit(drawing?.size)
    }

    private func fit(_ size: CGSize?) {
        NSLayoutConstraint.deactivate(sizing)
        sizing = []
        guard let size, size.width > 0 else { return }
        let fits = imageView.widthAnchor.constraint(equalTo: scrollView.frameLayoutGuide.widthAnchor)
        fits.priority = .defaultHigh
        sizing = [
            fits,
            imageView.widthAnchor.constraint(lessThanOrEqualToConstant: size.width),
            imageView.widthAnchor.constraint(greaterThanOrEqualToConstant: size.width * Self.smallestZoom),
            imageView.heightAnchor.constraint(equalTo: imageView.widthAnchor, multiplier: size.height / size.width),
            scrollView.heightAnchor.constraint(equalTo: imageView.heightAnchor),
        ]
        NSLayoutConstraint.activate(sizing)
    }

    /// The picture is rarely as tall as its code, and a list that follows its end has to move with it.
    private func resizeRow() {
        let cell = sequence(first: self as UIView, next: \.superview).first { $0 is UICollectionViewCell }
        cell?.invalidateIntrinsicContentSize()
        owningViewController?.view.setNeedsLayout()
    }

    @objc private func open() {
        guard let client, let image = imageView.image, let presenter = owningViewController else { return }
        let page = UINavigationController(rootViewController: DiagramViewController(source: source, image: image, client: client))
        page.modalPresentationStyle = .fullScreen
        presenter.present(page, animated: true)
    }

    override func accessibilityActivate() -> Bool {
        open()
        return true
    }
}
