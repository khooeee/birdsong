import Foundation

/// Lays out JSON text with 2-space indents, or on one line. Only the whitespace between tokens changes: decoding and
/// encoding again would round large numbers, reorder keys and drop duplicate ones. Throws where the JSON is invalid.
struct JSONFormatter {
    private struct Invalid: LocalizedError {
        let line: Int
        let column: Int
        var errorDescription: String? { "Invalid JSON at line \(line), column \(column)." }
    }

    private static let maxDepth = 500

    private let bytes: [UInt8]
    private let pretty: Bool
    private let lineBreak: [UInt8]
    private var at = 0
    private var out: [UInt8] = []

    static func format(_ text: String, pretty: Bool) throws -> String {
        var formatter = JSONFormatter(text, pretty: pretty)
        return try formatter.run()
    }

    private init(_ text: String, pretty: Bool) {
        bytes = Array(text.utf8)
        self.pretty = pretty
        lineBreak = Array((text.utf8.contains(UInt8(ascii: "\r")) ? "\r\n" : "\n").utf8)
    }

    private mutating func run() throws -> String {
        try value(depth: 0)
        skipSpace()
        guard at == bytes.count else { throw invalid() }
        if bytes.last == UInt8(ascii: "\n") { out += lineBreak }
        return String(decoding: out, as: UTF8.self)
    }

    private mutating func value(depth: Int) throws {
        skipSpace()
        switch peek {
        case UInt8(ascii: "{"): try container(close: UInt8(ascii: "}"), depth: depth + 1)
        case UInt8(ascii: "["): try container(close: UInt8(ascii: "]"), depth: depth + 1)
        case UInt8(ascii: "\""): try string()
        default: try literal()
        }
    }

    private mutating func container(close: UInt8, depth: Int) throws {
        guard depth <= Self.maxDepth else { throw invalid() }
        copy()
        skipSpace()
        if peek == close { return copy() }
        while true {
            breakLine(depth: depth)
            if close == UInt8(ascii: "}") { try key() }
            try value(depth: depth)
            skipSpace()
            guard peek == UInt8(ascii: ",") else { break }
            copy()
        }
        guard peek == close else { throw invalid() }
        breakLine(depth: depth - 1)
        copy()
    }

    private mutating func key() throws {
        skipSpace()
        try string()
        skipSpace()
        guard peek == UInt8(ascii: ":") else { throw invalid() }
        copy()
        if pretty { out.append(UInt8(ascii: " ")) }
    }

    private mutating func string() throws {
        guard peek == UInt8(ascii: "\"") else { throw invalid() }
        copy()
        while let byte = peek, byte != UInt8(ascii: "\"") {
            guard byte >= 0x20 else { throw invalid() }
            copy()
            if byte == UInt8(ascii: "\\") { try escaped() }
        }
        guard peek != nil else { throw invalid() }
        copy()
    }

    /// What follows a backslash.
    private mutating func escaped() throws {
        guard let byte = peek, "\"\\/bfnrtu".utf8.contains(byte) else { throw invalid() }
        copy()
        guard byte == UInt8(ascii: "u") else { return }
        for _ in 0..<4 {
            guard let digit = peek, Character(UnicodeScalar(digit)).isHexDigit else { throw invalid() }
            copy()
        }
    }

    private mutating func literal() throws {
        for word in ["true", "false", "null"] where bytes[at...].starts(with: word.utf8) {
            for _ in word.utf8 { copy() }
            return
        }
        if peek == UInt8(ascii: "-") { copy() }
        if peek == UInt8(ascii: "0") { copy() } else { try digits() }
        if peek == UInt8(ascii: ".") {
            copy()
            try digits()
        }
        if peek == UInt8(ascii: "e") || peek == UInt8(ascii: "E") {
            copy()
            if peek == UInt8(ascii: "+") || peek == UInt8(ascii: "-") { copy() }
            try digits()
        }
    }

    private mutating func digits() throws {
        let digit = UInt8(ascii: "0")...UInt8(ascii: "9")
        guard let first = peek, digit.contains(first) else { throw invalid() }
        while let byte = peek, digit.contains(byte) { copy() }
    }

    private var peek: UInt8? { at < bytes.count ? bytes[at] : nil }

    private mutating func copy() {
        out.append(bytes[at])
        at += 1
    }

    private mutating func skipSpace() {
        while let byte = peek, " \t\r\n".unicodeScalars.contains(UnicodeScalar(byte)) { at += 1 }
    }

    private mutating func breakLine(depth: Int) {
        guard pretty else { return }
        out += lineBreak
        out += [UInt8](repeating: UInt8(ascii: " "), count: depth * 2)
    }

    private func invalid() -> Invalid {
        let lines = bytes[..<at].split(separator: UInt8(ascii: "\n"), omittingEmptySubsequences: false)
        return Invalid(line: lines.count, column: String(decoding: lines[lines.count - 1], as: UTF8.self).count + 1)
    }
}
