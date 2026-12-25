import Foundation

/// The calls the share sheet makes to the paired Mac, the same ones the app's composer and New Session make.
struct ShareClient: Sendable {
    private struct CreateBody: Encodable {
        let agent: String
        let cwd: String
        let pin = false
        let title: String
        let autoTitle: Bool
    }

    private struct SharingDisabled: LocalizedError {
        let errorDescription: String? = "Open Birdsong and allow sharing before sending."
    }

    private struct UploadReply: Decodable {
        let path: String
    }

    let config: ServerConfig
    private let connection: HTTPConnection

    /// Loading gives up sooner than the app does, since you're waiting with the sheet open.
    private static let loadTimeout: TimeInterval = 15

    init(config: ServerConfig) {
        self.config = config
        connection = HTTPConnection(config: config)
    }

    func sessions() async throws -> ShareTargets {
        try await sendJSON(loading(config.request(["sessions"])), as: ShareTargets.self)
    }

    /// Agents installed on the Mac, in its saved order.
    func agents() async throws -> [SessionAgent] {
        try await sendJSON(loading(config.request(["agents"])), as: [String].self).compactMap(SessionAgent.init(rawValue:))
    }

    /// Folders the Mac suggests for new sessions, most recent first.
    func recentFolders() async throws -> [String] {
        try await sendJSON(loading(config.request(["recent-folders"])), as: [String].self)
    }

    /// A session named `title` until agents that name sessions replace it. Its first message follows separately, so
    /// screenshots can be saved on the Mac first.
    func createSession(agent: SessionAgent, cwd: String, title: String) async throws -> ShareTarget {
        let body = CreateBody(agent: agent.rawValue, cwd: cwd, title: title, autoTitle: agent.generatesTitles)
        return try await sendJSON(config.jsonRequest(["sessions"], body: body), as: ShareTarget.self)
    }

    /// Saves `image` on the Mac and returns its path there, for the message.
    func uploadImage(_ image: PromptImage, sessionId: String) async throws -> String {
        var request = config.request(["sessions", sessionId, "images"], method: "POST")
        request.setValue(image.mimeType, forHTTPHeaderField: "Content-Type")
        request.httpBody = image.data
        return try await sendJSON(request, as: UploadReply.self).path
    }

    /// Sends, or steers into the running turn where the agent supports it, as the composer does.
    func sendPrompt(_ text: String, sessionId: String) async throws {
        let request = try config.jsonRequest(["sessions", sessionId, "prompt"], body: ["text": text])
        _ = try await send(request)
    }

    private func loading(_ request: URLRequest) -> URLRequest {
        var request = request
        request.timeoutInterval = Self.loadTimeout
        return request
    }

    /// The app can withdraw permission while the share sheet is still open, even between uploads.
    private func send(_ request: URLRequest) async throws -> Data {
        guard AIConsent.granted else {
            throw SharingDisabled()
        }
        let (data, response) = try await connection.data(for: request)
        try ServerError.requireSuccess(response, body: data)
        return data
    }

    private func sendJSON<T: Decodable>(_ request: URLRequest, as type: T.Type) async throws -> T {
        try JSONDecoder().decode(type, from: await send(request))
    }
}
