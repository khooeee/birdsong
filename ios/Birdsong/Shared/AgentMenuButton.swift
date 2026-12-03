import UIKit

/// A button showing the chosen agent that opens a menu of every agent.
final class AgentMenuButton: UIButton {
    var agent: SessionAgent {
        didSet { update() }
    }
    /// Called when the user picks an agent from the menu.
    var onPick: ((SessionAgent) -> Void)?

    init(agent: SessionAgent) {
        self.agent = agent
        super.init(frame: .zero)
        configuration = .gray()
        configuration?.image = UIImage(systemName: "chevron.down")
        configuration?.imagePlacement = .trailing
        configuration?.imagePadding = 8
        accessibilityLabel = "Agent"
        contentHorizontalAlignment = .fill
        showsMenuAsPrimaryAction = true
        update()
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    private func update() {
        configuration?.title = agent.label
        accessibilityValue = agent.label
        menu = UIMenu(children: SessionAgent.allCases.map { choice in
            UIAction(title: choice.label, state: choice == agent ? .on : .off) { [weak self] _ in
                self?.agent = choice
                self?.onPick?(choice)
            }
        })
    }
}
