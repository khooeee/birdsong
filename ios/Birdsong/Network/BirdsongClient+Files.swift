import Foundation

/// The session's files on the Mac, limited to its working folders. Paths are absolute.
extension BirdsongClient {
    private struct WriteFileBody: Encodable {
        let path: String
        let text: String
        let baseMtimeMs: Double?

        private enum CodingKeys: String, CodingKey {
            case path, text, baseMtimeMs
        }

        /// Sends `baseMtimeMs: null` to overwrite, rather than leaving the key out.
        func encode(to encoder: any Encoder) throws {
            var container = encoder.container(keyedBy: CodingKeys.self)
            try container.encode(path, forKey: .path)
            try container.encode(text, forKey: .text)
            try container.encode(baseMtimeMs, forKey: .baseMtimeMs)
        }
    }

    /// Unreserved ASCII and `/`; everything else is escaped, so a `+` in a name isn't read as a space.
    private static let queryValueAllowed = CharacterSet(
        charactersIn: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~/"
    )

    /// One session as the Mac has it now, with its current working folders.
    func session(id: String) async throws -> Session {
        try JSONDecoder().decode(Session.self, from: await send(request(["sessions", id])))
    }

    func listFolder(_ path: String, sessionId: String) async throws -> DirListing {
        try JSONDecoder().decode(DirListing.self, from: await send(fileRequest(["sessions", sessionId, "files"], path: path)))
    }

    func readFile(_ path: String, sessionId: String) async throws -> FileContent {
        try JSONDecoder().decode(FileContent.self, from: await send(fileRequest(["sessions", sessionId, "file"], path: path)))
    }

    /// Saves `text`; refused with `conflict` if the file changed since `baseMtimeMs`. Nil overwrites.
    func writeFile(_ path: String, text: String, baseMtimeMs: Double?, sessionId: String) async throws -> FileWriteResult {
        var request = request(["sessions", sessionId, "file"], method: "PUT")
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.httpBody = try JSONEncoder().encode(WriteFileBody(path: path, text: text, baseMtimeMs: baseMtimeMs))
        return try JSONDecoder().decode(FileWriteResult.self, from: await send(request))
    }

    private func fileRequest(_ route: [String], path: String) -> URLRequest {
        var request = request(route)
        guard let url = request.url, var components = URLComponents(url: url, resolvingAgainstBaseURL: false) else { return request }
        components.percentEncodedQuery = "path=" + (path.addingPercentEncoding(withAllowedCharacters: Self.queryValueAllowed) ?? "")
        request.url = components.url
        return request
    }
}
