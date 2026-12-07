import Foundation

extension BirdsongClient {
    private struct UploadReply: Decodable {
        let path: String
    }

    /// Saves `image` on the Mac and returns its path there, to put in the prompt for the agent to read.
    func uploadImage(_ image: PromptImage, sessionId: String) async throws -> String {
        var request = config.request(["sessions", sessionId, "images"], method: "POST")
        request.setValue(image.mimeType, forHTTPHeaderField: "Content-Type")
        request.httpBody = image.data
        return try await sendJSON(request, as: UploadReply.self).path
    }

    /// A saved transcript image's bytes (`GET /images/:name`), from a name in a turn's or step's image list.
    func imageData(name: String) async throws -> Data {
        try await send(config.request(["images", name]))
    }
}
