import UIKit

final class SnoozePullRequestFields: UIStackView {
    private var selection: GitHubLink?
    private var usesPaste = false
    private var candidates: [GitHubLink] = []
    private let menuButton = UIButton.formMenu(label: "Pull request")
    private lazy var urlField = UITextField.gitHubUrl(
        label: "GitHub pull request URL", placeholder: "https://github.com/owner/repo/pull/123"
    ) { [weak self] in
        self?.usesPaste = true
        self?.update()
    }
    private lazy var openButton = UIButton.openUrl { [weak self] in self?.pullRequest?.url }
    var onChange: (() -> Void)?

    var isPasting: Bool { usesPaste || candidates.isEmpty && selection == nil }

    var pullRequest: GitHubLink? {
        if isPasting {
            return .pullRequest(urlField.text ?? "")
        }
        return selection ?? candidates.first
    }

    init() {
        super.init(frame: .zero)
        axis = .vertical
        spacing = 8
        [UILabel.formLabel("Pull request"), menuButton, urlField, openButton].forEach(addArrangedSubview)
        setCandidates([])
    }

    @available(*, unavailable)
    required init(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    func setCandidates(_ urls: [String]) {
        candidates = urls.compactMap(GitHubLink.pullRequest)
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
        menuButton.showSelection(selected?.label ?? pasteTitle)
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
