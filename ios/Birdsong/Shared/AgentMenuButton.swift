import UIKit

/// A button showing the chosen agent that opens a menu of agents, in the order given.
final class AgentMenuButton: UIButton {
    var agent: SessionAgent {
        didSet { update() }
    }
    /// Called when the user picks an agent from the menu.
    var onPick: ((SessionAgent) -> Void)?
    private var choices: [SessionAgent] = SessionAgent.allCases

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

    /// Shows `choices` in that order. An empty list leaves the current menu.
    func setChoices(_ choices: [SessionAgent]) {
        guard !choices.isEmpty else { return }
        self.choices = choices
        if !choices.contains(agent) {
            agent = choices[0]
            onPick?(agent)
        }
        update()
    }

    private func update() {
        configuration?.title = agent.label
        accessibilityValue = agent.label
        menu = UIMenu(children: choices.map { choice in
            UIAction(title: choice.label, state: choice == agent ? .on : .off) { [weak self] _ in
                self?.agent = choice
                self?.onPick?(choice)
            }
        })
    }
}
