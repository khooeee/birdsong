import Foundation

/// A save's outcome. `conflict`: the file changed on the Mac since it was read, so nothing was written.
struct FileWriteResult: Decodable, Sendable {
    let ok: Bool
    let conflict: Bool?
    let mtimeMs: Double
}
