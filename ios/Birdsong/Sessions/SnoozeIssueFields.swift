import UIKit

/// The issue a snooze waits on to change, with a button that opens it once the URL is valid.
final class SnoozeIssueFields: UIStackView {
    private let urlField = UITextField()
    private let openButton = UIButton(type: .system)
    var onChange: (() -> Void)?

    var issue: GitHubIssue? { GitHubIssue(urlField.text ?? "") }

    init() {
        super.init(frame: .zero)
        axis = .vertical
        spacing = 8

        urlField.borderStyle = .roundedRect
        urlField.placeholder = "https://github.com/owner/repo/issues/123"
        urlField.accessibilityLabel = "GitHub issue URL"
        urlField.keyboardType = .URL
        urlField.autocapitalizationType = .none
        urlField.autocorrectionType = .no
        urlField.font = .preferredFont(forTextStyle: .body)
        urlField.adjustsFontForContentSizeCategory = true
        urlField.addAction(UIAction { [weak self] _ in self?.update() }, for: .editingChanged)

        openButton.setTitle("Open URL", for: .normal)
        openButton.contentHorizontalAlignment = .leading
        openButton.addAction(UIAction { [weak self] _ in
            guard let url = self?.issue?.url else { return }
            UIApplication.shared.open(url)
        }, for: .touchUpInside)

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
