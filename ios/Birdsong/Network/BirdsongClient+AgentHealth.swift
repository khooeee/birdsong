import Foundation

extension BirdsongClient {
    /// Checks one agent's CLI on the Mac now: install, versions and sign-in.
    func agentHealth(agent: String) async throws -> AgentHealth {
        try await sendJSON(config.request(["agent-health", agent]), as: AgentHealth.self)
    }

    /// Starts updating one agent's CLI on the Mac and answers at once; the result arrives on `agent-health/events`.
    func startAgentUpdate(agent: String) async throws -> AgentUpdates {
        let query = [URLQueryItem(name: "wait", value: "false")]
        return try await sendJSON(config.request(["agent-health", agent, "update"], query: query, method: "POST"), as: AgentUpdates.self)
    }
}
