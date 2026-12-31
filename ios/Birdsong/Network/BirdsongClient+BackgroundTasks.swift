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
}
