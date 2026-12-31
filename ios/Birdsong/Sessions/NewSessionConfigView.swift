import UIKit

/// The model determines which efforts and speeds are available. Picking either needs no round trip.
final class NewSessionConfigView: UIStackView {
    private struct Source: Equatable {
        let agent: SessionAgent
        let cwd: String
        let off: [String]?
    }

    private let client: BirdsongClient
    private let modelButton = UIButton.formMenu(label: "Model")
    private let effortButton = UIButton.formMenu(label: "Effort")
    private let speedButton = UIButton.formMenu(label: "Speed")
    private let speedColumn = UIStackView()
    private let errorLabel = FormErrorLabel()
    private var source: Source?
    private var request: Task<Void, Never>?
    private var model: ConfigOption?
    private var effort: ConfigOption?
    private var speed: ConfigOption?
    /// Kept across models, since one without speeds hides the choice.
    private var pickedSpeed: String?
    private var pendingModel: String?

    var onUpdate: (() -> Void)?
    var modelValue: String? { model?.currentValue }
    private(set) var effortValue: String?
    /// Nil when the model has no speeds.
    var speedValue: String? {
        guard let speed else { return nil }
        let offered = speed.groups.flatMap(\.choices).contains { $0.value == pickedSpeed }
        return offered ? pickedSpeed : speed.currentValue
    }
    var isUpdating: Bool { pendingModel != nil && request != nil }

    init(client: BirdsongClient) {
        self.client = client
        super.init(frame: .zero)
        axis = .vertical
        spacing = 8
        let row = UIStackView()
        row.spacing = 8
        row.distribution = .fillEqually
        let columns = [
            ("Model", modelButton, UIStackView()), ("Effort", effortButton, UIStackView()), ("Speed", speedButton, speedColumn),
        ]
        for (label, button, column) in columns {
            button.configuration?.titleLineBreakMode = .byTruncatingTail
            let height = button.heightAnchor.constraint(greaterThanOrEqualToConstant: 44)
            height.priority = .defaultHigh
            height.isActive = true
            column.addArrangedSubview(UILabel.formLabel(label))
            column.addArrangedSubview(button)
            column.axis = .vertical
            column.spacing = 8
            row.addArrangedSubview(column)
        }
        addArrangedSubview(row)
        addArrangedSubview(errorLabel)
    }

    @available(*, unavailable)
    required init(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    deinit { request?.cancel() }

    func refresh(agent: SessionAgent, cwd: String, off: [String]?) {
        let next = Source(agent: agent, cwd: cwd, off: off)
        guard next != source else { return }
        if agent != source?.agent {
            model = nil
            effort = nil
            effortValue = nil
            speed = nil
            pickedSpeed = nil
            pendingModel = nil
        }
        source = next
        load(next, debounce: true)
    }

    private func load(_ source: Source, debounce: Bool) {
        request?.cancel()
        request = nil
        errorLabel.isHidden = true
        isHidden = !source.cwd.hasPrefix("/")
        guard !isHidden else {
            onUpdate?()
            return
        }
        let requestedModel = pendingModel ?? modelValue
        request = Task { [weak self, client] in
            do {
                // Let folder edits and changes to the Mac's suggested folder and MCP servers settle.
                if debounce { try await Task.sleep(for: .milliseconds(250)) }
                let pickers = try await client.newSessionConfig(
                    agent: source.agent, cwd: source.cwd, mcpServersOff: source.off, modelValue: requestedModel
                )
                guard let self, !Task.isCancelled else { return }
                apply(pickers)
            } catch {
                guard let self, !Task.isCancelled else { return }
                if let server = error as? ServerError, server.status == 404, server.message == "Not found" {
                    // Older Macs can still create sessions with the agent's defaults.
                    isHidden = true
                } else {
                    errorLabel.show(error.localizedDescription)
                }
            }
            self?.pendingModel = nil
            self?.request = nil
            self?.update()
        }
        update()
    }

    private func apply(_ pickers: ConfigPickers) {
        let newModel = pickers.options.first { $0.category == ConfigCategory.model.rawValue }
        if let pendingModel, newModel?.currentValue != pendingModel {
            errorLabel.show("That model is no longer available.")
            return
        }
        let sameModel = newModel?.currentValue == modelValue
        model = newModel
        effort = pickers.options.first { $0.category == ConfigCategory.effort.rawValue }
        speed = pickers.options.first { $0.category == ConfigCategory.speed.rawValue }
        let choices = effort?.groups.flatMap(\.choices) ?? []
        if !sameModel || !choices.contains(where: { $0.value == effortValue }) {
            effortValue = effort?.currentValue
        }
    }

    private func update() {
        modelButton.configuration?.showsActivityIndicator = pendingModel != nil
        show(model, value: modelValue, on: modelButton) { [weak self] value in
            guard let self, let source else { return }
            pendingModel = value
            load(source, debounce: false)
        }
        show(effort, value: effortValue, on: effortButton) { [weak self] value in
            self?.effortValue = value
            self?.update()
        }
        speedColumn.isHidden = speed == nil
        show(speed, value: speedValue, on: speedButton) { [weak self] value in
            self?.pickedSpeed = value
            self?.update()
        }
        onUpdate?()
    }

    private func show(_ option: ConfigOption?, value: String?, on button: UIButton, pick: @escaping (String) -> Void) {
        let choices = option?.groups.flatMap(\.choices) ?? []
        let current = choices.first { $0.value == value }
        let title = current?.value == "default" ? current?.description ?? current?.name : current?.name
        button.showSelection(title ?? value ?? (request == nil ? "Agent default" : "Loading…"))
        button.isEnabled = request == nil && !choices.isEmpty
        button.menu = option.map {
            UIMenu(children: ConfigMenuItems.choiceItems($0, selection: value) { _, value in pick(value) })
        }
    }
}
