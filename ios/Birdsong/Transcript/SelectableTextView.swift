import UIKit

/// Read-only text that sizes to fit, with selection and tappable links. On a `PullRequestSnoozing` screen, a pull
/// request link's long-press menu also offers snoozes.
final class SelectableTextView: UITextView {
    init() {
        super.init(frame: .zero, textContainer: nil)
        backgroundColor = .clear
        isEditable = false
        isSelectable = true
        isScrollEnabled = false
        textContainerInset = .zero
        textContainer.lineFragmentPadding = 0
        linkTextAttributes = [
            .foregroundColor: UIColor(resource: .accent),
            .underlineStyle: NSUnderlineStyle.single.rawValue,
        ]
        delegate = self
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    private var snoozingScreen: (any PullRequestSnoozing)? {
        sequence(first: self as UIResponder, next: \.next).lazy.compactMap { $0 as? any PullRequestSnoozing }.first
    }
}

extension SelectableTextView: UITextViewDelegate {
    func textView(
        _ textView: UITextView,
        menuConfigurationFor textItem: UITextItem,
        defaultMenu: UIMenu
    ) -> UITextItem.MenuConfiguration? {
        guard case .link(let url) = textItem.content,
              let pr = GitHubPullRequest(url.absoluteString),
              let screen = snoozingScreen
        else { return UITextItem.MenuConfiguration(menu: defaultMenu) }
        let snoozes = UIMenu(options: .displayInline, children: screen.snoozeMenu.actions(for: pr, from: screen))
        return UITextItem.MenuConfiguration(menu: defaultMenu.replacingChildren(defaultMenu.children + [snoozes]))
    }
}
