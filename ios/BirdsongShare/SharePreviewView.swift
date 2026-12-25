import UIKit

/// A card showing what's being shared: the link, the start of the text and the screenshots.
final class SharePreviewView: UIStackView {
    init() {
        super.init(frame: .zero)
        styleAsCard(spacing: 8)
        isHidden = true
    }

    @available(*, unavailable)
    required init(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    func show(_ items: SharedItems) {
        arrangedSubviews.forEach { $0.removeFromSuperview() }
        if let link = items.link {
            if let title = link.title { addArrangedSubview(Self.label(title, style: .headline, lines: 2)) }
            let address = Self.label(link.url.absoluteString, style: .footnote, lines: 2)
            address.textColor = .secondaryLabel
            addArrangedSubview(address)
        }
        if let text = items.text { addArrangedSubview(Self.label(text, style: .body, lines: 4)) }
        if !items.images.isEmpty { addArrangedSubview(Self.thumbnails(items.images)) }
        if items.isEmpty {
            let label = Self.label("Birdsong can send links, text and images.", style: .body, lines: 0)
            label.textColor = .secondaryLabel
            addArrangedSubview(label)
        }
        isHidden = false
    }

    private static func label(_ text: String, style: UIFont.TextStyle, lines: Int) -> UILabel {
        let label = UILabel()
        label.text = text
        label.font = .preferredFont(forTextStyle: style)
        label.adjustsFontForContentSizeCategory = true
        label.numberOfLines = lines
        return label
    }

    private static func thumbnails(_ images: [PromptImage]) -> UIView {
        let row = UIStackView(arrangedSubviews: images.map { image in
            let view = UIImageView(image: UIImage(data: image.data))
            view.contentMode = .scaleAspectFill
            view.clipsToBounds = true
            view.layer.cornerRadius = 6
            view.isAccessibilityElement = true
            view.accessibilityLabel = "Image"
            view.widthAnchor.constraint(equalToConstant: 64).isActive = true
            view.heightAnchor.constraint(equalToConstant: 64).isActive = true
            return view
        })
        row.spacing = 8
        // The spacer keeps the thumbnails at the leading edge.
        return UIStackView(arrangedSubviews: [row, UIView()])
    }
}
