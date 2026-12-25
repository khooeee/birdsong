import Foundation

/// The rail: pinned sessions first, then the rest, newest activity first.
struct ShareTargets: Decodable, Sendable {
    let pinned: [ShareTarget]
    let unpinned: [ShareTarget]
}
