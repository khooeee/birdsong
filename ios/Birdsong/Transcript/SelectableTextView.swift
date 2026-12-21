import UIKit

/// Read-only text that sizes to fit, with selection and tappable links. On a `LinkSnoozing` screen, a pull
/// request or issue link's long-press menu also offers snoozes.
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

    private var snoozingScreen: (any LinkSnoozing)? {
        sequence(first: self as UIResponder, next: \.next).lazy.compactMap { $0 as? any LinkSnoozing }.first
    }
}

extension SelectableTextView: UITextViewDelegate {
    func textView(
        _ textView: UITextView,
        menuConfigurationFor textItem: UITextItem,
        defaultMenu: UIMenu
    ) -> UITextItem.MenuConfiguration? {
        guard case .link(let url) = textItem.content,
              let link = GitHubSnoozeLink(url.absoluteString),
              let screen = snoozingScreen,
              let snoozes = screen.snoozeMenu.menu(for: link, from: screen)
        else { return UITextItem.MenuConfiguration(menu: defaultMenu) }
        return UITextItem.MenuConfiguration(menu: defaultMenu.replacingChildren(defaultMenu.children + [snoozes]))
    }
}
