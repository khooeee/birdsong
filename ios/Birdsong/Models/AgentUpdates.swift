import Foundation

/// Agent CLI updates on the Mac: which are queued or running, and how each agent's last one went.
struct AgentUpdates: Decodable, Sendable {
    /// Grows with every change, across restarts too, so older copies can be dropped and missed results spotted.
    let revision: Int
    /// Agents with an update queued or running.
    let running: [String]
    /// Each agent's latest finished update since Birdsong launched.
    let results: [FinishedAgentUpdate]
}
