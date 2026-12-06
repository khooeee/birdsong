import UIKit

/// A step's text: markdown for messages and thoughts, monospace for tool calls.
enum TurnStepText {
    static func show(_ item: RemoteTurnItem, in view: MarkdownView) {
        switch item.role {
        case "user", "assistant", "handoff":
            view.show(markdown: item.text)
        case "thought":
            view.show(markdown: item.text, color: .secondaryLabel)
        case "tool":
            let size = UIFont.preferredFont(forTextStyle: .footnote).pointSize
            view.show(NSAttributedString(string: item.text, attributes: [
                .font: UIFont.monospacedSystemFont(ofSize: size, weight: .regular),
                .foregroundColor: UIColor.label,
            ]))
        default:
            view.show(NSAttributedString(string: item.text, attributes: [
                .font: UIFont.preferredFont(forTextStyle: .body),
                .foregroundColor: UIColor.label,
            ]))
        }
    }
}
