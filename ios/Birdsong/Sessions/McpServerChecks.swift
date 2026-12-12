import UIKit

/// New Session's MCP servers, a checkbox each; the new session leaves out the unchecked ones.
/// Hidden until `show` fills it, so Macs without the list never show it.
final class McpServerChecks: UIStackView {
    /// The servers to leave out. Ones that can't run show unchecked but keep their choice for when they can.
    private(set) var off: [String] = []
    var onChange: (() -> Void)?
    private var checks: [(server: SessionMcpChoices.Server, button: UIButton)] = []

    init() {
        super.init(frame: .zero)
        axis = .vertical
        spacing = 4
        isHidden = true
    }

    @available(*, unavailable)
    required init(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    func show(_ choices: SessionMcpChoices) {
        off = choices.off
        arrangedSubviews.forEach { $0.removeFromSuperview() }
        addArrangedSubview(UILabel.formLabel("MCP Servers"))
        checks = choices.servers.map { server in
            let button = UIButton.checkbox(title: server.name)
            // No hover on a phone, so say why under the name.
            button.configuration?.subtitle = server.problem
            button.changesSelectionAsPrimaryAction = false
            button.isSelected = server.problem == nil && !off.contains(server.name)
            button.isEnabled = server.problem == nil
            button.addAction(UIAction { [weak self, weak button] _ in
                guard let self, let button else { return }
                button.isSelected.toggle()
                off.removeAll { $0 == server.name }
                if !button.isSelected { off.append(server.name) }
                onChange?()
            }, for: .primaryActionTriggered)
            button.heightAnchor.constraint(greaterThanOrEqualToConstant: 44).isActive = true
            addArrangedSubview(button)
            return (server, button)
        }
        isHidden = false
    }

    func setEnabled(_ enabled: Bool) {
        for (server, button) in checks { button.isEnabled = enabled && server.problem == nil }
    }
}
