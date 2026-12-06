import Foundation

/// How the last update of one agent went, shown under its row until the sheet refreshes.
struct AgentUpdateNote: Sendable {
    let ok: Bool
    let message: String
}
