import Foundation

@main
enum CheckDemo {
    @MainActor
    static func main() async throws {
        // A missing event should fail the check instead of leaving it waiting for the stream.
        alarm(10)
        let client = BirdsongClient(config: .demo)
        precondition(ServerConfig(link: client.config.link) == nil)
        precondition(client.config.webSocketURL(path: ["voice", "phone"]) == nil)
        do {
            try await client.checkConnection()
            fatalError("A demo client must reject requests it can't serve offline")
        } catch CocoaError.featureUnsupported {}

        var rail = client.events(["events"], over: client.connection, firstWithin: .seconds(1)).makeAsyncIterator()
        guard case .sessions(let list) = try await rail.next(),
              let first = list.pinned.first, let second = list.unpinned.first else { fatalError("Missing sample sessions") }
        try await client.setPinned(true, sessionId: second.id)
        guard case .sessions(let update) = try await rail.next() else { fatalError("Missing list update") }
        precondition(update.pinned.contains { $0.id == second.id })

        let draft = client.composerDraft(sessionId: first.id)
        draft.edit("summary")
        let cacheKey = ComposerDraftSync.cachePrefix(client.config) + first.id
        precondition(UserDefaults.standard.object(forKey: cacheKey) == nil)
        try await draft.submit("summary") { revision in
            try await client.sendPrompt("summary", sessionId: first.id, draftRevision: revision)
        }
        precondition(draft.text.isEmpty)
        let path = ["sessions", first.id, "events"]
        var chat = client.events(path, over: client.connection, firstWithin: .seconds(1)).makeAsyncIterator()
        guard case .reset(let turns) = try await chat.next(), let turn = turns.last,
              let eventId = turn.assistantEventId else { fatalError("Missing demo reply") }
        precondition(turns.count > 1 && turn.assistant?.contains(turns[0].user) == true)
        let saved = try await client.setBookmark(sessionId: first.id, turnId: turn.id, eventId: eventId, saved: true)
        precondition(saved.bookmarks.first?.preview == turn.assistant)

        guard case .draft = try await chat.next(), case .bookmarks = try await chat.next(),
              case .bookmarks(let updated) = try await chat.next(), updated.revision == saved.revision
        else { fatalError("Missing bookmark update") }
        try await client.runShell("pwd", sessionId: first.id, draftRevision: nil)
        guard case .turn(let result) = try await chat.next(), result.assistant == first.cwd
        else { fatalError("Missing offline shell reply") }

        let file = first.cwd + "/README.md"
        guard case .text(_, let version) = try await client.readFile(file, sessionId: first.id) else { fatalError("Missing sample file") }
        let text = "# A new field guide\n\nSave sightings locally."
        let write = try await client.writeFile(file, text: text, baseMtimeMs: version, sessionId: first.id)
        let stale = try await client.writeFile(file, text: "", baseMtimeMs: version, sessionId: second.id)
        precondition(write.ok && !stale.ok && stale.conflict == true)
        let diff = try await client.gitDiff(sessionId: first.id, scope: .all)
        guard let change = diff.repositories.first?.files.first else { fatalError("Missing file change") }
        let patch = try await client.gitPatch(sessionId: first.id, root: first.cwd, file: change, scope: .all, fullContext: true)
        let lines = patch.hunks.flatMap(\.lines)
        precondition(lines.filter { $0.kind != .removed }.map(\.text).joined(separator: "\n") == text)
        let newSession = try await client.createSession(agent: .codex, cwd: first.cwd, pin: false, prompt: "readme")
        let created = try await client.demo?.session(newSession.id)
        precondition(created?.turns.first?.assistant == text)
        let fresh = BirdsongClient(config: .demo)
        let oldSession = try? await fresh.session(id: first.id)
        precondition(oldSession == nil)
        print("Passed offline demo checks")
    }
}
