import UIKit

/// The issue a snooze waits on to change, with a button that opens it once the URL is valid.
final class SnoozeIssueFields: UIStackView {
    private lazy var urlField = UITextField.gitHubUrl(
        label: "GitHub issue URL", placeholder: "https://github.com/owner/repo/issues/123"
    ) { [weak self] in self?.update() }
    private lazy var openButton = UIButton.openUrl { [weak self] in self?.issue?.url }
    var onChange: (() -> Void)?

    var issue: GitHubLink? { .issue(urlField.text ?? "") }

    init() {
        super.init(frame: .zero)
        axis = .vertical
        spacing = 8
        [UILabel.formLabel("GitHub issue URL"), urlField, openButton].forEach(addArrangedSubview)
        openButton.isHidden = true
    }

    @available(*, unavailable)
    required init(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    func setEnabled(_ enabled: Bool) {
        urlField.isEnabled = enabled
        openButton.isEnabled = enabled
    }

    private func update() {
        openButton.isHidden = issue == nil
        onChange?()
    }
}
