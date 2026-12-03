import UIKit

/// Adds one reminder on the Mac, due at a picked local date and time.
final class NewReminderViewController: UIViewController {
    private let client: BirdsongClient
    private let onSaved: () -> Void
    private let messageField = PlaceholderTextView()
    private let duePicker = UIDatePicker()
    private let errorLabel = FormErrorLabel()
    private var saving = false
    private lazy var saveButton = UIBarButtonItem(
        title: "Save", primaryAction: UIAction { [weak self] _ in self?.save() }
    )

    init(client: BirdsongClient, onSaved: @escaping () -> Void) {
        self.client = client
        self.onSaved = onSaved
        super.init(nibName: nil, bundle: nil)
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    override func viewDidLoad() {
        super.viewDidLoad()
        setUpFormSheet(title: "New Reminder", confirm: saveButton)

        messageField.accessibilityLabel = "Message"
        messageField.placeholder = "Remind me to…"
        duePicker.datePickerMode = .dateAndTime
        duePicker.preferredDatePickerStyle = .inline
        duePicker.date = Date.now.addingTimeInterval(15 * 60)
        duePicker.minimumDate = Date.now
        duePicker.accessibilityLabel = "Due at"

        let stack = UIStackView(arrangedSubviews: [
            UILabel.formLabel("Message"), messageField, UILabel.formLabel("Due at (local time)"), duePicker, errorLabel,
        ])
        stack.axis = .vertical
        stack.spacing = 8
        stack.setCustomSpacing(20, after: messageField)
        embedFormStack(stack)
        messageField.heightAnchor.constraint(greaterThanOrEqualToConstant: 88).isActive = true
    }

    private func save() {
        let message = messageField.text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !saving, !message.isEmpty else { return }
        let dueAt = Self.isoString(duePicker.date)
        saving = true
        saveButton.isEnabled = false
        errorLabel.isHidden = true
        Task { [weak self, client] in
            do {
                _ = try await client.addReminder(message: message, dueAt: dueAt)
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

    /// ISO 8601 with the phone's UTC offset, e.g. 2026-11-13T15:00:00-08:00, as the Mac writes.
    static func isoString(_ date: Date) -> String {
        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withInternetDateTime]
        formatter.timeZone = .current
        return formatter.string(from: date)
    }
}
