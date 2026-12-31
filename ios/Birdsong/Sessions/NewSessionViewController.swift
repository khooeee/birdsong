import UIKit

/// Starts a session in a folder on the paired Mac. A `!` first in the prompt switches it to the shell, as in the
/// composer: Create runs the command on the Mac in the new session. Create as Todo keeps the prompt there unsent.
final class NewSessionViewController: UIViewController {
    /// The Pin choice from the last session created, so the next one starts the same way.
    private static let lastPinKey = "newSession.lastPin"
    private static let lastAgentKey = "newSession.lastAgent"
    /// The prompt or title of a session not created yet, kept when the form closes.
    private static let unsentTextKey = "newSession.unsentText"
    private let client: BirdsongClient
    private let defaults: UserDefaults?
    private let onCreated: (Session) -> Void
    private let agentButton: AgentMenuButton
    private let configView: NewSessionConfigView
    private let folderField = UITextField.formField(label: "Session folder on Mac", placeholder: "/path/to/project")
    private let recentButton = RecentFoldersButton()
    /// The first prompt or title.
    private let nameField = PlaceholderTextView()
    private let nameLabel = UILabel.formLabel("")
    private let pinCheckbox = UIButton.checkbox(title: "Pin")
    private lazy var todoButton = UIButton(
        configuration: .gray(),
        primaryAction: UIAction(title: "Create as Todo") { [weak self] _ in self?.create(todo: true) }
    )
    private let mcpChecks = McpServerChecks()
    private let errorLabel = FormErrorLabel()
    private var isCreating = false
    private var isShellMode = false
    private lazy var createButton = UIBarButtonItem(
        title: "Create",
        primaryAction: UIAction { [weak self] _ in self?.create() }
    )

    init(client: BirdsongClient, recent: [Session], onCreated: @escaping (Session) -> Void) {
        self.client = client
        defaults = client.demo == nil ? .standard : nil
        configView = NewSessionConfigView(client: client)
        self.onCreated = onCreated
        // Last agent picked on this device wins; fall back to the newest session's agent, then Claude.
        agentButton = AgentMenuButton(
            agent: defaults?.string(forKey: Self.lastAgentKey).flatMap(SessionAgent.init(rawValue:))
                ?? recent.first.flatMap { SessionAgent(rawValue: $0.agent) }
                ?? .claude
        )
        var seen = Set<String>()
        let folders = recent.map(\.cwd).filter { $0.hasPrefix("/") && seen.insert($0).inserted }
        super.init(nibName: nil, bundle: nil)
        recentButton.folders = Array(folders.prefix(8))
        folderField.text = recentButton.folders.first
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    override func viewDidLoad() {
        super.viewDidLoad()
        setUpFormSheet(title: client.demo == nil ? "New Session" : "New Demo Session", confirm: createButton)
        // Prominent bar buttons draw white text; the deeper light-mode terracotta keeps it legible in dark too.
        createButton.tintColor = UIColor(resource: .accent).resolvedColor(with: UITraitCollection(userInterfaceStyle: .light))

        configView.onUpdate = { [weak self] in
            self?.updateCreateButtons()
        }
        mcpChecks.onChange = { [weak self] in self?.refreshConfig() }
        agentButton.onPick = { [weak self] agent in
            self?.defaults?.set(agent.rawValue, forKey: Self.lastAgentKey)
            self?.updateNameField()
            self?.refreshConfig()
        }

        folderField.clearButtonMode = .whileEditing
        folderField.returnKeyType = .go
        folderField.addAction(UIAction { [weak self] _ in self?.refreshConfig() }, for: .editingChanged)
        folderField.addAction(UIAction { [weak self] _ in self?.create() }, for: .editingDidEndOnExit)

        recentButton.onPick = { [weak self] path in
            self?.folderField.text = path
            self?.refreshConfig()
        }
        loadRecentFolders()
        let folderRow = UIStackView(arrangedSubviews: [folderField, recentButton])
        folderRow.spacing = 8
        NotificationCenter.default.addObserver(
            self, selector: #selector(nameChanged), name: UITextView.textDidChangeNotification, object: nameField
        )
        nameField.text = defaults?.string(forKey: Self.unsentTextKey) ?? ""
        updateNameField()

        pinCheckbox.isSelected = defaults?.bool(forKey: Self.lastPinKey) ?? false
        let checkSpacer = UIView()
        checkSpacer.setContentHuggingPriority(.init(1), for: .horizontal)
        let checks = UIStackView(arrangedSubviews: [pinCheckbox, checkSpacer, todoButton])

        let agentLabel = UILabel.formLabel("Agent")
        let folderLabel = UILabel.formLabel(client.demo == nil ? "Session Folder on Mac" : "Sample Folder")
        let stack = UIStackView(arrangedSubviews: [
            agentLabel, agentButton, configView, folderLabel, folderRow,
            nameLabel, nameField, checks, mcpChecks, errorLabel,
        ])
        stack.axis = .vertical
        stack.spacing = 8
        stack.setCustomSpacing(20, after: agentButton)
        stack.setCustomSpacing(20, after: configView)
        stack.setCustomSpacing(20, after: folderRow)
        stack.setCustomSpacing(20, after: checks)
        embedFormStack(stack)
        NSLayoutConstraint.activate([
            agentButton.heightAnchor.constraint(greaterThanOrEqualToConstant: 44),
            folderRow.heightAnchor.constraint(greaterThanOrEqualToConstant: 44),
            nameField.heightAnchor.constraint(greaterThanOrEqualToConstant: 88),
            checks.heightAnchor.constraint(greaterThanOrEqualToConstant: 44),
        ])
        refreshConfig()
        Task { [weak self] in
            guard let self, let agents = try? await client.availableAgents() else { return }
            agentButton.setChoices(agents)
        }
        Task {
            guard let choices = try? await client.sessionMcpChoices(), !isCreating else { return }
            mcpChecks.show(choices)
            refreshConfig()
        }
    }

    private var cwd: String {
        folderField.text ?? ""
    }

    private var mcpServersOff: [String]? {
        mcpChecks.isHidden ? nil : mcpChecks.off
    }

    private func refreshConfig() {
        clearError()
        configView.refresh(agent: agentButton.agent, cwd: cwd, off: mcpServersOff)
    }

    private var asksPrompt: Bool { agentButton.agent.generatesTitles }

    private var shellCommand: String? {
        asksPrompt ? ShellCommand.from(nameField.text) : nil
    }

    private var canCreate: Bool {
        !isCreating && !configView.isUpdating && !cwd.isEmpty && shellCommand != ""
    }

    private var trimmedName: String {
        nameField.text.trimmingCharacters(in: .whitespacesAndNewlines)
    }

    private func updateCreateButtons() {
        createButton.isEnabled = canCreate
        todoButton.isEnabled = canCreate && shellCommand == nil && !trimmedName.isEmpty
        todoButton.isHidden = !asksPrompt
    }

    @objc private func nameChanged() {
        defaults?.set(nameField.text, forKey: Self.unsentTextKey)
        if (shellCommand != nil) != isShellMode { updateNameField() }
        updateCreateButtons()
    }

    private func updateNameField() {
        isShellMode = shellCommand != nil
        nameField.setShellTraits(isShellMode)
        nameLabel.text = isShellMode ? "Shell" : asksPrompt ? "Prompt" : "Title"
        nameLabel.textColor = isShellMode ? .tintColor : .label
        nameField.accessibilityLabel = nameLabel.text
        nameField.placeholder = asksPrompt ? "Message" : "Optional"
        if !isShellMode {
            nameField.autocapitalizationType = asksPrompt ? .sentences : .none
            nameField.autocorrectionType = asksPrompt ? .default : .no
            nameField.reloadInputViews()
        }
    }

    /// Swaps the rail's folders for the Mac's list. Macs without GET /recent-folders keep the rail's.
    private func loadRecentFolders() {
        Task {
            guard let folders = try? await client.recentFolders() else { return }
            let absolute = folders.filter { $0.hasPrefix("/") }
            guard !absolute.isEmpty else { return }
            // Replace the prefilled folder only while the user hasn't touched it.
            if !isCreating, !folderField.isEditing, (folderField.text ?? "") == (recentButton.folders.first ?? "") {
                folderField.text = absolute.first
                refreshConfig()
            }
            recentButton.folders = absolute
        }
    }

    private func clearError() {
        errorLabel.isHidden = true
        updateCreateButtons()
    }

    private func create(todo: Bool = false, createFolder: Bool = false) {
        let cwd = cwd
        guard canCreate else { return }
        guard cwd.hasPrefix("/") else {
            errorLabel.show("Enter the full folder path on your Mac, starting with /.")
            return
        }
        let name = trimmedName
        let shell = shellCommand
        let prompt = asksPrompt && shell == nil && !name.isEmpty ? name : nil
        let title = asksPrompt || name.isEmpty ? nil : name
        let modelValue = configView.modelValue
        let effortValue = configView.effortValue
        let speedValue = configView.speedValue
        view.endEditing(true)
        defaults?.set(pinCheckbox.isSelected, forKey: Self.lastPinKey)
        defaults?.set(agentButton.agent.rawValue, forKey: Self.lastAgentKey)
        clearError()
        setCreating(true)
        Task {
            do {
                let session = try await client.createSession(
                    agent: agentButton.agent, cwd: cwd, pin: pinCheckbox.isSelected, createFolder: createFolder,
                    prompt: prompt, todo: todo, shell: shell, title: title,
                    mcpServersOff: mcpServersOff, modelValue: modelValue, effortValue: effortValue,
                    speedValue: speedValue
                )
                if session.status == .error {
                    setCreating(false)
                    errorLabel.show(session.error ?? "The session failed to start.")
                    return
                }
                defaults?.removeObject(forKey: Self.unsentTextKey)
                dismiss(animated: true) { [onCreated] in onCreated(session) }
            } catch let error as ServerError where error.status == 409 && !createFolder {
                setCreating(false)
                confirmCreateFolder(cwd, todo: todo)
            } catch {
                setCreating(false)
                errorLabel.show(error.localizedDescription)
            }
        }
    }

    private func confirmCreateFolder(_ cwd: String, todo: Bool) {
        let alert = UIAlertController(
            title: "This folder doesn't exist. Do you want to create it?",
            message: cwd,
            preferredStyle: .alert
        )
        alert.addAction(UIAlertAction(title: "Cancel", style: .cancel))
        let createAction = UIAlertAction(title: "Create Folder", style: .default) { [weak self] _ in
            self?.create(todo: todo, createFolder: true)
        }
        alert.addAction(createAction)
        alert.preferredAction = createAction
        present(alert, animated: true)
    }

    private func setCreating(_ creating: Bool) {
        isCreating = creating
        setFormSubmitting(creating, confirmTitle: creating ? "Starting…" : "Create")
        updateCreateButtons()
        agentButton.isEnabled = !creating
        configView.isUserInteractionEnabled = !creating
        folderField.isEnabled = !creating
        recentButton.isEnabled = !creating
        nameField.isEditable = !creating
        pinCheckbox.isEnabled = !creating
        mcpChecks.setEnabled(!creating)
    }
}
