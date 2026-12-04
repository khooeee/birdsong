import UIKit

final class SnoozeSessionViewController: UIViewController {
    private let client: BirdsongClient
    private let session: Session
    private let onSaved: () -> Void
    private let picker = UIDatePicker()
    private let errorLabel = FormErrorLabel()
    private lazy var saveButton = UIBarButtonItem(
        title: "Snooze", primaryAction: UIAction { [weak self] _ in self?.save() }
    )

    init(client: BirdsongClient, session: Session, onSaved: @escaping () -> Void) {
        self.client = client
        self.session = session
        self.onSaved = onSaved
        super.init(nibName: nil, bundle: nil)
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    override func viewDidLoad() {
        super.viewDidLoad()
        setUpFormSheet(title: "Snooze Session", confirm: saveButton)
        picker.datePickerMode = .dateAndTime
        picker.preferredDatePickerStyle = .inline
        picker.minimumDate = .now
        picker.date = session.snoozedUntil.map { Date(timeIntervalSince1970: $0 / 1000) }
            ?? .now.addingTimeInterval(24 * 60 * 60)
        picker.accessibilityLabel = "Re-pin at"

        let stack = UIStackView(arrangedSubviews: [UILabel.formLabel("Re-pin at (local time)"), picker, errorLabel])
        stack.axis = .vertical
        stack.spacing = 8
        embedFormStack(stack)
    }

    private func save() {
        let until = picker.date
        guard until > .now else {
            errorLabel.show("Choose a time in the future.")
            return
        }
        setSaving(true)
        errorLabel.isHidden = true
        Task { [weak self, client, session] in
            do {
                try await client.snoozeSession(session.id, until: until)
                guard let self else { return }
                dismiss(animated: true) { [onSaved] in onSaved() }
            } catch {
                guard let self else { return }
                setSaving(false)
                errorLabel.show(error.localizedDescription)
            }
        }
    }

    private func setSaving(_ saving: Bool) {
        saveButton.isEnabled = !saving
        navigationItem.leftBarButtonItem?.isEnabled = !saving
        picker.isEnabled = !saving
        navigationController?.isModalInPresentation = saving
    }
}
