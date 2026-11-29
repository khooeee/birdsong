import Foundation

extension BirdsongClient {
    private struct DiffUnavailable: LocalizedError {
        let errorDescription: String? = "Update Birdsong on your Mac to use Diff."
    }

    func gitDiff(sessionId: String, scope: GitDiffScope) async throws -> GitDiffSnapshot {
        let request = diffRequest(["sessions", sessionId, "diff"], query: [URLQueryItem(name: "scope", value: scope.rawValue)])
        do {
            return try JSONDecoder().decode(GitDiffSnapshot.self, from: await send(request))
        } catch let error as ServerError where error.status == 404 && error.message == "Not found" {
            throw DiffUnavailable()
        }
    }

    func gitPatch(
        sessionId: String, root: String, file: GitDiffFile, scope: GitDiffScope, fullContext: Bool
    ) async throws -> GitFilePatch {
        var query = [
            URLQueryItem(name: "root", value: root),
            URLQueryItem(name: "path", value: file.path),
            URLQueryItem(name: "scope", value: scope.rawValue),
            URLQueryItem(name: "fullContext", value: fullContext ? "true" : "false"),
        ]
        if let oldPath = file.oldPath { query.append(URLQueryItem(name: "oldPath", value: oldPath)) }
        let request = diffRequest(["sessions", sessionId, "diff", "patch"], query: query)
        return try JSONDecoder().decode(GitFilePatch.self, from: await send(request))
    }

    private func diffRequest(_ path: [String], query: [URLQueryItem]) -> URLRequest {
        var request = request(path)
        guard let url = request.url, var components = URLComponents(url: url, resolvingAgainstBaseURL: false) else { return request }
        components.queryItems = query
        // URLSearchParams interprets a bare plus as a space.
        components.percentEncodedQuery = components.percentEncodedQuery?.replacingOccurrences(of: "+", with: "%2B")
        request.url = components.url
        return request
    }
}
