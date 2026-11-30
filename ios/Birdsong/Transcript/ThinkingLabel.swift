import UIKit

/// The desktop "Thinking" word: muted text, with a highlight sweeping across it.
final class ThinkingLabel: UIView {
    private let label = UILabel()
    private let gradient = CAGradientLayer()
    private var textStyle: UIFont.TextStyle = .body
    private var maskKey = ""

    override init(frame: CGRect) {
        super.init(frame: frame)
        isAccessibilityElement = true
        accessibilityLabel = "Thinking"
        label.text = "Thinking"
        label.isAccessibilityElement = false
        translatesAutoresizingMaskIntoConstraints = false
        label.translatesAutoresizingMaskIntoConstraints = false
        addSubview(label)
        NSLayoutConstraint.activate([
            label.topAnchor.constraint(equalTo: topAnchor),
            label.leadingAnchor.constraint(equalTo: leadingAnchor),
            label.bottomAnchor.constraint(equalTo: bottomAnchor),
        ])
        label.setContentHuggingPriority(.required, for: .horizontal)
        gradient.startPoint = CGPoint(x: 0, y: 0.5)
        gradient.endPoint = CGPoint(x: 1, y: 0.5)
        layer.addSublayer(gradient)
        applyFont()
        // A layer's CGColor doesn't follow light and dark by itself.
        registerForTraitChanges([UITraitUserInterfaceStyle.self, UITraitPreferredContentSizeCategory.self]) { (view: Self, _) in
            view.applyFont()
            view.maskKey = ""
            view.applyAppearance()
            view.setNeedsLayout()
        }
        NotificationCenter.default.addObserver(
            self, selector: #selector(motionChanged), name: UIAccessibility.reduceMotionStatusDidChangeNotification, object: nil
        )
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    /// Body while it stands in for the reply; subheadline once the reply is on screen.
    func useBodyStyle(_ body: Bool) {
        let style: UIFont.TextStyle = body ? .body : .subheadline
        guard style != textStyle else { return }
        textStyle = style
        applyFont()
        maskKey = ""
        setNeedsLayout()
    }

    override func layoutSubviews() {
        super.layoutSubviews()
        gradient.frame = label.frame
        updateMask()
        applyAppearance()
    }

    override func didMoveToWindow() {
        super.didMoveToWindow()
        applyAppearance()
    }

    override var isHidden: Bool {
        didSet {
            if isHidden != oldValue { applyAppearance() }
        }
    }

    @objc private func motionChanged() {
        applyAppearance()
    }

    override var intrinsicContentSize: CGSize {
        CGSize(width: UIView.noIntrinsicMetric, height: label.intrinsicContentSize.height)
    }

    private func applyFont() {
        let base = UIFont.preferredFont(forTextStyle: textStyle)
        let traits = [UIFontDescriptor.TraitKey.weight: UIFont.Weight.medium]
        let descriptor = base.fontDescriptor.addingAttributes([.traits: traits])
        label.font = UIFont(descriptor: descriptor, size: base.pointSize)
        invalidateIntrinsicContentSize()
    }

    private func applyAppearance() {
        let base = UIColor.secondaryLabel.resolvedColor(with: traitCollection)
        let ink = UIColor.label.resolvedColor(with: traitCollection)
        let accent = UIColor(resource: .accent).resolvedColor(with: traitCollection)
        let highlight = mix(ink, with: accent, fraction: 0.35)
        let still = UIAccessibility.isReduceMotionEnabled
        gradient.colors = [base.cgColor, highlight.cgColor, base.cgColor]
        gradient.isHidden = still
        label.textColor = still ? base : .clear
        guard window != nil, !isHidden, !still else {
            gradient.removeAnimation(forKey: "shimmer")
            return
        }
        guard gradient.animation(forKey: "shimmer") == nil else { return }
        let animation = CABasicAnimation(keyPath: "locations")
        animation.fromValue = [1, 1.15, 1.3]
        animation.toValue = [-0.3, -0.15, 0]
        animation.duration = 1.8
        animation.repeatCount = .infinity
        animation.timingFunction = CAMediaTimingFunction(name: .linear)
        gradient.locations = [1, 1.15, 1.3]
        gradient.add(animation, forKey: "shimmer")
    }

    private func updateMask() {
        let size = label.bounds.size
        let key = "\(size.width)x\(size.height)-\(label.font.pointSize)"
        guard size.width > 1, size.height > 1, key != maskKey else { return }
        let format = UIGraphicsImageRendererFormat()
        format.scale = max(traitCollection.displayScale, 1)
        let image = UIGraphicsImageRenderer(size: size, format: format).image { _ in
            let text = NSAttributedString(string: "Thinking", attributes: [
                .font: label.font as Any,
                .foregroundColor: UIColor.black,
            ])
            text.draw(in: label.textRect(forBounds: label.bounds, limitedToNumberOfLines: 1))
        }
        let mask = CALayer()
        mask.frame = gradient.bounds
        mask.contentsScale = image.scale
        mask.contents = image.cgImage
        gradient.mask = mask
        maskKey = key
    }

    private func mix(_ base: UIColor, with other: UIColor, fraction: CGFloat) -> UIColor {
        var r1: CGFloat = 0, g1: CGFloat = 0, b1: CGFloat = 0, a1: CGFloat = 0
        var r2: CGFloat = 0, g2: CGFloat = 0, b2: CGFloat = 0, a2: CGFloat = 0
        guard base.getRed(&r1, green: &g1, blue: &b1, alpha: &a1),
              other.getRed(&r2, green: &g2, blue: &b2, alpha: &a2) else { return base }
        return UIColor(
            red: r1 + (r2 - r1) * fraction,
            green: g1 + (g2 - g1) * fraction,
            blue: b1 + (b2 - b1) * fraction,
            alpha: a1 + (a2 - a1) * fraction
        )
    }
}
