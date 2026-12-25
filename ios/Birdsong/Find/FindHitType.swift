import Foundation

/// A kind of match Find in History can show or hide, in button order. Mirrors desktop `findHitTypes.ts`.
enum FindHitType: String, CaseIterable, Sendable {
    case messages, thoughts, tools

    /// Messages are what you and the agent said. Tools also covers the small notes between steps, such as "Auto-approved".
    init(role: String) {
        switch role {
        case "user", "assistant", "voice", "shell": self = .messages
        case "thought": self = .thoughts
        default: self = .tools
        }
    }

    var label: String { rawValue.capitalized }
}
