import Foundation

extension BirdsongClient {
    /// Saves `image` on the Mac and returns its path there, to put in the prompt for the agent to read.
    func uploadImage(_ image: PromptImage, sessionId: String) async throws -> String {
        try await sendJSON(image.uploadRequest(config, sessionId: sessionId), as: PromptImage.Uploaded.self).path
    }

    /// A saved transcript image's bytes (`GET /images/:name`), from a name in a turn's or step's image list.
    func imageData(name: String) async throws -> Data {
        try await send(config.request(["images", name]))
    }
}
