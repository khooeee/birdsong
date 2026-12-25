import UIKit

/// A new session's agent and folder, under New Session in the list. They start from the last ones you shared to;
/// the agent's model and effort are its last ones on the Mac.
final class NewSessionShareFields: UIStackView {
    private let agentButton: AgentMenuButton
    private let folderField = UITextField.formField(label: "Session folder on Mac", placeholder: "/path/to/project")
    private let recentButton = RecentFoldersButton()

    var agent: SessionAgent {
        get { agentButton.agent }
        set { agentButton.agent = newValue }
    }

    var cwd: String { folderField.text?.trimmed ?? "" }

    init(agent: SessionAgent) {
        agentButton = AgentMenuButton(agent: agent)
        super.init(frame: .zero)
        axis = .vertical
        spacing = 8
        directionalLayoutMargins = NSDirectionalEdgeInsets(top: 4, leading: 0, bottom: 12, trailing: 0)
        isLayoutMarginsRelativeArrangement = true
        folderField.clearButtonMode = .whileEditing
        recentButton.onPick = { [weak self] path in self?.folderField.text = path }
        let folderRow = UIStackView(arrangedSubviews: [folderField, recentButton])
        folderRow.spacing = 8
        addArrangedSubview(UILabel.formLabel("Agent"))
        addArrangedSubview(agentButton)
        addArrangedSubview(UILabel.formLabel("Session folder on Mac"))
        addArrangedSubview(folderRow)
    }

    @available(*, unavailable)
    required init(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    /// The Mac's installed agents, in its order.
    func setAgents(_ agents: [SessionAgent]) {
        agentButton.setChoices(agents)
    }

    /// Fills the folder with `preferred`, else the most recent, unless you've typed one.
    func setFolders(_ folders: [String], preferred: String?) {
        recentButton.folders = Array(folders.prefix(8))
        if cwd.isEmpty { folderField.text = preferred ?? folders.first }
    }

    func setEnabled(_ enabled: Bool) {
        agentButton.isEnabled = enabled
        folderField.isEnabled = enabled
        recentButton.isEnabled = enabled
    }
}
