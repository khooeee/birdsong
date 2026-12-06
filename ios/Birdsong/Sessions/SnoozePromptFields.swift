import UIKit

/// The optional prompts sent when a snooze ends: one per result while waiting for checks, otherwise one.
final class SnoozePromptFields: UIStackView {
    private let prompt = PlaceholderTextView()
    private let ifPassed = PlaceholderTextView()
    private let ifFailed = PlaceholderTextView()
    private let promptLabel = UILabel.formLabel("Prompt")
    private let checksViews: [UIView]

    init(prompts: SnoozePrompts?) {
        let passedLabel = UILabel.formLabel("Prompt if passed")
        let failedLabel = UILabel.formLabel("Prompt if failed")
        checksViews = [passedLabel, ifPassed, failedLabel, ifFailed]
        super.init(frame: .zero)
        axis = .vertical
        spacing = 8
        for (view, label, text) in [
            (prompt, promptLabel, prompts?.prompt), (ifPassed, passedLabel, prompts?.ifPassed),
            (ifFailed, failedLabel, prompts?.ifFailed),
        ] {
            view.placeholder = "Optional"
            view.text = text ?? ""
            view.accessibilityLabel = label.text
            addArrangedSubview(label)
            addArrangedSubview(view)
        }
    }

    @available(*, unavailable)
    required init(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    func showChecks(_ checks: Bool) {
        promptLabel.isHidden = checks
        prompt.isHidden = checks
        checksViews.forEach { $0.isHidden = !checks }
    }

    /// The prompts for the chosen trigger; the Mac drops empty ones.
    func prompts(checks: Bool) -> SnoozePrompts {
        checks ? SnoozePrompts(ifPassed: ifPassed.text, ifFailed: ifFailed.text) : SnoozePrompts(prompt: prompt.text)
    }

    func setEnabled(_ enabled: Bool) {
        [prompt, ifPassed, ifFailed].forEach { $0.isEditable = enabled }
    }
}
