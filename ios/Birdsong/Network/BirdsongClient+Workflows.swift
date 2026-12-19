import Foundation

extension BirdsongClient {
    enum WorkflowAction: String {
        case retry, skip, stop
    }

    func workflowNames() async throws -> [String] {
        try await sendJSON(config.request(["workflows"]), as: [String].self)
    }

    /// Runs a saved workflow in an open session; `input` fills `{{input}}`.
    func startWorkflow(_ name: String, input: String, sessionId: String) async throws {
        let body = ["name": name, "input": input]
        _ = try await send(config.jsonRequest(["sessions", sessionId, "workflow", "start"], body: body))
    }

    func controlWorkflow(_ action: WorkflowAction, sessionId: String, actionId: String) async throws {
        let body = ["action": action.rawValue, "actionId": actionId]
        _ = try await send(config.jsonRequest(["sessions", sessionId, "workflow"], body: body))
    }
}
