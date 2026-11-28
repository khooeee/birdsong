import Foundation

/// A GFM pipe table: a header row, each column's alignment, and the body rows padded to the header's width.
struct MarkdownTable: Equatable {
    enum Alignment: Equatable { case leading, center, trailing }

    var header: [String]
    var alignments: [Alignment]
    var rows: [[String]]

    /// The table whose header is `lines[start]`, and the index just past its last row; nil when no table starts there.
    /// Rows run until a blank line or a line without a pipe.
    static func parse(_ lines: [String], at start: Int) -> (table: MarkdownTable, end: Int)? {
        guard start + 1 < lines.count, isRow(lines[start]) else { return nil }
        let header = cells(lines[start])
        guard let alignments = delimiter(lines[start + 1]), alignments.count == header.count else { return nil }
        var rows: [[String]] = []
        var end = start + 2
        while end < lines.count, isRow(lines[end]) {
            let row = cells(lines[end])
            rows.append(Array((row + Array(repeating: "", count: header.count)).prefix(header.count)))
            end += 1
        }
        return (MarkdownTable(header: header, alignments: alignments, rows: rows), end)
    }

    private static func isRow(_ line: String) -> Bool {
        line.contains("|") && !line.hasPrefix("    ") && !line.hasPrefix("\t")
    }

    private static func delimiter(_ line: String) -> [Alignment]? {
        guard isRow(line) else { return nil }
        var alignments: [Alignment] = []
        for cell in cells(line) {
            guard cell.wholeMatch(of: /:?-+:?/) != nil else { return nil }
            switch (cell.hasPrefix(":"), cell.hasSuffix(":")) {
            case (true, true): alignments.append(.center)
            case (false, true): alignments.append(.trailing)
            default: alignments.append(.leading)
            }
        }
        return alignments
    }

    /// Splits on unescaped pipes, dropping the optional outer ones; `\|` stays in the cell as `|`.
    private static func cells(_ line: String) -> [String] {
        var cells: [String] = []
        var cell = ""
        var escaped = false
        for character in line.trimmingCharacters(in: .whitespaces) {
            if escaped {
                cell.append(character == "|" ? "|" : "\\\(character)")
                escaped = false
            } else if character == "\\" {
                escaped = true
            } else if character == "|" {
                cells.append(cell)
                cell = ""
            } else {
                cell.append(character)
            }
        }
        if escaped { cell.append("\\") }
        cells.append(cell)
        if cells.first?.trimmingCharacters(in: .whitespaces).isEmpty == true, cells.count > 1 { cells.removeFirst() }
        if cells.last?.trimmingCharacters(in: .whitespaces).isEmpty == true, cells.count > 1 { cells.removeLast() }
        return cells.map { $0.trimmingCharacters(in: .whitespaces) }
    }
}
