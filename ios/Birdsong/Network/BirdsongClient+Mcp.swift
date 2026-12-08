import Foundation

extension BirdsongClient {
    /// MCP servers a new session can turn on or off, and the last choices. Macs without GET /mcp-servers throw.
    func sessionMcpChoices() async throws -> SessionMcpChoices {
        try await sendJSON(config.request(["mcp-servers"]), as: SessionMcpChoices.self)
    }
}
