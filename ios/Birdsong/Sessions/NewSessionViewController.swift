import UIKit

/// Starts a session in a folder on the paired Mac. A `!` first in the prompt switches it to the shell, as in the
/// composer: Create runs the command on the Mac in the new session.
final class NewSessionViewController: UIViewController {
    /// The Pin choice from the last session created, so the next one starts the same way.
    private static let lastPinKey = "newSession.lastPin"
    private static let lastPlanKey = "newSession.lastPlan"
    private static let lastAgentKey = "newSession.lastAgent"
    private let client: BirdsongClient
    private let onCreated: (Session) -> Void
    private let agentButton: AgentMenuButton
    private let folderField = UITextField.formField(label: "Session folder on Mac", placeholder: "/path/to/project")
    private let recentButton = RecentFoldersButton()
    /// The first prompt for agents that title sessions from it, otherwise the title.
    private let nameField = PlaceholderTextView()
    private let nameLabel = UILabel.formLabel("")
    private let pinCheckbox = UIButton.checkbox(title: "Pin")
    private let planCheckbox = UIButton.checkbox(title: "Plan")
    private let mcpChecks = McpServerChecks()
    private var planAgents: Set<SessionAgent>?
    private var loadingPlanAgents = true
    private var preferredPlan = UserDefaults.standard.bool(forKey: NewSessionViewController.lastPlanKey)
    private let errorLabel = FormErrorLabel()
    private var isCreating = false
    private var isShellMode = false
    private lazy var createButton = UIBarButtonItem(
        title: "Create",
        primaryAction: UIAction { [weak self] _ in self?.create() }
    )

    init(client: BirdsongClient, recent: [Session], onCreated: @escaping (Session) -> Void) {
        self.client = client
        self.onCreated = onCreated
        // Last agent picked on this device wins; fall back to the newest session's agent, then Claude.
        agentButton = AgentMenuButton(
            agent: UserDefaults.standard.string(forKey: Self.lastAgentKey).flatMap(SessionAgent.init(rawValue:))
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
        setUpFormSheet(title: "New Session", confirm: createButton)
        // Prominent bar buttons draw white text; the deeper light-mode terracotta keeps it legible in dark too.
        createButton.tintColor = UIColor(resource: .accent).resolvedColor(with: UITraitCollection(userInterfaceStyle: .light))

        agentButton.onPick = { [weak self] agent in
            UserDefaults.standard.set(agent.rawValue, forKey: Self.lastAgentKey)
            self?.updateNameField()
            self?.updatePlanCheckbox()
            self?.clearError()
        }

        folderField.clearButtonMode = .whileEditing
        folderField.returnKeyType = .go
        folderField.addAction(UIAction { [weak self] _ in self?.clearError() }, for: .editingChanged)
        folderField.addAction(UIAction { [weak self] _ in self?.create() }, for: .editingDidEndOnExit)

        recentButton.onPick = { [weak self] path in
            self?.folderField.text = path
            self?.clearError()
        }
        loadRecentFolders()
        let folderRow = UIStackView(arrangedSubviews: [folderField, recentButton])
        folderRow.spacing = 8
        NotificationCenter.default.addObserver(
            self, selector: #selector(nameChanged), name: UITextView.textDidChangeNotification, object: nameField
        )
        updateNameField()

        pinCheckbox.isSelected = UserDefaults.standard.bool(forKey: Self.lastPinKey)
        planCheckbox.changesSelectionAsPrimaryAction = false
        planCheckbox.addAction(UIAction { [weak self] _ in
            self?.preferredPlan.toggle()
            self?.updatePlanCheckbox()
        }, for: .primaryActionTriggered)
        updatePlanCheckbox()
        let checkSpacer = UIView()
        checkSpacer.setContentHuggingPriority(.init(1), for: .horizontal)
        let checks = UIStackView(arrangedSubviews: [planCheckbox, pinCheckbox, checkSpacer])
        checks.spacing = 16

        let agentLabel = UILabel.formLabel("Agent")
        let folderLabel = UILabel.formLabel("Session Folder on Mac")
        let stack = UIStackView(arrangedSubviews: [
            agentLabel, agentButton, folderLabel, folderRow, nameLabel, nameField, checks, mcpChecks, errorLabel,
        ])
        stack.axis = .vertical
        stack.spacing = 8
        stack.setCustomSpacing(20, after: agentButton)
        stack.setCustomSpacing(20, after: folderRow)
        stack.setCustomSpacing(20, after: checks)
        embedFormStack(stack)
        NSLayoutConstraint.activate([
            agentButton.heightAnchor.constraint(greaterThanOrEqualToConstant: 44),
            folderRow.heightAnchor.constraint(greaterThanOrEqualToConstant: 44),
            nameField.heightAnchor.constraint(greaterThanOrEqualToConstant: 88),
            checks.heightAnchor.constraint(greaterThanOrEqualToConstant: 44),
        ])
        clearError()
        Task {
            planAgents = try? await client.planningAgents()
            loadingPlanAgents = false
            updatePlanCheckbox()
        }
        Task {
            guard let choices = try? await client.sessionMcpChoices() else { return }
            mcpChecks.show(choices)
            mcpChecks.setEnabled(!isCreating)
        }
    }

    private var cwd: String {
        folderField.text ?? ""
    }

    private var planSupported: Bool { planAgents?.contains(agentButton.agent) == true }

    /// The command a `!` prompt runs, or nil for an ordinary prompt or a title; empty while only the `!` is typed.
    private var shellCommand: String? {
        agentButton.agent.generatesTitles ? ShellCommand.from(nameField.text) : nil
    }

    private var canCreate: Bool {
        !isCreating && !cwd.isEmpty && !(preferredPlan && loadingPlanAgents) && shellCommand != ""
    }

    private func updatePlanCheckbox() {
        planCheckbox.isHidden = planAgents == nil
        planCheckbox.isEnabled = !isCreating && planSupported
        planCheckbox.isSelected = planSupported && preferredPlan
        createButton.isEnabled = canCreate
    }

    @objc private func nameChanged() {
        if (shellCommand != nil) != isShellMode { updateNameField() }
        createButton.isEnabled = canCreate
    }

    /// Desktop's rule: agents that title sessions take the first prompt; the rest (Kilo, Muse Code, OpenCode, Pi) a title.
    private func updateNameField() {
        let asksPrompt = agentButton.agent.generatesTitles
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
            if !folderField.isEditing, (folderField.text ?? "") == (recentButton.folders.first ?? "") {
                folderField.text = absolute.first
            }
            recentButton.folders = absolute
            clearError()
        }
    }

    private func clearError() {
        errorLabel.isHidden = true
        createButton.isEnabled = canCreate
    }

    private func create(createFolder: Bool = false) {
        let cwd = cwd
        guard canCreate else { return }
        guard cwd.hasPrefix("/") else {
            errorLabel.show("Enter the full folder path on your Mac, starting with /.")
            return
        }
        let name = nameField.text.trimmingCharacters(in: .whitespacesAndNewlines)
        let asksPrompt = agentButton.agent.generatesTitles
        let shell = shellCommand
        let prompt = asksPrompt && shell == nil && !name.isEmpty ? name : nil
        let title = asksPrompt || name.isEmpty ? nil : name
        view.endEditing(true)
        UserDefaults.standard.set(pinCheckbox.isSelected, forKey: Self.lastPinKey)
        UserDefaults.standard.set(preferredPlan, forKey: Self.lastPlanKey)
        UserDefaults.standard.set(agentButton.agent.rawValue, forKey: Self.lastAgentKey)
        let plan: Bool? = planSupported ? preferredPlan : nil
        clearError()
        setCreating(true)
        Task {
            do {
                let session = try await client.createSession(
                    agent: agentButton.agent, cwd: cwd, pin: pinCheckbox.isSelected, createFolder: createFolder,
                    prompt: prompt, shell: shell, title: title, plan: plan,
                    mcpServersOff: mcpChecks.isHidden ? nil : mcpChecks.off
                )
                if session.status == .error {
                    setCreating(false)
                    errorLabel.show(session.error ?? "The session failed to start.")
                    return
                }
                dismiss(animated: true) { [onCreated] in onCreated(session) }
            } catch let error as ServerError where error.status == 409 && !createFolder {
                setCreating(false)
                confirmCreateFolder(cwd)
            } catch {
                setCreating(false)
                errorLabel.show(error.localizedDescription)
            }
        }
    }

    private func confirmCreateFolder(_ cwd: String) {
        let alert = UIAlertController(
            title: "This folder doesn't exist. Do you want to create it?",
            message: cwd,
            preferredStyle: .alert
        )
        alert.addAction(UIAlertAction(title: "Cancel", style: .cancel))
        let createAction = UIAlertAction(title: "Create Folder", style: .default) { [weak self] _ in
            self?.create(createFolder: true)
        }
        alert.addAction(createAction)
        alert.preferredAction = createAction
        present(alert, animated: true)
    }

    private func setCreating(_ creating: Bool) {
        isCreating = creating
        setFormSubmitting(creating, confirmTitle: creating ? "Starting…" : "Create")
        updatePlanCheckbox()
        agentButton.isEnabled = !creating
        folderField.isEnabled = !creating
        recentButton.isEnabled = !creating
        nameField.isEditable = !creating
        pinCheckbox.isEnabled = !creating
        mcpChecks.setEnabled(!creating)
    }
}
