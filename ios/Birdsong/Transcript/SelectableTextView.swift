import UIKit

/// Read-only text that sizes to fit, with selection and tappable links. On a `LinkSnoozing` screen, a pull
/// request or issue link's long-press menu also offers snoozes.
final class SelectableTextView: UITextView {
    /// Leaves touches off the links to the view behind, such as a message whose long press opens its own menu.
    var takesOnlyLinkTouches = false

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

    override func point(inside point: CGPoint, with event: UIEvent?) -> Bool {
        guard super.point(inside: point, with: event) else { return false }
        return !takesOnlyLinkTouches || isOnLink(point)
    }

    private func isOnLink(_ point: CGPoint) -> Bool {
        var found = false
        textStorage.enumerateAttribute(.link, in: NSRange(location: 0, length: textStorage.length)) { value, range, stop in
            guard value != nil,
                  let start = position(from: beginningOfDocument, offset: range.location),
                  let end = position(from: start, offset: range.length),
                  let link = textRange(from: start, to: end)
            else { return }
            // A few points of slack, since a line of text is a small target.
            found = selectionRects(for: link).contains { $0.rect.insetBy(dx: -4, dy: -4).contains(point) }
            stop.pointee = ObjCBool(found)
        }
        return found
    }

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
