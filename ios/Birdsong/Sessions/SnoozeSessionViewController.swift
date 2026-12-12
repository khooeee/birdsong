import UIKit

/// Snoozes a session, or shows its snooze, cancellable, and replaces it.
final class SnoozeSessionViewController: UIViewController {
    private enum Trigger: CaseIterable {
        case manual, time, session, checks, approval, merge, commitStatus

        var title: String {
            switch self {
            case .manual: "I wake it"
            case .time: "a specific time"
            case .session: "another session finishes"
            case .checks: "GitHub PR checks finish"
            case .approval: "GitHub PR is approved"
            case .merge: "GitHub PR is merged/closed"
            case .commitStatus: "GitHub commit status changes"
            }
        }

        /// The PR condition the Mac watches; nil when this trigger does not watch a PR.
        var pullRequestCondition: String? {
            switch self {
            case .checks: "checks"
            case .approval: "approval"
            case .merge: "merge"
            case .commitStatus: "commitStatus"
            case .manual, .time, .session: nil
            }
        }
    }

    private let client: BirdsongClient
    private let session: Session
    private let prefill: PullRequestSnooze?
    private let onSaved: (Bool) -> Void
    private let triggerPicker = UIButton(configuration: .gray())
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
    private var trigger = Trigger.manual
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
        triggerPicker.configuration?.image = UIImage(systemName: "chevron.down")
        triggerPicker.configuration?.imagePlacement = .trailing
        triggerPicker.configuration?.imagePadding = 8
        triggerPicker.contentHorizontalAlignment = .fill
        triggerPicker.showsMenuAsPrimaryAction = true
        triggerPicker.accessibilityLabel = "Snooze until"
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

        let stack = UIStackView(arrangedSubviews: [
            currentSnooze, addHeading, UILabel.formLabel("Snooze until"), triggerPicker, groupFields, timeFields, pullRequestFields,
            afterSessionFields, promptLabel, promptField, errorLabel,
        ])
        stack.axis = .vertical
        stack.spacing = 8
        // Sets the replacing form apart from the current snooze above it.
        stack.setCustomSpacing(40, after: currentSnooze)
        embedFormStack(stack)
        updateCurrentSnooze()
        if let prefill, let pr = GitHubPullRequest(prefill.url) {
            trigger = Trigger.allCases.first { $0.pullRequestCondition == prefill.condition } ?? .checks
            pullRequestFields.choose(pr, from: session.pullRequestUrls ?? [])
        }
        updateTrigger()
    }

    private var isTimed: Bool { trigger == .time }
    private var watchesPullRequest: Bool { trigger.pullRequestCondition != nil }

    private func updateTrigger() {
        triggerPicker.configuration?.title = trigger.title
        triggerPicker.accessibilityValue = trigger.title
        triggerPicker.menu = UIMenu(children: Trigger.allCases.map { choice in
            UIAction(title: choice.title, state: choice == trigger ? .on : .off) { [weak self] _ in
                self?.trigger = choice
                self?.updateTrigger()
            }
        })
        if isTimed { view.endEditing(true) }
        timeFields.isHidden = !isTimed
        pullRequestFields.isHidden = !watchesPullRequest
        afterSessionFields.isHidden = trigger != .session
        groupFields.isHidden = trigger != .manual
        promptLabel.isHidden = trigger == .manual
        promptField.isHidden = trigger == .manual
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
        let chosen = switch trigger {
        case .manual: groupFields.group != nil
        case .time: true
        case .checks, .approval, .merge, .commitStatus: pullRequestFields.pullRequest != nil
        case .session: afterSessionFields.sessionId != nil
        }
        saveButton.isEnabled = !isSaving && chosen
    }

    private func save() {
        let until = timeFields.date
        let pullRequest = watchesPullRequest ? pullRequestFields.pullRequest : nil
        let afterSession = trigger == .session ? afterSessionFields.sessionId : nil
        let group = trigger == .manual ? groupFields.group : nil
        let condition = trigger.pullRequestCondition ?? "checks"
        let rememberUrl = pullRequestFields.isPasting
        let prompt = promptField.text
        if isTimed && until <= .now {
            errorLabel.show("Choose a time in the future.")
            return
        }
        guard !isSaving, isTimed || pullRequest != nil || afterSession != nil || group != nil else { return }
        setSaving(true)
        errorLabel.isHidden = true
        Task { [weak self, client, session] in
            do {
                let pinned: Bool
                if let group {
                    pinned = try await client.snoozeSession(session.id, group: group)
                    self?.groupFields.remember(group)
                } else if let afterSession {
                    pinned = try await client.snoozeSession(session.id, afterSession: afterSession, prompt: prompt)
                } else if let pullRequest {
                    pinned = try await client.snoozeSession(
                        session.id, pullRequest: pullRequest.url, condition: condition, prompt: prompt, rememberUrl: rememberUrl
                    )
                } else {
                    pinned = try await client.snoozeSession(session.id, until: until, prompt: prompt)
                }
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
        addHeading.isHidden = currentSnooze.isHidden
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
