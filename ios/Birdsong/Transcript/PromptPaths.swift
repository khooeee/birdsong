import Foundation

/// Image paths spliced into a draft as the desktop's paste does: quoted when they hold spaces or quotes, and spaced
/// apart from the text around them.
enum PromptPaths {
    /// The new text and the cursor just after the inserted paths, both in UTF-16 units like `NSRange`.
    static func insert(_ paths: [String], into text: String, at range: NSRange) -> (text: String, cursor: Int) {
        let current = text as NSString
        let chunk = paths.map(quoted).joined(separator: " ")
        let before = range.location > 0 ? current.substring(with: NSRange(location: range.location - 1, length: 1)) : " "
        let afterIndex = range.location + range.length
        let after = afterIndex < current.length ? current.substring(with: NSRange(location: afterIndex, length: 1)) : ""
        let prefix = isWhitespace(before) ? "" : " "
        // A trailing space lets the user carry on typing; one already follows if the next character is whitespace.
        let suffix = after.isEmpty || !isWhitespace(after) ? " " : ""
        let inserted = prefix + chunk + suffix
        let next = current.replacingCharacters(in: range, with: inserted)
        return (next, range.location + (inserted as NSString).length)
    }

    /// One path as the prompt takes it: quoted when it holds spaces, quotes or backslashes.
    static func quoted(_ path: String) -> String {
        guard path.contains(where: { $0.isWhitespace || $0 == "'" || $0 == "\"" || $0 == "\\" }) else { return path }
        return "\"" + path.replacingOccurrences(of: "\"", with: "\\\"") + "\""
    }

    private static func isWhitespace(_ character: String) -> Bool {
        character.allSatisfy(\.isWhitespace)
    }
}
