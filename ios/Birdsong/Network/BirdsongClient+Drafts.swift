import Foundation

extension BirdsongClient {
    @MainActor
    func flushCachedComposerDrafts() {
        let prefix = ComposerDraftSync.cachePrefix(config)
        for key in UserDefaults.standard.dictionaryRepresentation().keys where key.hasPrefix(prefix) {
            composerDraft(sessionId: String(key.dropFirst(prefix.count))).flushSoon()
        }
    }

    func saveComposerDraft(_ text: String, sessionId: String) async throws -> ComposerDraft {
        let request = try config.jsonRequest(["sessions", sessionId, "draft"], method: "PUT", body: ["text": text])
        return try await sendJSON(request, as: ComposerDraft.self)
    }
}
