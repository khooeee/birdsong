import UIKit

/// One saved transcript image: a thumbnail that loads async, tapping it opens the fullscreen viewer.
final class TranscriptImageView: UIView {
    var onTap: (() -> Void)?

    private let name: String
    private let imageView = UIImageView()
    private let spinner = UIActivityIndicatorView(style: .medium)
    private var task: Task<Void, Never>?

    init(name: String, client: BirdsongClient) {
        self.name = name
        super.init(frame: .zero)
        layer.cornerRadius = 6
        layer.borderWidth = 1
        layer.borderColor = UIColor.separator.cgColor
        clipsToBounds = true
        backgroundColor = UIColor.secondarySystemBackground

        imageView.contentMode = .scaleAspectFit
        imageView.translatesAutoresizingMaskIntoConstraints = false
        addSubview(imageView)
        NSLayoutConstraint.activate(imageView.edgeConstraints(to: self))
        NSLayoutConstraint.activate([
            heightAnchor.constraint(equalToConstant: 220),
        ])

        spinner.translatesAutoresizingMaskIntoConstraints = false
        spinner.startAnimating()
        addSubview(spinner)
        NSLayoutConstraint.activate([
            spinner.centerXAnchor.constraint(equalTo: centerXAnchor),
            spinner.centerYAnchor.constraint(equalTo: centerYAnchor),
        ])

        let tap = UITapGestureRecognizer(target: self, action: #selector(tapped))
        addGestureRecognizer(tap)
        isAccessibilityElement = true
        accessibilityLabel = "Image"
        accessibilityTraits = .image

        task = Task { [weak self] in
            let image = await TranscriptImageLoader.shared.image(name: name, client: client)
            guard let self, !Task.isCancelled else { return }
            self.spinner.stopAnimating()
            self.spinner.removeFromSuperview()
            if let image {
                self.imageView.image = image
            } else {
                self.accessibilityLabel = "Image unavailable"
            }
        }
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    @objc private func tapped() { onTap?() }

    deinit { task?.cancel() }
}
