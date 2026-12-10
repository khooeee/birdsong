import UIKit

/// Lists a session's pending snoozes, each cancellable, and adds another.
final class SnoozeSessionViewController: UIViewController {
    private enum Trigger: CaseIterable {
        case time, session, checks, approval, merge

        var title: String {
            switch self {
            case .time: "a specific time"
            case .session: "another session finishes"
            case .checks: "GitHub PR checks finish"
            case .approval: "GitHub PR is approved"
            case .merge: "GitHub PR is merged/closed"
            }
        }

        /// The PR condition the Mac watches; nil when this trigger does not watch a PR.
        var pullRequestCondition: String? {
            switch self {
            case .checks: "checks"
            case .approval: "approval"
            case .merge: "merge"
            case .time, .session: nil
            }
        }
    }

    private let client: BirdsongClient
    private let session: Session
    private let prefill: PullRequestSnooze?
    private let onSaved: (Bool) -> Void
    private let triggerPicker = UIButton(configuration: .gray())
    private let picker = UIDatePicker()
    private let addHeading = UILabel()
    private let timeLabel = UILabel.formLabel("Pin at (local time)")
    private let pendingList: SnoozeListView
    private let pullRequestFields = SnoozePullRequestFields()
    private let afterSessionFields: SnoozeAfterSessionFields
    private let promptField = PlaceholderTextView()
    private let errorLabel = FormErrorLabel()
    private var isSaving = false
    private var loadedCandidates = false
    private var trigger = Trigger.time
    private var confirmTitle: String { pendingList.isEmpty ? "Snooze" : "Add Snooze" }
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
        pendingList = SnoozeListView(session.snoozes ?? [])
        afterSessionFields = SnoozeAfterSessionFields(sessions: sessions, excluding: session.id)
        super.init(nibName: nil, bundle: nil)
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    override func viewDidLoad() {
        super.viewDidLoad()
        setUpFormSheet(title: "Snoozes", confirm: saveButton)
        triggerPicker.configuration?.image = UIImage(systemName: "chevron.down")
        triggerPicker.configuration?.imagePlacement = .trailing
        triggerPicker.configuration?.imagePadding = 8
        triggerPicker.contentHorizontalAlignment = .fill
        triggerPicker.showsMenuAsPrimaryAction = true
        triggerPicker.accessibilityLabel = "Snooze until"
        picker.datePickerMode = .dateAndTime
        picker.preferredDatePickerStyle = .inline
        picker.minimumDate = .now
        picker.date = .now.addingTimeInterval(24 * 60 * 60)
        let wakeLabel = session.home == true ? "Wake at" : "Pin at"
        timeLabel.text = "\(wakeLabel) (local time)"
        picker.accessibilityLabel = wakeLabel
        promptField.placeholder = "Optional"
        promptField.accessibilityLabel = "Prompt"
        pullRequestFields.onChange = { [weak self] in
            self?.errorLabel.isHidden = true
            self?.updateSaveButton()
        }
        pendingList.onCancel = { [weak self] snooze in self?.cancel(snooze) }
        addHeading.text = "Add another snooze"
        addHeading.font = .preferredFont(forTextStyle: .headline)
        addHeading.adjustsFontForContentSizeCategory = true
        addHeading.accessibilityTraits = .header

        let stack = UIStackView(arrangedSubviews: [
            pendingList, addHeading, UILabel.formLabel("Snooze until"), triggerPicker, timeLabel, picker, pullRequestFields,
            afterSessionFields, UILabel.formLabel("Prompt"), promptField, errorLabel,
        ])
        stack.axis = .vertical
        stack.spacing = 8
        // Sets the new snooze form apart from the pending list above it.
        stack.setCustomSpacing(40, after: pendingList)
        embedFormStack(stack)
        updatePending()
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
        timeLabel.isHidden = !isTimed
        picker.isHidden = !isTimed
        pullRequestFields.isHidden = !watchesPullRequest
        afterSessionFields.isHidden = trigger != .session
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
        case .time: true
        case .checks, .approval, .merge: pullRequestFields.pullRequest != nil
        case .session: afterSessionFields.sessionId != nil
        }
        saveButton.isEnabled = !isSaving && chosen
    }

    private func save() {
        let until = picker.date
        let pullRequest = watchesPullRequest ? pullRequestFields.pullRequest : nil
        let afterSession = trigger == .session ? afterSessionFields.sessionId : nil
        let condition = trigger.pullRequestCondition ?? "checks"
        let rememberUrl = pullRequestFields.isPasting
        let prompt = promptField.text
        if isTimed && until <= .now {
            errorLabel.show("Choose a time in the future.")
            return
        }
        guard !isSaving, isTimed || pullRequest != nil || afterSession != nil else { return }
        setSaving(true)
        errorLabel.isHidden = true
        Task { [weak self, client, session] in
            do {
                let pinned: Bool
                if let afterSession {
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

    /// Cancels at once; cancelling the last snooze pins the session.
    private func cancel(_ snooze: SessionSnooze) {
        guard !isSaving else { return }
        setSaving(true)
        errorLabel.isHidden = true
        Task { [weak self, client, session] in
            do {
                let pinned = try await client.cancelSnooze(session.id, snoozeId: snooze.id)
                guard let self else { return }
                pendingList.remove(snooze.id)
                updatePending()
                setSaving(false)
                if pinned, session.home != true { onSaved(true) }
            } catch {
                guard let self else { return }
                setSaving(false)
                errorLabel.show(error.localizedDescription)
            }
        }
    }

    private func updatePending() {
        addHeading.isHidden = pendingList.isEmpty
        saveButton.title = confirmTitle
    }

    private func setSaving(_ saving: Bool) {
        isSaving = saving
        setFormSubmitting(saving, confirmTitle: saving ? "Saving…" : confirmTitle)
        pendingList.setEnabled(!saving)
        triggerPicker.isEnabled = !saving
        picker.isEnabled = !saving
        pullRequestFields.setEnabled(!saving)
        afterSessionFields.setEnabled(!saving)
        promptField.isEditable = !saving
        updateSaveButton()
    }
}
