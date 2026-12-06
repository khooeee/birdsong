import UIKit

final class SnoozeSessionViewController: UIViewController {
    private enum Trigger: CaseIterable {
        case time, checks, approval

        var title: String {
            switch self {
            case .time: "a specific time"
            case .checks: "GitHub PR checks finish"
            case .approval: "GitHub PR is approved"
            }
        }
    }

    private let client: BirdsongClient
    private let session: Session
    private let onSaved: (Bool) -> Void
    private let triggerPicker = UIButton(configuration: .gray())
    private let picker = UIDatePicker()
    private let timeLabel = UILabel.formLabel("Pin at (local time)")
    private let pullRequestFields: SnoozePullRequestFields
    private let promptFields: SnoozePromptFields
    private let errorLabel = FormErrorLabel()
    private var isSaving = false
    private var loadedCandidates = false
    private var trigger: Trigger
    private lazy var saveButton = UIBarButtonItem(
        title: "Snooze", primaryAction: UIAction { [weak self] _ in self?.save() }
    )

    init(client: BirdsongClient, session: Session, onSaved: @escaping (Bool) -> Void) {
        self.client = client
        self.session = session
        self.onSaved = onSaved
        trigger = session.snoozedPullRequest.map { $0.waitsForApproval ? .approval : .checks } ?? .time
        pullRequestFields = SnoozePullRequestFields(previousUrl: session.snoozedPullRequest?.url)
        promptFields = SnoozePromptFields(prompts: session.snoozePrompts)
        super.init(nibName: nil, bundle: nil)
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    override func viewDidLoad() {
        super.viewDidLoad()
        setUpFormSheet(title: "Snooze Session", confirm: saveButton)
        triggerPicker.configuration?.image = UIImage(systemName: "chevron.down")
        triggerPicker.configuration?.imagePlacement = .trailing
        triggerPicker.configuration?.imagePadding = 8
        triggerPicker.contentHorizontalAlignment = .fill
        triggerPicker.showsMenuAsPrimaryAction = true
        triggerPicker.accessibilityLabel = "Snooze until"
        picker.datePickerMode = .dateAndTime
        picker.preferredDatePickerStyle = .inline
        picker.minimumDate = .now
        picker.date = session.snoozedUntil.map { Date(timeIntervalSince1970: $0 / 1000) }
            ?? .now.addingTimeInterval(24 * 60 * 60)
        let wakeLabel = session.home == true ? "Wake at" : "Pin at"
        timeLabel.text = "\(wakeLabel) (local time)"
        picker.accessibilityLabel = wakeLabel
        pullRequestFields.onChange = { [weak self] in
            self?.errorLabel.isHidden = true
            self?.updateSaveButton()
        }

        let stack = UIStackView(arrangedSubviews: [
            UILabel.formLabel("Snooze until"), triggerPicker, timeLabel, picker, pullRequestFields, promptFields,
            errorLabel,
        ])
        stack.axis = .vertical
        stack.spacing = 8
        embedFormStack(stack)
        updateTrigger()
    }

    private var isTimed: Bool { trigger == .time }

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
        pullRequestFields.isHidden = isTimed
        promptFields.showChecks(trigger == .checks)
        errorLabel.isHidden = true
        updateSaveButton()
        guard !isTimed, !loadedCandidates else { return }
        loadedCandidates = true
        Task { [weak self, client, session] in
            let urls = (try? await client.snoozePullRequests(session.id)) ?? []
            self?.pullRequestFields.setCandidates(urls)
        }
    }

    private func updateSaveButton() {
        saveButton.isEnabled = !isSaving && (isTimed || pullRequestFields.pullRequest != nil)
    }

    private func save() {
        let until = picker.date
        let pullRequest = isTimed ? nil : pullRequestFields.pullRequest
        let waitForApproval = trigger == .approval
        let prompts = promptFields.prompts(checks: trigger == .checks)
        if isTimed && until <= .now {
            errorLabel.show("Choose a time in the future.")
            return
        }
        guard !isSaving, isTimed || pullRequest != nil else { return }
        setSaving(true)
        errorLabel.isHidden = true
        Task { [weak self, client, session] in
            do {
                let pinned: Bool
                if let pullRequest {
                    pinned = try await client.snoozeSession(
                        session.id, pullRequest: pullRequest.url, waitForApproval: waitForApproval, prompts: prompts
                    )
                } else {
                    pinned = try await client.snoozeSession(session.id, until: until, prompts: prompts)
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

    private func setSaving(_ saving: Bool) {
        isSaving = saving
        setFormSubmitting(saving, confirmTitle: saving ? "Saving…" : "Snooze")
        triggerPicker.isEnabled = !saving
        picker.isEnabled = !saving
        pullRequestFields.setEnabled(!saving)
        promptFields.setEnabled(!saving)
        updateSaveButton()
    }
}
