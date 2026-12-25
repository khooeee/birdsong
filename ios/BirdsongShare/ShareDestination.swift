import Foundation

/// Where Send goes: a session on the Mac, or a new one in a folder.
enum ShareDestination: Sendable, Equatable {
    case session(ShareTarget)
    case newSession(agent: SessionAgent, cwd: String)
}
