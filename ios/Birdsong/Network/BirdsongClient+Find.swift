import Foundation

extension BirdsongClient {
    private struct StopFindBody: Encodable {
        let id: String
    }

    /// Streams Find in History hits across all sessions on disk until `findDone`.
    func findInHistory(query: String, id: String) -> AsyncThrowingStream<RemoteEvent, any Error> {
        let items = [
            URLQueryItem(name: "q", value: query),
            URLQueryItem(name: "id", value: id),
        ]
        return events(["sessions", "find"], query: items, over: connection, firstWithin: .seconds(15))
    }

    /// Asks the Mac to stop scanning and flush any matches already found.
    func stopFindInHistory(id: String) async throws {
        _ = try await send(config.jsonRequest(["sessions", "find", "stop"], body: StopFindBody(id: id)))
    }

    /// Reopens an archived on-disk session onto the rail without changing focus on the Mac.
    func reopenSession(_ sessionId: String) async throws -> Session {
        try await sendJSON(config.request(["sessions", sessionId, "reopen"], method: "POST"), as: Session.self)
    }

    /// The reply body, or a `ServerError` for a non-2xx status.
    private func send(_ request: URLRequest) async throws -> Data {
        let (data, response) = try await connection.data(for: request)
        try ServerError.requireSuccess(response, body: data)
        return data
    }
}
