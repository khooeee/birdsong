import ActivityKit
import Foundation

/// One running session on the Lock Screen and in the Dynamic Island, shared by the app and its widget.
/// Keys in `ContentState` are the APNs `content-state` keys the desktop sends, so rename them together.
struct SessionActivityAttributes: ActivityAttributes {
    struct ContentState: Codable, Hashable {
        var title: String
        /// Working, Connecting, Needs you, Finished or Failed.
        var status: String
        /// The workflow step, or the agent name when there is none.
        var detail: String
        var needsYou: Bool
        /// When the current turn started, seconds since 1970; the widget counts up from it.
        var startedAt: Double

        var startedDate: Date { Date(timeIntervalSince1970: startedAt) }
    }

    let sessionId: String
    let agent: String
}
