import Foundation

extension BirdsongClient {
    private struct SnoozeReply: Decodable {
        let pinned: Bool
    }

    func snoozePullRequests(_ sessionId: String) async throws -> [String] {
        try await sendJSON(config.request(["sessions", sessionId, "snooze"]), as: [String].self)
    }

    func snoozeSession(_ sessionId: String, until: Date) async throws -> Bool {
        try await sendSnooze(sessionId, body: ["at": until.ISO8601Format()])
    }

    func snoozeSession(_ sessionId: String, pullRequest: URL, waitForApproval: Bool) async throws -> Bool {
        let key = waitForApproval ? "pullRequestApprovalUrl" : "pullRequestUrl"
        return try await sendSnooze(sessionId, body: [key: pullRequest.absoluteString])
    }

    private func sendSnooze(_ sessionId: String, body: [String: String]) async throws -> Bool {
        let request = try config.jsonRequest(["sessions", sessionId, "snooze"], body: body)
        return try await sendJSON(request, as: SnoozeReply.self).pinned
    }
}
