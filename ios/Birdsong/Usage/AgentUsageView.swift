import UIKit

/// One agent in the Usage sheet: its login, limits, reset credits, notes and errors, or a link to its usage page.
final class AgentUsageView: UIStackView {
    private let name: String
    private let onUseReset: (UsageResetCredit) -> Void

    init(name: String, onUseReset: @escaping (UsageResetCredit) -> Void) {
        self.name = name
        self.onUseReset = onUseReset
        super.init(frame: .zero)
        styleAsCard(spacing: 10)
        show(nil)
    }

    func setResetEnabled(_ enabled: Bool) {
        for case let row as UsageResetRow in arrangedSubviews { row.button.isEnabled = enabled }
    }

    func show(_ usage: AgentUsage?) {
        arrangedSubviews.forEach { $0.removeFromSuperview() }
        let now = Date.now

        let title = UsageMeterView.label(name, style: .headline, color: .label)
        let header = UIStackView(arrangedSubviews: [title])
        header.spacing = 8
        if let plan = usage?.plan {
            let planLabel = UsageMeterView.label(plan, style: .subheadline, color: .secondaryLabel)
            planLabel.setContentHuggingPriority(.required, for: .horizontal)
            header.addArrangedSubview(planLabel)
        }
        addArrangedSubview(header)

        guard let usage else {
            addArrangedSubview(UsageMeterView.label("Reading…", style: .subheadline, color: .secondaryLabel))
            return
        }
        if let login = UsageSignInText.text(usage.signIn, now: now) {
            addArrangedSubview(UsageMeterView.label(login.text, style: .subheadline, color: login.color))
        }
        if let error = usage.error {
            addArrangedSubview(UsageMeterView.label(error, style: .subheadline, color: .systemRed))
        }
        for meter in usage.meters {
            addArrangedSubview(UsageMeterView(meter: meter, now: now))
        }
        if let credits = usage.resetCredits, !credits.isEmpty {
            addArrangedSubview(UsageMeterView.label("Usage limit resets", style: .subheadline, color: .label))
            for credit in credits {
                addArrangedSubview(UsageResetRow(credit: credit, onUse: onUseReset))
            }
        }
        for note in usage.notes {
            addArrangedSubview(UsageMeterView.label(note, style: .footnote, color: .secondaryLabel))
        }
        if let page = usage.page {
            addArrangedSubview(Self.linkButton(page))
            if let hint = page.hint {
                addArrangedSubview(UsageMeterView.label(hint, style: .footnote, color: .secondaryLabel))
            }
        }
    }

    @available(*, unavailable)
    required init(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    private static func linkButton(_ page: UsagePage) -> UIButton {
        var config = UIButton.Configuration.plain()
        config.title = page.label ?? page.url.absoluteString.replacingOccurrences(of: "https://", with: "")
        config.image = UIImage(systemName: "arrow.up.right.square")
        config.imagePlacement = .trailing
        config.imagePadding = 4
        config.contentInsets = .zero
        let button = UIButton(configuration: config, primaryAction: UIAction { _ in UIApplication.shared.open(page.url) })
        button.contentHorizontalAlignment = .leading
        return button
    }
}
