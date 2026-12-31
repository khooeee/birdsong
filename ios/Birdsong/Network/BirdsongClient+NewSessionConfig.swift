import Foundation

extension BirdsongClient {
    /// The Mac previews the selected model's efforts and speeds without adding a session to the rail.
    func newSessionConfig(
        agent: SessionAgent, cwd: String, mcpServersOff: [String]?, modelValue: String?
    ) async throws -> ConfigPickers {
        if demo != nil { return ConfigPickers(options: [], modelConfig: nil) }
        struct Body: Encodable {
            let agent: String
            let cwd: String
            let mcpServersOff: [String]?
            let modelValue: String?
        }
        let body = Body(agent: agent.rawValue, cwd: cwd, mcpServersOff: mcpServersOff, modelValue: modelValue)
        return try await sendJSON(config.jsonRequest(["session-config"], body: body), as: ConfigPickers.self)
    }
}
