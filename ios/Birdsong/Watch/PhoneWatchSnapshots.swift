import Foundation

enum PhoneWatchSnapshots {
    private struct Rail: Decodable {
        let pinned: [WatchSessionSummary]
        let unpinned: [WatchSessionSummary]
    }

    private struct Transcript: Decodable {
        let turns: [RemoteTurn]
    }

    static func load(_ request: WatchRequest) async throws -> WatchSnapshot {
        let reference: WatchSessionReference?
        switch request {
        case .sessions: reference = nil
        case .chat(let session): reference = session
        }

        let config = try configFor(reference?.server)
        let client = BirdsongClient(config: config)
        let server = config.baseURL.absoluteString
        guard let reference else {
            let rail = try await client.sendJSON(read(config, ["sessions"]), as: Rail.self)
            let sessions = (rail.pinned + rail.unpinned).prefix(10).map(compactSummary)
            return .sessions(.init(server: server, sessions: sessions))
        }

        let sessionPath = ["sessions", reference.id]
        let query = [URLQueryItem(name: "last", value: "5"), URLQueryItem(name: "format", value: "remote")]
        async let summary = client.sendJSON(read(config, sessionPath), as: WatchSessionSummary.self)
        async let transcript = client.sendJSON(read(config, sessionPath + ["transcript"], query: query), as: Transcript.self)
        let (session, chat) = try await (summary, transcript)
        if session.unread == true {
            Task { try? await client.setUnread(false, sessionId: reference.id) }
        }
        let turns = chat.turns.map(watchTurn)
        let shortSession = compactSummary(session)
        let snapshot = WatchSnapshot.chat(.init(server: server, session: shortSession, turns: turns))
        // Size the actual payload. Binary property lists can encode multilingual text as UTF-16.
        if try PropertyListEncoder().encode(snapshot).count <= 48_000 { return snapshot }
        return .chat(.init(server: server, session: shortSession, turns: turns.map(compactTurn)))
    }

    static func configFor(_ server: String?) throws -> ServerConfig {
        let store = PairingStore()
        if let server {
            guard let config = store.loadAll().first(where: { $0.baseURL.absoluteString == server }) else {
                throw WatchPairingError(message: "Pair this Mac again in Birdsong on your iPhone.")
            }
            return config
        }
        guard let config = store.load() else { throw WatchPairingError(message: "Pair Birdsong with your Mac on your iPhone.") }
        return config
    }

    private static func read(_ config: ServerConfig, _ path: [String], query: [URLQueryItem] = []) -> URLRequest {
        var request = config.request(path, query: query)
        request.timeoutInterval = 8
        return request
    }

    private static func watchTurn(_ turn: RemoteTurn) -> WatchSnapshot.Turn {
        .init(
            id: turn.id,
            user: turn.user,
            systemPrompt: turn.agentStarted == true || turn.handoff == true,
            steers: turn.steers?.joined(separator: "\n\n") ?? "",
            assistant: turn.assistant ?? "",
            status: turn.status.rawValue,
            queued: turn.queued
        )
    }

    private static func compactSummary(_ session: WatchSessionSummary) -> WatchSessionSummary {
        .init(id: session.id, title: excerpt(session.title, bytes: 500), status: session.status, unread: session.unread)
    }

    private static func compactTurn(_ turn: WatchSnapshot.Turn) -> WatchSnapshot.Turn {
        .init(
            id: turn.id, user: excerpt(turn.user, bytes: 1_500), systemPrompt: turn.systemPrompt,
            steers: excerpt(turn.steers, bytes: 1_500),
            assistant: excerpt(turn.assistant, bytes: 1_500), status: turn.status, queued: turn.queued
        )
    }

    private static func excerpt(_ text: String, bytes limit: Int) -> String {
        let bytes = text.utf8
        guard bytes.count > limit else { return text }
        var end = bytes.index(bytes.startIndex, offsetBy: limit)
        while bytes[end] & 0b1100_0000 == 0b1000_0000 {
            bytes.formIndex(before: &end)
        }
        return String(decoding: bytes[..<end], as: UTF8.self) + "…"
    }
}

private struct WatchPairingError: LocalizedError {
    let message: String
    var errorDescription: String? { message }
}
