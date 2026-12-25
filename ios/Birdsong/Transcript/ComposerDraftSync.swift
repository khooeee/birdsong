import Foundation

/// One session's saved text and any local edit waiting to reach the desktop.
@MainActor
final class ComposerDraftSync {
    private struct Pending {
        let text: String
        let id = UUID()
    }

    var onChange: ((String) -> Void)?
    var text: String { pending?.text ?? saved?.text ?? "" }

    private weak var client: BirdsongClient?
    private let sessionId: String
    private let cacheKey: String?
    private var saved: ComposerDraft?
    private var pending: Pending?
    private var timer: Task<Void, Never>?
    private var writing: Task<Void, Never>?

    static func cachePrefix(_ config: ServerConfig) -> String {
        "pending-composer-draft:\(config.baseURL.absoluteString)|"
    }

    init(client: BirdsongClient, sessionId: String) {
        self.client = client
        self.sessionId = sessionId
        cacheKey = client.demo == nil ? Self.cachePrefix(client.config) + sessionId : nil
        if let cacheKey { pending = UserDefaults.standard.string(forKey: cacheKey).map { Pending(text: $0) } }
    }

    func edit(_ text: String) {
        setPending(Pending(text: text))
        timer?.cancel()
        timer = Task { [weak self] in
            try? await Task.sleep(for: .milliseconds(300))
            guard !Task.isCancelled else { return }
            self?.flushSoon()
        }
    }

    func receive(_ draft: ComposerDraft) {
        guard saved.map({ draft.revision > $0.revision }) ?? true else { return }
        saved = draft
        onChange?(text)
    }

    func flushSoon() {
        Task { await flush() }
    }

    func submit(_ text: String, action: (Int?) async throws -> Void) async throws {
        let submitting = pending
        await flush()
        let revision = saved?.text == text ? saved?.revision : nil
        try await action(revision)
        if let submitting, pending?.id == submitting.id, submitting.text == text {
            setPending(nil)
        }
        if let revision, saved?.revision == revision {
            saved = ComposerDraft(text: "", revision: revision)
        }
        onChange?(self.text)
    }

    private func flush() async {
        timer?.cancel()
        timer = nil
        if let writing {
            await writing.value
            return
        }
        guard pending != nil, let client else { return }
        let task = Task { await writePending(client) }
        writing = task
        await task.value
        writing = nil
    }

    private func writePending(_ client: BirdsongClient) async {
        while let sending = pending {
            do {
                receive(try await client.saveComposerDraft(sending.text, sessionId: sessionId))
            } catch {
                // Keep the local edit for the next reconnect or edit.
                return
            }
            if pending?.id == sending.id { setPending(nil) }
            onChange?(text)
        }
    }

    private func setPending(_ next: Pending?) {
        pending = next
        if let cacheKey { UserDefaults.standard.set(next?.text, forKey: cacheKey) }
    }
}
