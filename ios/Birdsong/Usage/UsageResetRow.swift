import UIKit

/// One earned reset: its title, when it expires, and a button that asks before it is spent.
final class UsageResetRow: UIStackView {
    init(credit: UsageResetCredit, busy: Bool, onUse: @escaping (UsageResetCredit) -> Void) {
        super.init(frame: .zero)
        axis = .horizontal
        alignment = .center
        spacing = 12

        let text = UIStackView(arrangedSubviews: [
            UsageMeterView.label(credit.title, style: .body, color: .label),
            UsageMeterView.label(Self.expiryText(credit.expiresAt), style: .footnote, color: .secondaryLabel),
        ])
        text.axis = .vertical
        text.spacing = 2
        addArrangedSubview(text)

        var config = UIButton.Configuration.tinted()
        config.title = "Use reset"
        let button = UIButton(configuration: config, primaryAction: UIAction { _ in onUse(credit) })
        button.isEnabled = !busy
        button.setContentHuggingPriority(.required, for: .horizontal)
        addArrangedSubview(button)
    }

    @available(*, unavailable)
    required init(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    private static func expiryText(_ expiresAt: Double) -> String {
        let date = Date(timeIntervalSince1970: expiresAt / 1000)
        return "Expires " + date.formatted(.dateTime.month(.abbreviated).day().hour().minute())
    }
}
