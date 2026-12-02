import UIKit

/// Adds one reminder on the Mac, due at a picked local date and time.
final class NewReminderViewController: UIViewController {
    private let client: BirdsongClient
    private let onSaved: () -> Void
    private let messageField = PlaceholderTextView()
    private let duePicker = UIDatePicker()
    private let errorLabel = UILabel()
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
        title = "New Reminder"
        view.backgroundColor = UIColor(resource: .canvas)
        navigationItem.leftBarButtonItem = UIBarButtonItem(
            systemItem: .cancel, primaryAction: UIAction { [weak self] _ in self?.dismiss(animated: true) }
        )
        saveButton.style = .prominent
        navigationItem.rightBarButtonItem = saveButton

        messageField.accessibilityLabel = "Message"
        messageField.placeholder = "Remind me to…"
        duePicker.datePickerMode = .dateAndTime
        duePicker.preferredDatePickerStyle = .inline
        duePicker.date = Date.now.addingTimeInterval(15 * 60)
        duePicker.minimumDate = Date.now
        duePicker.accessibilityLabel = "Due at"

        errorLabel.numberOfLines = 0
        errorLabel.font = .preferredFont(forTextStyle: .footnote)
        errorLabel.textColor = .systemRed
        errorLabel.isHidden = true

        let stack = UIStackView(arrangedSubviews: [
            Self.label("Message"), messageField, Self.label("Due at (local time)"), duePicker, errorLabel,
        ])
        stack.axis = .vertical
        stack.spacing = 8
        stack.setCustomSpacing(20, after: messageField)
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
            messageField.heightAnchor.constraint(greaterThanOrEqualToConstant: 88),
        ])
    }

    private static func label(_ text: String) -> UILabel {
        let label = UILabel()
        label.text = text
        label.font = .preferredFont(forTextStyle: .headline)
        label.adjustsFontForContentSizeCategory = true
        return label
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
                errorLabel.text = error.localizedDescription
                errorLabel.isHidden = false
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
