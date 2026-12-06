import Foundation

/// Follows the Mac's agent CLI updates: which are running, and which results are new since the last copy seen.
struct AgentUpdateTracker {
    /// Agents with an update queued or running on the Mac, started from any device.
    private(set) var running: Set<String> = []
    private var revision: Int?

    /// Takes a newer copy and returns the updates that finished since the previous one, including any missed
    /// while the stream was down. The first copy only sets the baseline, since older results aren't news.
    mutating func apply(_ updates: AgentUpdates) -> [FinishedAgentUpdate] {
        if let revision, updates.revision <= revision { return [] }
        let seen = revision
        revision = updates.revision
        running = Set(updates.running)
        guard let seen else { return [] }
        return updates.results.filter { $0.revision > seen }
    }
}
