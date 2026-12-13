import Foundation

/// Mobile voice uses the Mac's audio socket. Stop also works during a reconnect.
final class VoiceClient: Sendable {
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

    /// The direct voice socket URL; connecting it starts (or resumes) the call on the Mac.
    func directVoiceURL(sessionId: String, resume: Bool, micPaused: Bool) -> URL? {
        var query = [
            URLQueryItem(name: "token", value: config.token),
            URLQueryItem(name: "sessionId", value: sessionId),
        ]
        if resume { query.append(URLQueryItem(name: "resume", value: "1")) }
        if micPaused { query.append(URLQueryItem(name: "micPaused", value: "1")) }
        return config.webSocketURL(path: ["voice", "phone"], query: query)
    }

    func stop() async throws {
        let request = try config.jsonRequest(["voice", "stop"], body: [String: String]())
        let (data, response) = try await session.data(for: request)
        try ServerError.requireSuccess(response, body: data)
    }
}
