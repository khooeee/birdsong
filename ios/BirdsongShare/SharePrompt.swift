import Foundation

/// The message a share sends: your note, then what was shared, the way you'd paste it into the composer.
enum SharePrompt {
    /// The note, the link (under its title), the text as a quote and the screenshots' paths on the Mac, a blank line
    /// apart.
    static func text(note: String, items: SharedItems, imagePaths: [String]) -> String {
        var parts: [String] = []
        if let note = note.trimmed { parts.append(note) }
        if let link = items.link {
            parts.append([link.title, link.url.absoluteString].compactMap { $0 }.joined(separator: "\n"))
        }
        if let text = items.text {
            let lines = text.split(omittingEmptySubsequences: false, whereSeparator: \.isNewline)
            parts.append(lines.map { "> \($0)" }.joined(separator: "\n"))
        }
        if !imagePaths.isEmpty { parts.append(imagePaths.map(PromptPaths.quoted).joined(separator: " ")) }
        return parts.joined(separator: "\n\n")
    }

    /// A new session's name until its agent names it: the start of the note, else the link's title or address, else
    /// the text. Clipped like the Mac clips a first prompt.
    static func title(note: String, items: SharedItems) -> String {
        let sources = [note.trimmed, items.link?.title, items.link?.url.absoluteString, items.text]
        guard let source = sources.compactMap({ $0 }).first else { return "Shared screenshot" }
        let flat = source.split(whereSeparator: \.isWhitespace).joined(separator: " ")
        return flat.count > 60 ? String(flat.prefix(59)) + "…" : flat
    }
}
