import Foundation

/// How one agent CLI update went, the agent's health read again afterwards, and the revision it finished at.
struct FinishedAgentUpdate: Decodable, Sendable {
    let ok: Bool
    /// E.g. "Updated 2.1.3 → 2.1.4", "Already up to date", or the end of the error output.
    let message: String
    let health: AgentHealth
    let revision: Int
}
