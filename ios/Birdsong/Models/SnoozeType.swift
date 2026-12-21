import Foundation

/// A choice from the desktop. New conditions can reuse an existing input form.
struct SnoozeType: Decodable, Sendable, Equatable {
    let type: String
    let key: String
    let label: String
    let kind: String

    var supported: Bool { ["manual", "time", "session", "pullRequest", "issue"].contains(kind) }
}
