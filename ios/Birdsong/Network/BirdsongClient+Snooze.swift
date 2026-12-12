import Foundation

extension BirdsongClient {
    private struct SnoozeReply: Decodable {
        let pinned: Bool
    }

    private struct PullRequestLinksReply: Decodable {
        let pullRequestUrls: [String]
    }

    private struct SnoozeBody: Encodable {
        var at: String?
        var pullRequestUrl: String?
        var pullRequestApprovalUrl: String?
        var pullRequestMergeUrl: String?
        var pullRequestCommitStatusUrl: String?
        var afterSessionId: String?
        var group: String?
        var rememberPullRequest: Bool?
        var prompt: String?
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

    func snoozeSession(_ sessionId: String, until: Date, prompt: String?) async throws -> Bool {
        try await sendSnooze(sessionId, body: SnoozeBody(at: until.ISO8601Format(), prompt: prompt))
    }

    /// Watches a PR for `condition`: "checks", "approval", "merge" (merged or closed) or "commitStatus".
    func snoozeSession(
        _ sessionId: String, pullRequest: URL, condition: String, prompt: String?, rememberUrl: Bool
    ) async throws -> Bool {
        let url = pullRequest.absoluteString
        var body = SnoozeBody(rememberPullRequest: rememberUrl, prompt: prompt)
        switch condition {
        case "approval": body.pullRequestApprovalUrl = url
        case "merge": body.pullRequestMergeUrl = url
        case "commitStatus": body.pullRequestCommitStatusUrl = url
        default: body.pullRequestUrl = url
        }
        return try await sendSnooze(sessionId, body: body)
    }

    /// Waits for another session to finish; one that is already idle ends the snooze at once.
    func snoozeSession(_ sessionId: String, afterSession: String, prompt: String?) async throws -> Bool {
        try await sendSnooze(sessionId, body: SnoozeBody(afterSessionId: afterSession, prompt: prompt))
    }

    func snoozeSession(_ sessionId: String, group: String, prompt: String?) async throws -> Bool {
        try await sendSnooze(sessionId, body: SnoozeBody(group: group, prompt: prompt))
    }

    func wakeSnoozeGroup(_ group: String) async throws {
        _ = try await send(config.jsonRequest(["snooze-groups", "wake"], body: ["group": group]))
    }

    /// Cancels the snooze and pins the session; true when it is pinned, which Home always is.
    func cancelSnooze(_ sessionId: String) async throws -> Bool {
        let request = config.request(["sessions", sessionId, "snooze"], method: "DELETE")
        return try await sendJSON(request, as: SnoozeReply.self).pinned
    }

    private func sendSnooze(_ sessionId: String, body: SnoozeBody) async throws -> Bool {
        let request = try config.jsonRequest(["sessions", sessionId, "snooze"], body: body)
        return try await sendJSON(request, as: SnoozeReply.self).pinned
    }
}
