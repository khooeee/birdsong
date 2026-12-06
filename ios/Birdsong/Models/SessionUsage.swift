import Foundation

/// Context window tokens the agent reports for the session.
struct SessionUsage: Decodable, Sendable, Hashable {
    let used: Double
    let size: Double

    /// Share of the window used, as the Mac's composer shows it: `12.3%`.
    var percent: String {
        String(format: "%.1f%%", size > 0 ? used / size * 100 : 0)
    }

    /// Tokens used of the window: `12k / 200k`.
    var detail: String { "\(Self.tokens(used)) / \(Self.tokens(size))" }

    private static func tokens(_ n: Double) -> String {
        let (value, unit) = n >= 1_000_000 ? (n / 1_000_000, "m") : (n / 1000, "k")
        let rounded = (value * 10).rounded() / 10
        let text = rounded == rounded.rounded() ? String(Int(rounded)) : String(format: "%.1f", rounded)
        return text + unit
    }
}
