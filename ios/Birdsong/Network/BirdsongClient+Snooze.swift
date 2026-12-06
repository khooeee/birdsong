import Foundation

extension BirdsongClient {
    private struct SnoozeReply: Decodable {
        let pinned: Bool
    }

    func snoozePullRequests(_ sessionId: String) async throws -> [String] {
        try await sendJSON(config.request(["sessions", sessionId, "snooze"]), as: [String].self)
    }

    func snoozeSession(_ sessionId: String, until: Date, prompts: SnoozePrompts) async throws -> Bool {
        try await sendSnooze(sessionId, body: ["at": until.ISO8601Format()], prompts: prompts)
    }

    func snoozeSession(
        _ sessionId: String, pullRequest: URL, waitForApproval: Bool, prompts: SnoozePrompts
    ) async throws -> Bool {
        let key = waitForApproval ? "pullRequestApprovalUrl" : "pullRequestUrl"
        return try await sendSnooze(sessionId, body: [key: pullRequest.absoluteString], prompts: prompts)
    }

    /// Cancels one snooze; true when it was the last, which pins the session.
    func cancelSnooze(_ sessionId: String, snoozeId: String) async throws -> Bool {
        let request = config.request(["sessions", sessionId, "snooze", snoozeId], method: "DELETE")
        return try await sendJSON(request, as: SnoozeReply.self).pinned
    }

    private func sendSnooze(_ sessionId: String, body: [String: String], prompts: SnoozePrompts) async throws -> Bool {
        var body = body
        body["prompt"] = prompts.prompt
        body["promptIfPassed"] = prompts.ifPassed
        body["promptIfFailed"] = prompts.ifFailed
        let request = try config.jsonRequest(["sessions", sessionId, "snooze"], body: body)
        return try await sendJSON(request, as: SnoozeReply.self).pinned
    }
}
