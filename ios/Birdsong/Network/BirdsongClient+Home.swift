import Foundation

extension BirdsongClient {
    /// Start Fresh: closes the Home chat, which Find in History keeps, and returns the new, empty one.
    /// Throws a 409 `ServerError` while Home is working, unless `stop` is set.
    func startFreshHome(stop: Bool) async throws -> Session {
        try await sendJSON(config.jsonRequest(["home", "fresh"], body: ["stop": stop]), as: Session.self)
    }
}
