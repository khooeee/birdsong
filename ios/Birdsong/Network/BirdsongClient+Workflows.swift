import Foundation

extension BirdsongClient {
    enum WorkflowAction: String {
        case retry, skip, stop
    }

    func workflowNames() async throws -> [String] {
        try await sendJSON(config.request(["workflows"]), as: [String].self)
    }

    func controlWorkflow(_ action: WorkflowAction, sessionId: String, actionId: String) async throws {
        let body = ["action": action.rawValue, "actionId": actionId]
        _ = try await send(config.jsonRequest(["sessions", sessionId, "workflow"], body: body))
    }
}
