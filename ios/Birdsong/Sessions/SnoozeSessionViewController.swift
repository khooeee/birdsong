import UIKit

final class SnoozeSessionViewController: UIViewController {
    private enum Trigger: Int {
        case time, pullRequest
    }

    private let client: BirdsongClient
    private let session: Session
    private let canUseTime: Bool
    private let onSaved: (Bool) -> Void
    private let triggerPicker = UISegmentedControl(items: ["a specific time", "PR checks finish"])
    private let picker = UIDatePicker()
    private let timeLabel = UILabel.formLabel("Re-pin at (local time)")
    private let pullRequestFields: SnoozePullRequestFields
    private let errorLabel = FormErrorLabel()
    private var isSaving = false
    private var loadedCandidates = false
    private lazy var saveButton = UIBarButtonItem(
        title: "Snooze", primaryAction: UIAction { [weak self] _ in self?.save() }
    )

    init(client: BirdsongClient, session: Session, pinned: Bool, onSaved: @escaping (Bool) -> Void) {
        self.client = client
        self.session = session
        self.onSaved = onSaved
        canUseTime = pinned || session.snoozedUntil != nil || session.snoozedPullRequest?.repin == true
        pullRequestFields = SnoozePullRequestFields(previousUrl: session.snoozedPullRequest?.url)
        super.init(nibName: nil, bundle: nil)
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    override func viewDidLoad() {
        super.viewDidLoad()
        setUpFormSheet(title: "Snooze Session", confirm: saveButton)
        triggerPicker.setEnabled(canUseTime, forSegmentAt: Trigger.time.rawValue)
        triggerPicker.selectedSegmentIndex = (canUseTime && session.snoozedPullRequest == nil
            ? Trigger.time : Trigger.pullRequest).rawValue
        triggerPicker.addAction(UIAction { [weak self] _ in self?.updateTrigger() }, for: .valueChanged)
        picker.datePickerMode = .dateAndTime
        picker.preferredDatePickerStyle = .inline
        picker.minimumDate = .now
        picker.date = session.snoozedUntil.map { Date(timeIntervalSince1970: $0 / 1000) }
            ?? .now.addingTimeInterval(24 * 60 * 60)
        picker.accessibilityLabel = "Re-pin at"
        pullRequestFields.onChange = { [weak self] in
            self?.errorLabel.isHidden = true
            self?.updateSaveButton()
        }

        let stack = UIStackView(arrangedSubviews: [
            UILabel.formLabel("Snooze until"), triggerPicker, timeLabel, picker, pullRequestFields, errorLabel,
        ])
        stack.axis = .vertical
        stack.spacing = 8
        embedFormStack(stack)
        updateTrigger()
    }

    private var isTimed: Bool { triggerPicker.selectedSegmentIndex == Trigger.time.rawValue }

    private func updateTrigger() {
        if isTimed { view.endEditing(true) }
        timeLabel.isHidden = !isTimed
        picker.isHidden = !isTimed
        pullRequestFields.isHidden = isTimed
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
                    pinned = try await client.snoozeSession(session.id, pullRequest: pullRequest.url)
                } else {
                    pinned = try await client.snoozeSession(session.id, until: until)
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
        updateSaveButton()
    }
}
