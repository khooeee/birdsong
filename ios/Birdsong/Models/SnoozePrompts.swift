import Foundation

/// What the Mac sends the agent when a snooze ends. Older checks snoozes may have prompts by result.
struct SnoozePrompts: Decodable, Sendable, Hashable {
    var prompt: String?
    var ifPassed: String?
    var ifFailed: String?
}
