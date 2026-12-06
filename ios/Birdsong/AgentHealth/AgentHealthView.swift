import UIKit

/// One agent in the Agent Health sheet: installed and latest versions, install source, adapter, sign-in and Update.
final class AgentHealthView: UIStackView {
    struct Model {
        let name: String
        let health: AgentHealth?
        let readError: String?
        let note: AgentUpdateNote?
        /// This agent is updating on the Mac.
        let updating: Bool
        /// Some agent is updating; the Mac runs one update at a time.
        let updateBusy: Bool
    }

    init(_ model: Model, onUpdate: @escaping () -> Void) {
        super.init(frame: .zero)
        axis = .vertical
        spacing = 8
        isLayoutMarginsRelativeArrangement = true
        directionalLayoutMargins = NSDirectionalEdgeInsets(top: 14, leading: 16, bottom: 14, trailing: 16)
        backgroundColor = UIColor(resource: .raised)
        layer.cornerRadius = 10

        addArrangedSubview(UsageMeterView.label(model.name, style: .headline, color: .label))
        if let error = model.readError {
            addArrangedSubview(UsageMeterView.label(error, style: .subheadline, color: .systemRed))
        } else if let health = model.health {
            addDetails(health)
        } else {
            addArrangedSubview(UsageMeterView.label("Checking…", style: .subheadline, color: .secondaryLabel))
        }
        if let health = model.health, model.updating || (health.updateAvailable == true && health.updateCommand != nil) {
            addArrangedSubview(Self.updateButton(model, onUpdate: onUpdate))
            if let command = health.updateCommand {
                addArrangedSubview(UsageMeterView.label("Runs \(command)", style: .footnote, color: .secondaryLabel))
            }
        }
        if let note = model.note {
            addArrangedSubview(UsageMeterView.label(note.message, style: .footnote, color: note.ok ? .secondaryLabel : .systemRed))
        }
    }

    @available(*, unavailable)
    required init(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    private func addDetails(_ health: AgentHealth) {
        guard health.path != nil else {
            addArrangedSubview(UsageMeterView.label("Not installed", style: .subheadline, color: .secondaryLabel))
            return
        }
        addArrangedSubview(UsageMeterView.label(Self.versionText(health), style: .subheadline, color: .label))
        if health.updateAvailable == true {
            addArrangedSubview(UsageMeterView.label("Outdated", style: .subheadline, color: .systemOrange))
        }
        let extra = [health.source, health.adapterVersion.map { "ACP adapter \($0)" }].compactMap { $0 }
        if !extra.isEmpty {
            addArrangedSubview(UsageMeterView.label(extra.joined(separator: " · "), style: .footnote, color: .secondaryLabel))
        }
        AgentSignInText.labels(health.signIn, loginCommand: health.loginCommand).forEach(addArrangedSubview)
    }

    private static func versionText(_ health: AgentHealth) -> String {
        let installed = health.version ?? "Unknown version"
        guard let latest = health.latestVersion else { return "\(installed) · Couldn't check latest" }
        if health.version != nil, health.updateAvailable == nil { return "\(installed) · Latest \(latest) · Couldn't compare" }
        return "\(installed) · Latest \(latest)"
    }

    private static func updateButton(_ model: Model, onUpdate: @escaping () -> Void) -> UIButton {
        var config = UIButton.Configuration.tinted()
        config.title = model.updating ? "Updating…" : "Update"
        config.showsActivityIndicator = model.updating
        let button = UIButton(configuration: config, primaryAction: UIAction { _ in onUpdate() })
        button.isEnabled = !model.updateBusy
        button.accessibilityLabel = "\(model.updating ? "Updating" : "Update") \(model.name)"
        return button
    }
}
