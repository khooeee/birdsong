import Foundation

/// A `!` as a draft's first character switches the composer to the shell: the rest runs on the Mac.
enum ShellCommand {
    /// The command a draft runs, or nil for an ordinary prompt; empty while only the `!` is typed.
    static func from(_ draft: String) -> String? {
        guard draft.hasPrefix("!") else { return nil }
        return String(draft.dropFirst()).trimmingCharacters(in: .whitespacesAndNewlines)
    }
}
