import Foundation

extension BirdsongClient {
    private struct LiveActivityBody: Encodable {
        let sessionId: String
        let token: String
        let sandbox: Bool
        /// The app's bundle id; APNs pushes to an activity must target it.
        let topic: String
    }

    /// Hands one Live Activity's APNs token to the desktop, which pushes its updates from here on.
    /// `sandbox` is true for an Xcode install, matching the device-token registration.
    func registerLiveActivity(sessionId: String, token: String, sandbox: Bool, topic: String) async throws {
        let body = LiveActivityBody(sessionId: sessionId, token: token, sandbox: sandbox, topic: topic)
        _ = try await send(config.jsonRequest(["live-activity"], body: body))
    }

    /// The activity ended here; the desktop stops pushing to it.
    func unregisterLiveActivity(sessionId: String) async throws {
        struct Body: Encodable { let sessionId: String }
        _ = try await send(config.jsonRequest(["live-activity"], method: "DELETE", body: Body(sessionId: sessionId)))
    }
}
