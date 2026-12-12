import UIKit

/// Snoozes a session, or shows its snooze, cancellable, and replaces it.
final class SnoozeSessionViewController: UIViewController {
    private let client: BirdsongClient
    private let session: Session
    private let prefill: PullRequestSnooze?
    private let onSaved: (Bool) -> Void
    private let triggerPicker = UIButton.formMenu(label: "Snooze until")
    private let addHeading = UILabel()
    private let currentSnooze: CurrentSnoozeView
    private let timeFields: SnoozeTimeFields
    private let pullRequestFields = SnoozePullRequestFields()
    private let afterSessionFields: SnoozeAfterSessionFields
    private let groupFields: SnoozeGroupFields
    private let promptLabel = UILabel.formLabel("Prompt")
    private let promptField = PlaceholderTextView()
    private let errorLabel = FormErrorLabel()
    private var isSaving = false
    private var loadedCandidates = false
    private var trigger: SnoozeType?
    private let triggerLabel = UILabel.formLabel("Snooze until")
    private let noTypes = UILabel.formLabel("")
    private var confirmTitle: String { currentSnooze.isHidden ? "Snooze" : "Replace Snooze" }
    private lazy var saveButton = UIBarButtonItem(
        title: confirmTitle, primaryAction: UIAction { [weak self] _ in self?.save() }
    )

    /// `sessions` are the rail's sessions, which this one can wait for. `prefill` starts the form on a pull request
    /// and condition.
    init(
        client: BirdsongClient, session: Session, sessions: [Session], prefill: PullRequestSnooze? = nil,
        onSaved: @escaping (Bool) -> Void
    ) {
        self.client = client
        self.session = session
        self.prefill = prefill
        trigger = client.snoozeTypes?.first { $0.key == prefill?.condition } ?? client.snoozeTypes?.first
        self.onSaved = onSaved
        currentSnooze = CurrentSnoozeView(session.snooze)
        timeFields = SnoozeTimeFields(label: session.home == true ? "Wake at" : "Pin at")
        afterSessionFields = SnoozeAfterSessionFields(sessions: sessions, excluding: session.id)
        groupFields = SnoozeGroupFields(groups: sessions.snoozeGroups)
        super.init(nibName: nil, bundle: nil)
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    override func viewDidLoad() {
        super.viewDidLoad()
        setUpFormSheet(title: "Snooze", confirm: saveButton)
        promptField.placeholder = "Optional"
        promptField.accessibilityLabel = "Prompt"
        pullRequestFields.onChange = { [weak self] in
            self?.errorLabel.isHidden = true
            self?.updateSaveButton()
        }
        groupFields.onChange = { [weak self] in
            self?.errorLabel.isHidden = true
            self?.updateSaveButton()
        }
        currentSnooze.onCancel = { [weak self] in self?.cancel() }
        addHeading.text = "Replace it"
        addHeading.font = .preferredFont(forTextStyle: .headline)
        addHeading.adjustsFontForContentSizeCategory = true
        addHeading.accessibilityTraits = .header

        noTypes.numberOfLines = 0
        NotificationCenter.default.addObserver(
            self, selector: #selector(refreshTypes), name: BirdsongClient.snoozeTypesChanged, object: client
        )
        let stack = UIStackView(arrangedSubviews: [
            currentSnooze, noTypes, addHeading, triggerLabel, triggerPicker, groupFields, timeFields, pullRequestFields,
            afterSessionFields, promptLabel, promptField, errorLabel,
        ])
        stack.axis = .vertical
        stack.spacing = 8
        // Sets the replacing form apart from the current snooze above it.
        stack.setCustomSpacing(40, after: currentSnooze)
        embedFormStack(stack)
        if let prefill, let pr = GitHubPullRequest(prefill.url) {
            pullRequestFields.choose(pr, from: session.pullRequestUrls ?? [])
        }
        updateTrigger()
    }

    @objc private func refreshTypes() {
        let choices = client.snoozeTypes ?? []
        trigger = choices.first { $0.type == trigger?.type } ?? choices.first
        updateTrigger()
    }

    private var isTimed: Bool { trigger?.kind == "time" }
    private var watchesPullRequest: Bool { trigger?.kind == "pullRequest" }

    private func updateTrigger() {
        noTypes.isHidden = trigger != nil
        noTypes.text = client.snoozeTypes == nil ? "Connect to an updated desktop to see snooze types."
            : "Enable a type in desktop Settings → Scheduling → Snoozes."
        triggerLabel.isHidden = trigger == nil
        triggerPicker.isHidden = trigger == nil
        updateCurrentSnooze()
        triggerPicker.showSelection(trigger?.label ?? "")
        triggerPicker.menu = UIMenu(children: (client.snoozeTypes ?? []).map { choice in
            UIAction(title: choice.label, state: choice == trigger ? .on : .off) { [weak self] _ in
                self?.trigger = choice
                self?.updateTrigger()
            }
        })
        if isTimed { view.endEditing(true) }
        timeFields.isHidden = !isTimed
        pullRequestFields.isHidden = !watchesPullRequest
        afterSessionFields.isHidden = trigger?.kind != "session"
        groupFields.isHidden = trigger?.kind != "manual"
        promptLabel.isHidden = trigger == nil || trigger?.kind == "manual"
        promptField.isHidden = trigger == nil || trigger?.kind == "manual"
        errorLabel.isHidden = true
        updateSaveButton()
        guard watchesPullRequest, !loadedCandidates else { return }
        loadedCandidates = true
        Task { [weak self, client, session] in
            guard let urls = try? await client.snoozePullRequests(session.id) else { return }
            self?.pullRequestFields.setCandidates(urls)
        }
    }

    private func updateSaveButton() {
        saveButton.isEnabled = !isSaving && inputs != nil
    }

    private var inputs: [String: String]? {
        switch trigger?.kind {
        case "manual": groupFields.group.map { ["group": $0] }
        case "time": ["at": timeFields.date.ISO8601Format()]
        case "pullRequest": pullRequestFields.pullRequest.map { ["url": $0.url.absoluteString] }
        case "session": afterSessionFields.sessionId.map { ["afterSessionId": $0] }
        default: nil
        }
    }

    private func save() {
        guard !isSaving, let trigger, let inputs else { return }
        if isTimed && timeFields.date <= .now {
            errorLabel.show("Choose a time in the future.")
            return
        }
        let rememberUrl = watchesPullRequest ? pullRequestFields.isPasting : nil
        let prompt = trigger.kind == "manual" ? nil : promptField.text
        setSaving(true)
        errorLabel.isHidden = true
        Task { [weak self, client, session] in
            do {
                let pinned = try await client.snoozeSession(
                    session.id, type: trigger.type, inputs: inputs, prompt: prompt, rememberUrl: rememberUrl
                )
                if let group = inputs["group"] { self?.groupFields.remember(group) }
                guard let self else { return }
                dismiss(animated: true) { [onSaved] in onSaved(pinned) }
            } catch {
                guard let self else { return }
                setSaving(false)
                errorLabel.show(error.localizedDescription)
            }
        }
    }

    /// Cancels at once, which pins the session.
    private func cancel() {
        guard !isSaving else { return }
        setSaving(true)
        errorLabel.isHidden = true
        Task { [weak self, client, session] in
            do {
                let pinned = try await client.cancelSnooze(session.id)
                guard let self else { return }
                currentSnooze.isHidden = true
                updateCurrentSnooze()
                setSaving(false)
                if pinned, session.home != true { onSaved(true) }
            } catch {
                guard let self else { return }
                setSaving(false)
                errorLabel.show(error.localizedDescription)
            }
        }
    }

    private func updateCurrentSnooze() {
        addHeading.isHidden = currentSnooze.isHidden || trigger == nil
        saveButton.title = confirmTitle
    }

    private func setSaving(_ saving: Bool) {
        isSaving = saving
        setFormSubmitting(saving, confirmTitle: saving ? "Saving…" : confirmTitle)
        currentSnooze.setEnabled(!saving)
        triggerPicker.isEnabled = !saving
        timeFields.setEnabled(!saving)
        pullRequestFields.setEnabled(!saving)
        afterSessionFields.setEnabled(!saving)
        groupFields.setEnabled(!saving)
        promptField.isEditable = !saving
        updateSaveButton()
    }
}
