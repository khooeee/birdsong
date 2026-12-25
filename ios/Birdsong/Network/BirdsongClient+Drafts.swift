import Foundation

extension BirdsongClient {
    @MainActor
    func flushCachedComposerDrafts() {
        guard demo == nil else { return }
        let prefix = ComposerDraftSync.cachePrefix(config)
        for key in UserDefaults.standard.dictionaryRepresentation().keys where key.hasPrefix(prefix) {
            composerDraft(sessionId: String(key.dropFirst(prefix.count))).flushSoon()
        }
    }

    func saveComposerDraft(_ text: String, sessionId: String) async throws -> ComposerDraft {
        if let demo {
            return try await demo.edit(sessionId) { $0.draft = ComposerDraft(text: text, revision: $0.draft.revision + 1) }.draft
        }
        let request = try config.jsonRequest(["sessions", sessionId, "draft"], method: "PUT", body: ["text": text])
        return try await sendJSON(request, as: ComposerDraft.self)
    }
}
