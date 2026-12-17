import Foundation

extension BirdsongClient {
    private struct SnoozeReply: Decodable {
        let pinned: Bool
    }

    private struct PullRequestLinksReply: Decodable {
        let pullRequestUrls: [String]
    }

    private struct SnoozeBody: Encodable {
        let type: String
        let inputs: [String: String]
        var rememberPullRequest: Bool?
    }

    func snoozePullRequests(_ sessionId: String) async throws -> [String] {
        try await sendJSON(config.request(["sessions", sessionId, "snooze"]), as: [String].self)
    }

    func addSessionPullRequest(sessionId: String, url: String) async throws -> [String] {
        let request = try config.jsonRequest(["sessions", sessionId, "pull-requests"], body: ["url": url])
        return try await sendJSON(request, as: PullRequestLinksReply.self).pullRequestUrls
    }

    func removeSessionPullRequest(sessionId: String, url: URL) async throws {
        let request = try config.jsonRequest(
            ["sessions", sessionId, "pull-requests"], method: "DELETE", body: ["url": url.absoluteString]
        )
        _ = try await sendJSON(request, as: [String: Bool].self)
    }

    /// Replaces any snooze the session has; true when it is pinned, as when the snooze has already ended.
    func snoozeSession(
        _ sessionId: String, type: String, inputs: [String: String], rememberUrl: Bool?
    ) async throws -> Bool {
        let body = SnoozeBody(type: type, inputs: inputs, rememberPullRequest: rememberUrl)
        let request = try config.jsonRequest(["sessions", sessionId, "snooze"], body: body)
        return try await sendJSON(request, as: SnoozeReply.self).pinned
    }

    func wakeSnoozeGroup(_ group: String) async throws {
        _ = try await send(config.jsonRequest(["snooze-groups", "wake"], body: ["group": group]))
    }

    /// Cancels the snooze and pins the session; true when it is pinned, which Home always is.
    func cancelSnooze(_ sessionId: String) async throws -> Bool {
        let request = config.request(["sessions", sessionId, "snooze"], method: "DELETE")
        return try await sendJSON(request, as: SnoozeReply.self).pinned
    }
}
