import Foundation

/// A root in a session's Files view on the Mac. Its id stays fixed when reordered.
struct WorkingFolder: Decodable, Sendable, Hashable {
    let id: String
    let path: String

    var name: String { (path as NSString).lastPathComponent }
}
