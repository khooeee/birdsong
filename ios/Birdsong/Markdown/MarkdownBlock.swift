import Foundation

/// A run of a reply: prose (with any code fences) for the text view, or a table for a grid.
enum MarkdownBlock: Equatable {
    case text(String)
    case table(MarkdownTable)

    /// Splits markdown into prose and tables; pipes inside code fences stay prose.
    static func split(_ markdown: String) -> [MarkdownBlock] {
        let lines = markdown.components(separatedBy: "\n")
        var blocks: [MarkdownBlock] = []
        var prose: [String] = []
        var inFence = false
        var index = 0
        while index < lines.count {
            let line = lines[index]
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

    /// Prose without the blank lines that separated it from a table; nothing when only blanks remain.
    private static func text(_ lines: [String]) -> [MarkdownBlock] {
        let isBlank = { (line: String) in line.trimmingCharacters(in: .whitespaces).isEmpty }
        guard let first = lines.firstIndex(where: { !isBlank($0) }),
              let last = lines.lastIndex(where: { !isBlank($0) })
        else { return [] }
        return [.text(lines[first...last].joined(separator: "\n"))]
    }
}
