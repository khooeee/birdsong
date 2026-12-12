import UIKit

/// A session's snooze in the snooze form, with a button that cancels it. Hidden when there is none.
final class CurrentSnoozeView: UIStackView {
    private let cancelButton = UIButton(type: .system)
    var onCancel: (() -> Void)?

    init(_ snooze: SessionSnooze?) {
        super.init(frame: .zero)
        axis = .vertical
        spacing = 8
        isHidden = snooze == nil
        guard let snooze else { return }
        addArrangedSubview(UILabel.formLabel("Current snooze"))
        addArrangedSubview(row(for: snooze))
    }

    @available(*, unavailable)
    required init(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    func setEnabled(_ enabled: Bool) {
        cancelButton.isEnabled = enabled
    }

    private func row(for snooze: SessionSnooze) -> UIView {
        let title = UILabel()
        title.text = snooze.label
        title.font = .preferredFont(forTextStyle: .body)
        title.adjustsFontForContentSizeCategory = true
        title.numberOfLines = 0
        let text = UIStackView(arrangedSubviews: [title])
        text.axis = .vertical
        if let promptText = snooze.prompt {
            let prompt = UILabel()
            prompt.text = "Prompt: \(promptText)"
            prompt.font = .preferredFont(forTextStyle: .footnote)
            prompt.adjustsFontForContentSizeCategory = true
            prompt.textColor = .secondaryLabel
            prompt.numberOfLines = 2
            text.addArrangedSubview(prompt)
        }
        cancelButton.setImage(UIImage(systemName: "xmark.circle.fill"), for: .normal)
        cancelButton.tintColor = .secondaryLabel
        cancelButton.accessibilityLabel = "Cancel snooze: \(snooze.label)"
        cancelButton.addAction(UIAction { [weak self] _ in self?.onCancel?() }, for: .primaryActionTriggered)
        cancelButton.setContentHuggingPriority(.required, for: .horizontal)
        let row = UIStackView(arrangedSubviews: [text, cancelButton])
        row.alignment = .center
        row.spacing = 8
        return row
    }
}
