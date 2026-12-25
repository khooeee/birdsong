import Foundation

/// The web and email addresses in text that isn't rendered as markdown, such as a prompt.
enum BareLinks {
    private static let detector = try? NSDataDetector(types: NSTextCheckingResult.CheckingType.link.rawValue)

    static func find(in text: String) -> [(range: NSRange, url: URL)] {
        let matches = detector?.matches(in: text, range: NSRange(text.startIndex..., in: text)) ?? []
        return matches.compactMap { match in
            guard let range = Range(match.range, in: text) else { return nil }
            let address = trimmed(text[range])
            guard let url = url(address, isEmail: match.url?.scheme == "mailto"), url.isOpenableLink else { return nil }
            return (NSRange(address.startIndex..<address.endIndex, in: text), url)
        }
    }

    /// The detector also matches names like `main.rs`. Those have no scheme, so they come out unopenable.
    private static func url(_ address: Substring, isEmail: Bool) -> URL? {
        let lowercased = address.lowercased()
        if isEmail, !lowercased.hasPrefix("mailto:") { return URL(string: "mailto:\(address)") }
        // http, as in replies' markdown.
        if lowercased.hasPrefix("www.") { return URL(string: "http://\(address)") }
        return URL(string: String(address))
    }

    /// The detector keeps marks that wrap an address, such as a closing backtick, `**` or parenthesis.
    private static func trimmed(_ address: Substring) -> Substring {
        var address = address
        while let last = address.last {
            let closesOutside = last == ")" && address.count { $0 == ")" } > address.count { $0 == "(" }
            guard closesOutside || "`*_~'\".,:;!?".contains(last) else { break }
            address.removeLast()
        }
        return address
    }
}
