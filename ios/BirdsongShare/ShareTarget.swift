import Foundation

/// A session the share can go to, as the Mac's rail lists it.
struct ShareTarget: Decodable, Sendable, Equatable {
    let id: String
    let title: String
    let agent: String
    let cwd: String
    /// "error" when a new session's agent failed to start.
    let status: String?
    let error: String?

    /// The folder's last part, to tell sessions with the same title apart.
    var folderName: String { (cwd as NSString).lastPathComponent }
}
