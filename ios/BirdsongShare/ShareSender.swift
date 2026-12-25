import Foundation

/// Sends one share. It remembers the steps that worked, so Try Again carries on: a new session is made once and the
/// screenshots are saved on the Mac once.
@MainActor
final class ShareSender {
    struct AgentFailed: LocalizedError {
        let message: String
        var errorDescription: String? { message }
    }

    private let client: ShareClient
    private let items: SharedItems
    private var created: ShareTarget?
    private var imagePaths: [String]?

    init(client: ShareClient, items: SharedItems) {
        self.client = client
        self.items = items
    }

    /// Returns the session it went to.
    func send(note: String, to destination: ShareDestination) async throws -> ShareTarget {
        let target = try await session(for: destination, note: note)
        let paths = try await upload(sessionId: target.id)
        try await client.sendPrompt(SharePrompt.text(note: note, items: items, imagePaths: paths), sessionId: target.id)
        return target
    }

    private func session(for destination: ShareDestination, note: String) async throws -> ShareTarget {
        switch destination {
        case .session(let target):
            return target
        case .newSession(let agent, let cwd):
            if let created { return created }
            let title = SharePrompt.title(note: note, items: items)
            let session = try await client.createSession(agent: agent, cwd: cwd, title: title)
            if session.status == "error" { throw AgentFailed(message: session.error ?? "The session failed to start.") }
            created = session
            return session
        }
    }

    /// The Mac keeps uploads in one folder whatever the session, so paths saved for one session work for another.
    private func upload(sessionId: String) async throws -> [String] {
        if let imagePaths { return imagePaths }
        var paths: [String] = []
        for image in items.images {
            paths.append(try await client.uploadImage(image, sessionId: sessionId))
        }
        imagePaths = paths
        return paths
    }
}
