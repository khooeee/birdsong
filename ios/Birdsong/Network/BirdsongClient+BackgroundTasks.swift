import Foundation

extension BirdsongClient {
    private struct BackgroundTaskOutput: Decodable { let output: String }

    /// The end of what a background task has printed so far.
    func backgroundTaskOutput(_ taskId: String, sessionId: String) async throws -> String {
        try await sendJSON(config.request(["sessions", sessionId, "background-tasks", taskId]), as: BackgroundTaskOutput.self).output
    }

    /// Fails when the task has already ended or its agent didn't stop it.
    func stopBackgroundTask(_ taskId: String, sessionId: String) async throws {
        _ = try await send(config.request(["sessions", sessionId, "background-tasks", taskId, "stop"], method: "POST"))
    }

    /// Removes one finished background task, or all finished ones when `taskId` is nil.
    func clearBackgroundTasks(_ taskId: String? = nil, sessionId: String) async throws {
        let path = taskId.map { ["sessions", sessionId, "background-tasks", $0] } ?? ["sessions", sessionId, "background-tasks"]
        _ = try await send(config.request(path, method: "DELETE"))
    }
}
