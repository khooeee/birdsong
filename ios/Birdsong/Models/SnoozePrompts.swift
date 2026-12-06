import Foundation

/// What the Mac sends the agent when a snooze ends: `ifPassed` or `ifFailed` for a checks snooze, otherwise `prompt`.
struct SnoozePrompts: Decodable, Sendable, Hashable {
    var prompt: String?
    var ifPassed: String?
    var ifFailed: String?
}
