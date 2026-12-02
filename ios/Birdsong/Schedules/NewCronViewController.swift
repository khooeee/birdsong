import UIKit

/// Adds one cron on the Mac: an agent, a five-field schedule, a folder and a first prompt.
final class NewCronViewController: UIViewController {
    private let client: BirdsongClient
    private let onSaved: () -> Void
    private var agent: SessionAgent = .claude
    private let agentButton = UIButton(configuration: .gray())
    private let titleField = UITextField()
    private let scheduleField = UITextField()
    private let folderField = UITextField()
    private let recentButton = UIButton(configuration: .gray())
    private let promptField = PlaceholderTextView()
    private let enabledCheckbox = UIButton(configuration: .plain())
    private let errorLabel = UILabel()
    private var recentFolders: [String]
    private var saving = false
    private lazy var saveButton = UIBarButtonItem(
        title: "Save", primaryAction: UIAction { [weak self] _ in self?.save() }
    )

    init(client: BirdsongClient, recentFolders: [String], onSaved: @escaping () -> Void) {
        self.client = client
        self.onSaved = onSaved
        self.recentFolders = recentFolders
        super.init(nibName: nil, bundle: nil)
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    override func viewDidLoad() {
        super.viewDidLoad()
        title = "New Cron"
        view.backgroundColor = UIColor(resource: .canvas)
        navigationItem.leftBarButtonItem = UIBarButtonItem(
            systemItem: .cancel, primaryAction: UIAction { [weak self] _ in self?.dismiss(animated: true) }
        )
        saveButton.style = .prominent
        navigationItem.rightBarButtonItem = saveButton

        agentButton.accessibilityLabel = "Agent"
        agentButton.contentHorizontalAlignment = .fill
        agentButton.showsMenuAsPrimaryAction = true
        updateAgentMenu()
        loadAgents()

        for (field, label, placeholder) in [
            (titleField, "Title (optional)", "Daily review"),
            (scheduleField, "Schedule (local time)", "0 9 * * 1-5"),
            (folderField, "Folder on Mac", "/path/to/project"),
        ] {
            field.accessibilityLabel = label
            field.placeholder = placeholder
            field.borderStyle = .roundedRect
            field.backgroundColor = UIColor(resource: .raised)
            field.font = .preferredFont(forTextStyle: .body)
            field.adjustsFontForContentSizeCategory = true
            field.autocapitalizationType = .none
            field.autocorrectionType = .no
            field.spellCheckingType = .no
            field.smartDashesType = .no
        }
        scheduleField.text = "0 9 * * 1-5"
        promptField.accessibilityLabel = "Prompt"
        promptField.placeholder = "What should each run do?"

        recentButton.configuration?.title = "Recent"
        recentButton.accessibilityLabel = "Recent folders"
        recentButton.showsMenuAsPrimaryAction = true
        updateRecentMenu()
        loadRecentFolders()
        let folderRow = UIStackView(arrangedSubviews: [folderField, recentButton])
        folderRow.spacing = 8

        enabledCheckbox.configuration?.title = "Enabled"
        enabledCheckbox.configuration?.baseForegroundColor = .label
        enabledCheckbox.configuration?.contentInsets = .zero
        enabledCheckbox.configuration?.imagePadding = 8
        enabledCheckbox.contentHorizontalAlignment = .leading
        enabledCheckbox.changesSelectionAsPrimaryAction = true
        enabledCheckbox.accessibilityTraits.insert(.toggleButton)
        enabledCheckbox.configurationUpdateHandler = { button in
            button.configuration?.image = UIImage(systemName: button.isSelected ? "checkmark.square.fill" : "square")
            button.accessibilityValue = button.isSelected ? "Checked" : "Unchecked"
        }

        errorLabel.numberOfLines = 0
        errorLabel.font = .preferredFont(forTextStyle: .footnote)
        errorLabel.textColor = .systemRed
        errorLabel.isHidden = true

        let stack = UIStackView(arrangedSubviews: [
            Self.label("Agent"), agentButton,
            Self.label("Title (optional)"), titleField,
            Self.label("Schedule (local time)"), scheduleField,
            UsageMeterView.label("Minute · hour · day of month · month · day of week. Example: 0 9 * * 1-5 runs weekdays at 9 AM.", style: .footnote, color: .secondaryLabel),
            Self.label("Folder on Mac"), folderRow,
            Self.label("Prompt"), promptField,
            enabledCheckbox, errorLabel,
        ])
        stack.axis = .vertical
        stack.spacing = 8
        stack.setCustomSpacing(20, after: agentButton)
        stack.setCustomSpacing(20, after: folderRow)
        let scroll = UIScrollView()
        scroll.keyboardDismissMode = .interactive
        scroll.translatesAutoresizingMaskIntoConstraints = false
        stack.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(scroll)
        scroll.addSubview(stack)
        NSLayoutConstraint.activate(stack.edgeConstraints(to: scroll.contentLayoutGuide, inset: 20))
        NSLayoutConstraint.activate([
            scroll.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
            scroll.bottomAnchor.constraint(equalTo: view.keyboardLayoutGuide.topAnchor),
            scroll.leadingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.leadingAnchor),
            scroll.trailingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.trailingAnchor),
            stack.widthAnchor.constraint(equalTo: scroll.frameLayoutGuide.widthAnchor, constant: -40),
            agentButton.heightAnchor.constraint(greaterThanOrEqualToConstant: 44),
            promptField.heightAnchor.constraint(greaterThanOrEqualToConstant: 88),
        ])
    }

    private static func label(_ text: String) -> UILabel {
        let label = UILabel()
        label.text = text
        label.font = .preferredFont(forTextStyle: .headline)
        label.adjustsFontForContentSizeCategory = true
        return label
    }

    private func updateAgentMenu() {
        agentButton.configuration?.title = agent.label
        agentButton.configuration?.image = UIImage(systemName: "chevron.down")
        agentButton.configuration?.imagePlacement = .trailing
        agentButton.configuration?.imagePadding = 8
        agentButton.accessibilityValue = agent.label
        agentButton.menu = UIMenu(children: SessionAgent.allCases.map { choice in
            UIAction(title: choice.label, state: choice == agent ? .on : .off) { [weak self] _ in
                self?.agent = choice
                self?.updateAgentMenu()
            }
        })
    }

    private func loadAgents() {
        Task { [weak self, client] in
            guard let agents = try? await client.availableAgents(), !agents.isEmpty, let self else { return }
            if !agents.contains(agent) { agent = agents[0] }
            updateAgentMenu()
        }
    }

    private func updateRecentMenu() {
        recentButton.menu = UIMenu(children: recentFolders.map { path in
            UIAction(title: path) { [weak self] _ in self?.folderField.text = path }
        })
        recentButton.isHidden = recentFolders.isEmpty
    }

    private func loadRecentFolders() {
        Task { [weak self, client] in
            guard let folders = try? await client.recentFolders(), let self else { return }
            let absolute = folders.filter { $0.hasPrefix("/") }
            guard !absolute.isEmpty else { return }
            if (folderField.text ?? "").isEmpty { folderField.text = absolute.first }
            recentFolders = absolute
            updateRecentMenu()
        }
    }

    private func save() {
        let cron = (scheduleField.text ?? "").trimmingCharacters(in: .whitespaces)
        let cwd = (folderField.text ?? "").trimmingCharacters(in: .whitespaces)
        let prompt = promptField.text.trimmingCharacters(in: .whitespacesAndNewlines)
        let title = (titleField.text ?? "").trimmingCharacters(in: .whitespaces)
        guard !saving else { return }
        guard !cron.isEmpty, !cwd.isEmpty, !prompt.isEmpty else {
            showError("Schedule, folder and prompt are required.")
            return
        }
        guard cwd.hasPrefix("/") else {
            showError("Enter the full folder path on your Mac, starting with /.")
            return
        }
        saving = true
        saveButton.isEnabled = false
        errorLabel.isHidden = true
        view.endEditing(true)
        let chosen = agent
        let enabled = enabledCheckbox.isSelected
        Task { [weak self, client] in
            do {
                _ = try await client.addCron(
                    agent: chosen, cron: cron, cwd: cwd, prompt: prompt,
                    title: title.isEmpty ? nil : title, enabled: enabled
                )
                guard let self else { return }
                dismiss(animated: true) { [onSaved] in onSaved() }
            } catch {
                guard let self else { return }
                saving = false
                saveButton.isEnabled = true
                showError(error.localizedDescription)
            }
        }
    }

    private func showError(_ message: String) {
        errorLabel.text = message
        errorLabel.isHidden = false
        UIAccessibility.post(notification: .announcement, argument: message)
    }
}
