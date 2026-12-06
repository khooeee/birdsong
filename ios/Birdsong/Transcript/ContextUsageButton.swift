import UIKit

/// Context used, as the Mac's composer shows it. A tap shows the tokens behind the percentage.
final class ContextUsageButton: UIButton {
    var usage: SessionUsage? {
        didSet { update() }
    }

    init() {
        super.init(frame: .zero)
        var config = UIButton.Configuration.plain()
        config.buttonSize = .small
        config.baseForegroundColor = .secondaryLabel
        configuration = config
        accessibilityLabel = "Context used"
        showsMenuAsPrimaryAction = true
        setContentCompressionResistancePriority(.required, for: .horizontal)
        update()
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    private func update() {
        isHidden = usage == nil
        guard let usage else { return }
        configuration?.title = usage.percent
        accessibilityValue = "\(usage.percent), \(usage.detail) tokens"
        menu = UIMenu(title: "Context window", children: [
            UIAction(title: "\(usage.detail) tokens", attributes: .disabled) { _ in },
        ])
    }
}
