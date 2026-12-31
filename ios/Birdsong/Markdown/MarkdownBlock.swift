import Foundation

/// A run of a reply: prose (with any code fences) for the text view, a table for a grid, or a diagram for a picture.
enum MarkdownBlock: Equatable {
    case text(String)
    case table(MarkdownTable)
    /// The Mermaid source in a finished ```mermaid fence. One still streaming stays prose, so its code shows.
    case diagram(String)

    /// Splits markdown into prose, tables and diagrams; pipes inside code fences stay prose.
    static func split(_ markdown: String) -> [MarkdownBlock] {
        let lines = markdown.components(separatedBy: "\n")
        var blocks: [MarkdownBlock] = []
        var prose: [String] = []
        var inFence = false
        var index = 0
        while index < lines.count {
            let line = lines[index]
            if !inFence, let (source, end) = diagram(lines, at: index) {
                blocks.append(contentsOf: text(prose))
                blocks.append(.diagram(source))
                prose = []
                index = end
                continue
            }
            if line.trimmingCharacters(in: .whitespaces).hasPrefix("```") {
                inFence.toggle()
            } else if !inFence, let (table, end) = MarkdownTable.parse(lines, at: index) {
                blocks.append(contentsOf: text(prose))
                blocks.append(.table(table))
                prose = []
                index = end
                continue
            }
            prose.append(line)
            index += 1
        }
        blocks.append(contentsOf: text(prose))
        return blocks
    }

    /// The source of the ```mermaid fence opening at `index` and the line after its end; nil for anything else.
    private static func diagram(_ lines: [String], at index: Int) -> (String, Int)? {
        let trimmed = { (line: String) in line.trimmingCharacters(in: .whitespaces) }
        guard trimmed(lines[index]) == "```mermaid",
              let end = lines[(index + 1)...].firstIndex(where: { trimmed($0) == "```" })
        else { return nil }
        let source = lines[(index + 1)..<end].joined(separator: "\n")
        return trimmed(source).isEmpty ? nil : (source, end + 1)
    }

    /// Prose without the blank lines that separated it from a table or diagram; nothing when only blanks remain.
    private static func text(_ lines: [String]) -> [MarkdownBlock] {
        let isBlank = { (line: String) in line.trimmingCharacters(in: .whitespaces).isEmpty }
        guard let first = lines.firstIndex(where: { !isBlank($0) }),
              let last = lines.lastIndex(where: { !isBlank($0) })
        else { return [] }
        return [.text(lines[first...last].joined(separator: "\n"))]
    }
}
