import UIKit

/// A session's pending snoozes in the snooze form, each with a button that cancels it.
final class SnoozeListView: UIStackView {
    private var rows: [String: UIView] = [:]
    private var buttons: [UIButton] = []
    var onCancel: ((SessionSnooze) -> Void)?

    var isEmpty: Bool { rows.isEmpty }

    init(_ snoozes: [SessionSnooze]) {
        super.init(frame: .zero)
        axis = .vertical
        spacing = 8
        if !snoozes.isEmpty { addArrangedSubview(UILabel.formLabel("Pending snoozes")) }
        for snooze in snoozes {
            let row = row(for: snooze)
            rows[snooze.id] = row
            addArrangedSubview(row)
        }
        isHidden = snoozes.isEmpty
    }

    @available(*, unavailable)
    required init(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    func remove(_ snoozeId: String) {
        rows.removeValue(forKey: snoozeId)?.removeFromSuperview()
        isHidden = rows.isEmpty
    }

    func setEnabled(_ enabled: Bool) {
        buttons.forEach { $0.isEnabled = enabled }
    }

    private func row(for snooze: SessionSnooze) -> UIView {
        let title = UILabel()
        title.text = snooze.label
        title.font = .preferredFont(forTextStyle: .body)
        title.adjustsFontForContentSizeCategory = true
        title.numberOfLines = 0
        let text = UIStackView(arrangedSubviews: [title])
        text.axis = .vertical
        if let preview = promptPreview(snooze.prompts) {
            let prompt = UILabel()
            prompt.text = preview
            prompt.font = .preferredFont(forTextStyle: .footnote)
            prompt.adjustsFontForContentSizeCategory = true
            prompt.textColor = .secondaryLabel
            prompt.numberOfLines = 2
            text.addArrangedSubview(prompt)
        }
        let cancel = UIButton(type: .system)
        cancel.setImage(UIImage(systemName: "xmark.circle.fill"), for: .normal)
        cancel.tintColor = .secondaryLabel
        cancel.accessibilityLabel = "Cancel snooze: \(snooze.label)"
        cancel.addAction(UIAction { [weak self] _ in self?.onCancel?(snooze) }, for: .primaryActionTriggered)
        cancel.setContentHuggingPriority(.required, for: .horizontal)
        buttons.append(cancel)
        let row = UIStackView(arrangedSubviews: [text, cancel])
        row.alignment = .center
        row.spacing = 8
        return row
    }

    private func promptPreview(_ prompts: SnoozePrompts?) -> String? {
        let parts = [
            prompts?.prompt.map { "Prompt: \($0)" },
            prompts?.ifPassed.map { "If passed: \($0)" },
            prompts?.ifFailed.map { "If failed: \($0)" },
        ].compactMap { $0 }
        return parts.isEmpty ? nil : parts.joined(separator: " · ")
    }
}
