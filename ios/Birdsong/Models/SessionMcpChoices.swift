import Foundation

/// What New Session shows for MCP servers, from GET /mcp-servers.
struct SessionMcpChoices: Decodable, Sendable {
    struct Server: Decodable, Sendable {
        let name: String
        /// Why sessions would leave it out even when on, such as a variable not set in the Mac's shell.
        let problem: String?
    }

    /// Birdsong's own server, then the ones in the Mac's Settings → MCP.
    let servers: [Server]
    /// The listed servers the last new session left out; the next one starts with them off.
    let off: [String]
}
