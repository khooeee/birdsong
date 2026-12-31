import Foundation

/// One offline workspace per visit. Subscriptions use the same snapshots as a paired Mac.
actor DemoWorkspace {
    private typealias Stream = AsyncThrowingStream<RemoteEvent, any Error>
    private var subscribers: [UUID: (path: [String], stream: Stream.Continuation)] = [:]
    private var sessions = DemoSession.examples()
    private var documents: [String: DemoDocument] = [:]

    nonisolated func events(_ path: [String]) -> AsyncThrowingStream<RemoteEvent, any Error> {
        AsyncThrowingStream { stream in
            let id = UUID()
            let start = Task { await self.subscribe(id, path: path, stream: stream) }
            stream.onTermination = { [weak self] _ in
                Task {
                    await start.value
                    await self?.remove(id)
                }
            }
        }
    }

    private func subscribe(_ id: UUID, path: [String], stream: Stream.Continuation) {
        subscribers[id] = (path, stream)
        if path == ["events"] {
            stream.yield(rail())
        } else if path.count >= 3, let session = sessions.first(where: { $0.id == path[1] }) {
            if path.count == 5 {
                stream.yield(session.detail(path[3]).map(RemoteEvent.turnDetail) ?? .turnGone)
            } else {
                stream.yield(.reset(session.turns))
                stream.yield(.draft(session.draft))
                stream.yield(.bookmarks(session.bookmarks))
            }
        } else {
            stream.finish(throwing: CocoaError(.featureUnsupported))
        }
    }

    private func remove(_ id: UUID) { subscribers[id] = nil }

    private func rail() -> RemoteEvent {
        let pinned = sessions.filter(\.pinned).map(\.snapshot)
        let recent = sessions.filter { !$0.pinned }.map(\.snapshot)
        return .sessions(SessionList(pinned: pinned, unpinned: recent))
    }

    private func publish(_ event: RemoteEvent, to path: [String]) {
        for subscriber in subscribers.values where subscriber.path == path {
            subscriber.stream.yield(event)
        }
    }

    func session(_ id: String) throws -> DemoSession {
        guard let session = sessions.first(where: { $0.id == id }) else { throw CocoaError(.fileNoSuchFile) }
        return session
    }

    @discardableResult
    func edit(_ id: String, _ change: @Sendable (inout DemoSession) -> Void) throws -> DemoSession {
        guard let index = sessions.firstIndex(where: { $0.id == id }) else { throw CocoaError(.fileNoSuchFile) }
        let previous = sessions[index]
        change(&sessions[index])
        let next = sessions[index]
        let path = ["sessions", id, "events"]
        if next.pinned != previous.pinned || next.snapshot != previous.snapshot {
            publish(rail(), to: ["events"])
        }
        if next.turns.count > previous.turns.count, let turn = next.turns.last { publish(.turn(turn), to: path) }
        if next.draft.revision != previous.draft.revision { publish(.draft(next.draft), to: path) }
        if next.bookmarks.revision != previous.bookmarks.revision { publish(.bookmarks(next.bookmarks), to: path) }
        return next
    }

    func create(agent: SessionAgent, folder: String, pinned: Bool, title: String?, prompt: String?, todo: Bool = false) -> Session {
        let name = title ?? prompt.map { todo ? $0 : String($0.prefix(50)) } ?? "New demo session"
        var next = DemoSession(title: name, agent: agent, folder: folder, pinned: pinned)
        if let prompt, todo {
            next.append(prompt, reply: "Not sent")
        } else if let prompt {
            next.respond(to: prompt, document: documents[folder] ?? DemoDocument())
        }
        return insert(next)
    }

    func fork(_ id: String) throws -> Session {
        let source = try session(id)
        return insert(DemoSession(title: source.title + " (copy)", agent: source.agent, folder: source.folder,
                                  pinned: source.pinned, tags: source.tags, turns: source.turns))
    }

    private func insert(_ next: DemoSession) -> Session {
        sessions.insert(next, at: 0)
        publish(rail(), to: ["events"])
        return next.snapshot
    }

    func respond(_ prompt: String, in id: String) throws {
        let document = try document(id)
        try edit(id) { $0.respond(to: prompt, document: document) }
    }

    func document(_ id: String) throws -> DemoDocument {
        documents[try session(id).folder] ?? DemoDocument()
    }

    func save(_ text: String, in id: String, base: Double?) throws -> FileWriteResult {
        var file = try document(id)
        if let base, file.revision != base {
            return FileWriteResult(ok: false, conflict: true, mtimeMs: file.revision)
        }
        file.revision += 1
        file.text = text
        documents[try session(id).folder] = file
        return FileWriteResult(ok: true, conflict: nil, mtimeMs: file.revision)
    }
}
