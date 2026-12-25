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
        if let demo { return try await demo.session(id).snapshot }
        return try await sendJSON(config.request(["sessions", id]), as: Session.self)
    }

    func listFolder(_ path: String, sessionId: String) async throws -> DirListing {
        if demo != nil { return .entries([DirEntry(name: DemoDocument.name, kind: .file)]) }
        return try await sendJSON(fileRequest(["sessions", sessionId, "files"], path: path), as: DirListing.self)
    }

    func readFile(_ path: String, sessionId: String) async throws -> FileContent {
        if let demo {
            let file = try await demo.document(sessionId)
            return .text(file.text, mtimeMs: file.revision)
        }
        return try await sendJSON(fileRequest(["sessions", sessionId, "file"], path: path), as: FileContent.self)
    }

    /// Saves `text`; refused with `conflict` if the file changed since `baseMtimeMs`. Nil overwrites.
    func writeFile(_ path: String, text: String, baseMtimeMs: Double?, sessionId: String) async throws -> FileWriteResult {
        if let demo { return try await demo.save(text, in: sessionId, base: baseMtimeMs) }
        let body = WriteFileBody(path: path, text: text, baseMtimeMs: baseMtimeMs)
        let request = try config.jsonRequest(["sessions", sessionId, "file"], method: "PUT", body: body)
        return try await sendJSON(request, as: FileWriteResult.self)
    }

    private func fileRequest(_ route: [String], path: String) -> URLRequest {
        var request = config.request(route)
        guard let url = request.url, var components = URLComponents(url: url, resolvingAgainstBaseURL: false) else { return request }
        components.percentEncodedQuery = "path=" + (path.addingPercentEncoding(withAllowedCharacters: Self.queryValueAllowed) ?? "")
        request.url = components.url
        return request
    }
}
