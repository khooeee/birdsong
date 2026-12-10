import UIKit

final class SnoozePullRequestFields: UIStackView {
    private var selection: GitHubPullRequest?
    private var usesPaste = false
    private var candidates: [GitHubPullRequest] = []
    private let menuButton = UIButton(configuration: .gray())
    private let urlField = UITextField()
    private let openButton = UIButton(type: .system)
    var onChange: (() -> Void)?

    var isPasting: Bool { usesPaste || candidates.isEmpty && selection == nil }

    var pullRequest: GitHubPullRequest? {
        if isPasting {
            return GitHubPullRequest(urlField.text ?? "")
        }
        return selection ?? candidates.first
    }

    init() {
        super.init(frame: .zero)

        axis = .vertical
        spacing = 8
        menuButton.configuration?.image = UIImage(systemName: "chevron.down")
        menuButton.configuration?.imagePlacement = .trailing
        menuButton.configuration?.imagePadding = 8
        menuButton.contentHorizontalAlignment = .fill
        menuButton.showsMenuAsPrimaryAction = true
        menuButton.accessibilityLabel = "Pull request"

        urlField.borderStyle = .roundedRect
        urlField.placeholder = "https://github.com/owner/repo/pull/123"
        urlField.accessibilityLabel = "GitHub pull request URL"
        urlField.keyboardType = .URL
        urlField.autocapitalizationType = .none
        urlField.autocorrectionType = .no
        urlField.font = .preferredFont(forTextStyle: .body)
        urlField.adjustsFontForContentSizeCategory = true
        urlField.addAction(UIAction { [weak self] _ in
            self?.usesPaste = true
            self?.update()
        }, for: .editingChanged)

        openButton.setTitle("Open URL", for: .normal)
        openButton.contentHorizontalAlignment = .leading
        openButton.addAction(UIAction { [weak self] _ in
            guard let url = self?.pullRequest?.url else { return }
            UIApplication.shared.open(url)
        }, for: .touchUpInside)

        [UILabel.formLabel("Pull request"), menuButton, urlField, openButton].forEach(addArrangedSubview)
        setCandidates([])
    }

    @available(*, unavailable)
    required init(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    func setCandidates(_ urls: [String]) {
        candidates = urls.compactMap(GitHubPullRequest.init)
        update()
    }

    /// Chooses `pr` from `urls`, or as if pasted when it isn't among them.
    func choose(_ pr: GitHubPullRequest, from urls: [String]) {
        candidates = urls.compactMap(GitHubPullRequest.init)
        usesPaste = !candidates.contains(pr)
        if usesPaste { urlField.text = pr.url.absoluteString } else { selection = pr }
        update()
    }

    func setEnabled(_ enabled: Bool) {
        menuButton.isEnabled = enabled
        urlField.isEnabled = enabled
        openButton.isEnabled = enabled
    }

    private func update() {
        let selected = usesPaste ? nil : selection ?? candidates.first
        let pasteTitle = "Paste a URL…"
        menuButton.configuration?.title = selected?.label ?? pasteTitle
        menuButton.accessibilityValue = selected?.label ?? pasteTitle
        let choices = candidates.map { pr in
            UIAction(title: pr.label, state: pr == selected ? .on : .off) { [weak self] _ in
                guard let self else { return }
                usesPaste = false
                selection = pr
                urlField.resignFirstResponder()
                update()
            }
        }
        let paste = UIAction(title: pasteTitle, state: selected == nil ? .on : .off) { [weak self] _ in
            guard let self else { return }
            usesPaste = true
            update()
            urlField.becomeFirstResponder()
        }
        menuButton.menu = UIMenu(children: choices + [paste])
        menuButton.isHidden = candidates.isEmpty
        urlField.isHidden = selected != nil
        openButton.isHidden = pullRequest == nil
        onChange?()
    }
}
