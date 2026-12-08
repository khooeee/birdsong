import Foundation

extension BirdsongClient {
    private struct PermissionBody: Encodable { let requestId: String; let optionId: String }
    private struct PermissionReply: Decodable { let ok: Bool }

    /// Answer the tool call a session waits on with one of its options.
    func answerPermission(_ optionId: String, requestId: String, sessionId: String) async throws {
        let body = PermissionBody(requestId: requestId, optionId: optionId)
        let request = try config.jsonRequest(["sessions", sessionId, "permission"], body: body)
        _ = try await sendJSON(request, as: PermissionReply.self)
    }
}
