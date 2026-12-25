import Foundation

extension BirdsongClient {
    func readBookmarks(sessionId: String) async throws -> SessionBookmarkSnapshot {
        if let demo { return try await demo.session(sessionId).bookmarks }
        return try await sendJSON(config.request(["sessions", sessionId, "bookmarks"]), as: SessionBookmarkSnapshot.self)
    }

    func setBookmark(sessionId: String, turnId: String, eventId: String, saved: Bool) async throws -> SessionBookmarkSnapshot {
        if let demo {
            return try await demo.edit(sessionId) { $0.bookmark(turnId: turnId, eventId: eventId, saved: saved) }.bookmarks
        }
        struct BookmarkEdit: Encodable {
            let turnId: String
            let eventId: String
            let saved: Bool
        }
        let body = BookmarkEdit(turnId: turnId, eventId: eventId, saved: saved)
        let request = try config.jsonRequest(["sessions", sessionId, "bookmarks"], method: "PUT", body: body)
        return try await sendJSON(request, as: SessionBookmarkSnapshot.self)
    }
}
