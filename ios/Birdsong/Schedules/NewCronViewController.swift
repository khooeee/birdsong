import UIKit

/// Adds one cron on the Mac: an agent, a five-field schedule, a folder and a first prompt.
final class NewCronViewController: UIViewController {
    private let client: BirdsongClient
    private let onSaved: () -> Void
    private let agentButton = AgentMenuButton(agent: .claude)
    private let titleField = UITextField.formField(label: "Title (optional)", placeholder: "Daily review")
    private let scheduleField = UITextField.formField(label: "Schedule (local time)", placeholder: "0 9 * * 1-5")
    private let folderField = UITextField.formField(label: "Folder on Mac", placeholder: "/path/to/project")
    private let recentButton = RecentFoldersButton()
    private let promptField = PlaceholderTextView()
    private let enabledCheckbox = UIButton.checkbox(title: "Enabled")
    private let pinCheckbox = UIButton.checkbox(title: "Pin new sessions")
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
        let folderRow = UIStackView(arrangedSubviews: [folderField, recentButton])
        folderRow.spacing = 8

        let stack = UIStackView(arrangedSubviews: [
            UILabel.formLabel("Agent"), agentButton,
            UILabel.formLabel("Title (optional)"), titleField,
            UILabel.formLabel("Schedule (local time)"), scheduleField,
            UsageMeterView.label("Minute · hour · day of month · month · day of week (0 = Sun … 6 = Sat). Example: 0 9 * * 1-5 runs Mon–Fri at 9 AM.", style: .footnote, color: .secondaryLabel),
            UILabel.formLabel("Folder on Mac"), folderRow,
            UILabel.formLabel("Prompt"), promptField,
            enabledCheckbox, pinCheckbox, errorLabel,
        ])
        stack.axis = .vertical
        stack.spacing = 8
        stack.setCustomSpacing(20, after: agentButton)
        stack.setCustomSpacing(20, after: folderRow)
        embedFormStack(stack)
        NSLayoutConstraint.activate([
            agentButton.heightAnchor.constraint(greaterThanOrEqualToConstant: 44),
            promptField.heightAnchor.constraint(greaterThanOrEqualToConstant: 88),
        ])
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
        guard !saving else { return }
        guard !cron.isEmpty, !cwd.isEmpty, !prompt.isEmpty else {
            errorLabel.show("Schedule, folder and prompt are required.")
            return
        }
        guard cwd.hasPrefix("/") else {
            errorLabel.show("Enter the full folder path on your Mac, starting with /.")
            return
        }
        saving = true
        saveButton.isEnabled = false
        errorLabel.isHidden = true
        view.endEditing(true)
        let chosen = agentButton.agent
        let enabled = enabledCheckbox.isSelected
        let pin = pinCheckbox.isSelected
        Task { [weak self, client] in
            do {
                _ = try await client.addCron(
                    agent: chosen, cron: cron, cwd: cwd, prompt: prompt,
                    title: title.isEmpty ? nil : title, enabled: enabled, pin: pin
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
