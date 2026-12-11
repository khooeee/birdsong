import UIKit

/// Picks when a timed snooze ends. The presets beside the label jump a day, a week or a month from today.
final class SnoozeTimeFields: UIStackView {
    private let picker = UIDatePicker()
    private let labelRow = UIStackView()
    private var presetButtons: [UIButton] = []

    var date: Date { picker.date }

    init(label: String) {
        super.init(frame: .zero)
        axis = .vertical
        spacing = 8
        picker.datePickerMode = .dateAndTime
        picker.preferredDatePickerStyle = .inline
        picker.minimumDate = .now
        picker.date = .now.addingTimeInterval(24 * 60 * 60)
        picker.accessibilityLabel = label

        presetButtons = [
            presetButton("1 day", DateComponents(day: 1)),
            presetButton("1 week", DateComponents(day: 7)),
            presetButton("1 month", DateComponents(month: 1)),
        ]
        let presets = UIStackView(arrangedSubviews: presetButtons)
        presets.spacing = 8
        presets.setContentHuggingPriority(.required, for: .horizontal)
        [UILabel.formLabel(label), presets].forEach(labelRow.addArrangedSubview)
        labelRow.spacing = 8
        updateLabelRow()
        registerForTraitChanges([UITraitPreferredContentSizeCategory.self]) { (view: Self, _) in view.updateLabelRow() }
        [labelRow, picker].forEach(addArrangedSubview)
    }

    @available(*, unavailable)
    required init(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    func setEnabled(_ enabled: Bool) {
        picker.isEnabled = enabled
        presetButtons.forEach { $0.isEnabled = enabled }
    }

    /// The largest text sizes don't fit the label and presets side by side.
    private func updateLabelRow() {
        let stacked = traitCollection.preferredContentSizeCategory.isAccessibilityCategory
        labelRow.axis = stacked ? .vertical : .horizontal
        labelRow.alignment = stacked ? .leading : .center
    }

    private func presetButton(_ title: String, _ offset: DateComponents) -> UIButton {
        var config = UIButton.Configuration.gray()
        config.title = title
        config.buttonSize = .small
        let button = UIButton(configuration: config, primaryAction: UIAction { [weak self] _ in self?.jump(offset) })
        button.accessibilityLabel = "\(title) from today"
        button.setContentCompressionResistancePriority(.required, for: .horizontal)
        return button
    }

    /// Moves to `offset` from today, keeping the picker's time of day.
    private func jump(_ offset: DateComponents) {
        let calendar = Calendar.current
        let time = calendar.dateComponents([.hour, .minute], from: picker.date)
        guard let day = calendar.date(byAdding: offset, to: .now),
              let date = calendar.date(bySettingHour: time.hour ?? 0, minute: time.minute ?? 0, second: 0, of: day)
        else { return }
        picker.setDate(date, animated: true)
    }
}
