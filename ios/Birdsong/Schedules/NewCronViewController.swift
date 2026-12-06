import UIKit

/// Adds one cron on the Mac: a prompt and a five-field schedule, sent to Home or to a new session (title, agent and folder).
final class NewCronViewController: UIViewController {
    private let client: BirdsongClient
    private let onSaved: () -> Void
    private let targetControl = UISegmentedControl(items: ["New session", "Home session"])
    private let titleLabel = UILabel.formLabel("Title (optional)")
    private let agentLabel = UILabel.formLabel("Agent")
    private let folderLabel = UILabel.formLabel("Folder on Mac")
    private let homeHint = UsageMeterView.label(
        "Each run sends the prompt to Home, in Home’s folder and agent.", style: .footnote, color: .secondaryLabel
    )
    private lazy var folderRow = UIStackView(arrangedSubviews: [folderField, recentButton])
    private let agentButton = AgentMenuButton(agent: .claude)
    private let titleField = UITextField.formField(label: "Title (optional)", placeholder: "Daily review")
    private let scheduleField = UITextField.formField(label: "Schedule (local time)", placeholder: "0 9 * * 1-5")
    private let folderField = UITextField.formField(label: "Folder on Mac", placeholder: "/path/to/project")
    private let recentButton = RecentFoldersButton()
    private let promptField = PlaceholderTextView()
    private let enabledCheckbox = UIButton.checkbox(title: "Enabled")
    private let pinCheckbox = UIButton.checkbox(title: "Pin")
    private let errorLabel = FormErrorLabel()
    private var saving = false
    private lazy var saveButton = UIBarButtonItem(
        title: "Save", primaryAction: UIAction { [weak self] _ in self?.save() }
    )

    init(client: BirdsongClient, recentFolders: [String], onSaved: @escaping () -> Void) {
        self.client = client
        self.onSaved = onSaved
        super.init(nibName: nil, bundle: nil)
        recentButton.folders = recentFolders
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    override func viewDidLoad() {
        super.viewDidLoad()
        setUpFormSheet(title: "New Cron", confirm: saveButton)
        loadAgents()

        scheduleField.text = "0 9 * * 1-5"
        promptField.accessibilityLabel = "Prompt"
        promptField.placeholder = "What should each run do?"

        recentButton.onPick = { [weak self] path in self?.folderField.text = path }
        loadRecentFolders()
        folderRow.spacing = 8
        targetControl.selectedSegmentIndex = 0
        targetControl.accessibilityLabel = "Send to"
        targetControl.addAction(UIAction { [weak self] _ in self?.showTarget() }, for: .valueChanged)

        let scheduleHelp = UsageMeterView.label("Minute · hour · day of month · month · day of week (0 = Sun … 6 = Sat). Example: 0 9 * * 1-5 runs Mon–Fri at 9 AM.", style: .footnote, color: .secondaryLabel)
        let stack = UIStackView(arrangedSubviews: [
            UILabel.formLabel("Prompt"), promptField,
            UILabel.formLabel("Schedule (local time)"), scheduleField, scheduleHelp,
            UILabel.formLabel("Send to"), targetControl, homeHint,
            titleLabel, titleField,
            agentLabel, agentButton,
            folderLabel, folderRow,
            enabledCheckbox, pinCheckbox, errorLabel,
        ])
        stack.axis = .vertical
        stack.spacing = 8
        for view in [promptField, scheduleHelp, targetControl, homeHint, titleField, agentButton, folderRow] as [UIView] {
            stack.setCustomSpacing(20, after: view)
        }
        embedFormStack(stack)
        showTarget()
        NSLayoutConstraint.activate([
            agentButton.heightAnchor.constraint(greaterThanOrEqualToConstant: 44),
            promptField.heightAnchor.constraint(greaterThanOrEqualToConstant: 88),
        ])
    }

    private var isHome: Bool { targetControl.selectedSegmentIndex == 1 }

    /// Home crons use Home's own chat, agent and folder, so they have no title and no session to pin.
    private func showTarget() {
        homeHint.isHidden = !isHome
        for view in [titleLabel, titleField, agentLabel, agentButton, folderLabel, folderRow, pinCheckbox] as [UIView] {
            view.isHidden = isHome
        }
    }

    private func loadAgents() {
        Task { [weak self, client] in
            guard let agents = try? await client.availableAgents(), !agents.isEmpty, let self else { return }
            if !agents.contains(agentButton.agent) { agentButton.agent = agents[0] }
        }
    }

    private func loadRecentFolders() {
        Task { [weak self, client] in
            guard let folders = try? await client.recentFolders(), let self else { return }
            let absolute = folders.filter { $0.hasPrefix("/") }
            guard !absolute.isEmpty else { return }
            if (folderField.text ?? "").isEmpty { folderField.text = absolute.first }
            recentButton.folders = absolute
        }
    }

    private func save() {
        let cron = (scheduleField.text ?? "").trimmingCharacters(in: .whitespaces)
        let cwd = (folderField.text ?? "").trimmingCharacters(in: .whitespaces)
        let prompt = promptField.text.trimmingCharacters(in: .whitespacesAndNewlines)
        let title = (titleField.text ?? "").trimmingCharacters(in: .whitespaces)
        let home = isHome
        guard !saving else { return }
        guard !cron.isEmpty, home || !cwd.isEmpty, !prompt.isEmpty else {
            errorLabel.show(home ? "Schedule and prompt are required." : "Schedule, folder and prompt are required.")
            return
        }
        guard home || cwd.hasPrefix("/") else {
            errorLabel.show("Enter the full folder path on your Mac, starting with /.")
            return
        }
        saving = true
        saveButton.isEnabled = false
        errorLabel.isHidden = true
        view.endEditing(true)
        let session: (agent: SessionAgent, cwd: String, pin: Bool)? = home ? nil : (agent: agentButton.agent, cwd: cwd, pin: pinCheckbox.isSelected)
        let enabled = enabledCheckbox.isSelected
        Task { [weak self, client] in
            do {
                _ = try await client.addCron(
                    session: session, cron: cron, prompt: prompt, title: home || title.isEmpty ? nil : title, enabled: enabled
                )
                guard let self else { return }
                dismiss(animated: true) { [onSaved] in onSaved() }
            } catch {
                guard let self else { return }
                saving = false
                saveButton.isEnabled = true
                errorLabel.show(error.localizedDescription)
            }
        }
    }
}
