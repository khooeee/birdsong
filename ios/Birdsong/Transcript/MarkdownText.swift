import UIKit

/// Light markdown for replies: airy prose, inline styles and links, `#` headings as bold, code in monospace on a recessed tone.
enum MarkdownText {
    static func attributed(_ text: String) -> NSAttributedString {
        let result = NSMutableAttributedString()
        var prose: [String] = []
        var code: [String] = []
        var inCode = false
        for line in text.components(separatedBy: "\n") {
            if line.trimmingCharacters(in: .whitespaces).hasPrefix("```") {
                if inCode { result.append(codeBlock(code)) } else { result.append(inline(prose)) }
                prose = []
                code = []
                inCode.toggle()
            } else if inCode {
                code.append(line)
            } else {
                prose.append(line)
            }
        }
        result.append(inCode ? codeBlock(code) : inline(prose))
        return result
    }

    private static var body: UIFont { .preferredFont(forTextStyle: .body) }

    /// About 1.45× line height for prose, so long replies read like a page rather than a log.
    private static var prose: NSParagraphStyle {
        let style = NSMutableParagraphStyle()
        style.lineSpacing = (body.pointSize * 0.25).rounded()
        return style
    }

    private static var recessed: UIColor { UIColor(resource: .recessed) }

    private static func inline(_ lines: [String]) -> NSAttributedString {
        guard !lines.isEmpty else { return NSAttributedString() }
        let source = lines.map(headingAsBold).joined(separator: "\n")
        let options = AttributedString.MarkdownParsingOptions(interpretedSyntax: .inlineOnlyPreservingWhitespace)
        guard let parsed = try? AttributedString(markdown: source, options: options) else {
            return NSAttributedString(string: source, attributes: [.font: body, .foregroundColor: UIColor.label, .paragraphStyle: prose])
        }
        let string = NSMutableAttributedString(parsed)
        let whole = NSRange(location: 0, length: string.length)
        string.addAttributes([.font: body, .foregroundColor: UIColor.label, .paragraphStyle: prose], range: whole)
        string.enumerateAttribute(.inlinePresentationIntent, in: whole) { value, range, _ in
            guard let raw = (value as? NSNumber)?.uintValue else { return }
            let intent = InlinePresentationIntent(rawValue: raw)
            string.addAttribute(.font, value: font(for: intent), range: range)
            if intent.contains(.code) { string.addAttribute(.backgroundColor, value: recessed, range: range) }
        }
        string.enumerateAttribute(.link, in: whole) { value, range, _ in
            guard let value, !isOpenableLink(value as? URL) else { return }
            string.removeAttribute(.link, range: range)
        }
        return string
    }

    private static func isOpenableLink(_ url: URL?) -> Bool {
        guard let url, let scheme = url.scheme?.lowercased() else { return false }
        switch scheme {
        case "http", "https", "mailto": return true
        case "itms-services":
            let items = URLComponents(url: url, resolvingAgainstBaseURL: false)?.queryItems
            guard items?.first(where: { $0.name == "action" })?.value == "download-manifest",
                  let manifest = items?.first(where: { $0.name == "url" })?.value,
                  let manifestURL = URL(string: manifest)
            else { return false }
            return manifestURL.scheme?.lowercased() == "https" && manifestURL.host != nil
        default: return false
        }
    }

    private static func font(for intent: InlinePresentationIntent) -> UIFont {
        var font = intent.contains(.code) ? UIFont.monospacedSystemFont(ofSize: body.pointSize * 0.9, weight: .regular) : body
        var traits: UIFontDescriptor.SymbolicTraits = []
        if intent.contains(.stronglyEmphasized) { traits.insert(.traitBold) }
        if intent.contains(.emphasized) { traits.insert(.traitItalic) }
        if !traits.isEmpty, let descriptor = font.fontDescriptor.withSymbolicTraits(traits) {
            font = UIFont(descriptor: descriptor, size: 0)
        }
        return font
    }

    private static func headingAsBold(_ line: String) -> String {
        guard let match = line.wholeMatch(of: /#{1,6}\s+(.+)/) else { return line }
        return "**\(match.1)**"
    }

    /// The tone sits behind the code only, not the newlines around it.
    private static func codeBlock(_ lines: [String]) -> NSAttributedString {
        let font = UIFont.monospacedSystemFont(ofSize: body.pointSize * 0.85, weight: .regular)
        let block = NSMutableAttributedString(string: "\n", attributes: [.font: font])
        block.append(NSAttributedString(string: lines.joined(separator: "\n"), attributes: [
            .font: font,
            .foregroundColor: UIColor.label,
            .backgroundColor: recessed,
        ]))
        block.append(NSAttributedString(string: "\n", attributes: [.font: font]))
        return block
    }
}
