import Foundation

/// The Mac coordinates the mic and drives the call. Audio goes straight to Inworld.
final class VoiceClient: Sendable {
    private struct StartBody: Encodable {
        let sessionId: String
        let resume: Bool
        let micPaused: Bool
        let reason: String?
    }

    struct Start: Decodable {
        let mic: VoiceMic?
        let iceServers: [VoiceIceServer]
    }

    private struct Answer: Decodable {
        let sdp: String
    }

    private let config: ServerConfig
    private let session: URLSession

    init(config: ServerConfig) {
        self.config = config
        let configuration = URLSessionConfiguration.default
        // Outside on 5G: wait out a dead spot rather than fail at once, but not past the Mac's minute.
        configuration.waitsForConnectivity = true
        configuration.timeoutIntervalForRequest = 30
        configuration.timeoutIntervalForResource = 45
        session = URLSession(configuration: configuration)
    }

    /// ICE servers for a new call on a session. `resume` after a drop fails with 409 if voice was stopped or moved
    /// to another session meanwhile.
    func start(sessionId: String, resume: Bool, micPaused: Bool, reason: String?) async throws -> Start {
        let body = StartBody(sessionId: sessionId, resume: resume, micPaused: micPaused, reason: reason)
        let data = try await post(["voice", "start"], body: body)
        return try JSONDecoder().decode(Start.self, from: data)
    }

    func setMic(_ mic: VoiceMic) async throws {
        _ = try await post(["voice", "mic"], body: mic)
    }

    /// The phone's SDP offer → Inworld's answer; the Mac attaches to the call before replying.
    func answer(offer: String) async throws -> String {
        let data = try await post(["voice", "answer"], body: ["sdp": offer])
        return try JSONDecoder().decode(Answer.self, from: data).sdp
    }

    /// The call's media is up, so the Mac can start speaking notices.
    func opened() async throws {
        _ = try await post(["voice", "open"], body: [String: String]())
    }

    func stop() async throws {
        _ = try await post(["voice", "stop"], body: [String: String]())
    }

    private func post(_ path: [String], body: some Encodable) async throws -> Data {
        let request = try config.jsonRequest(path, body: body)
        let (data, response) = try await session.data(for: request)
        try ServerError.requireSuccess(response, body: data)
        return data
    }
}
