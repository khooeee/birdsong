import Foundation

/// A sample conversation. Only this value changes in the demo, never a saved desktop session.
struct DemoSession: Sendable {
    let id = UUID().uuidString
    private let createdAt = Date.now.timeIntervalSince1970 * 1000
    var title: String
    var agent: SessionAgent
    var folder: String
    var pinned = false
    var tags: [String] = []
    var unread = false
    var turns: [RemoteTurn] = []
    var draft = ComposerDraft(text: "", revision: 0)
    var bookmarks = SessionBookmarkSnapshot(bookmarks: [], revision: 0)

    static func examples() -> [DemoSession] {
        let folder = "/Projects/FieldNotes"
        var first = DemoSession(title: "Plan the field guide", agent: .codex, folder: folder, pinned: true, tags: ["Design"])
        first.append("What should we include in the first release?", reply: """
        Let’s start with **offline bird sightings**. Each entry needs a species, date and a short note.

        | Screen | Purpose |
        | --- | --- |
        | Journal | Browse recent sightings |
        | New sighting | Record a bird in the field |

        Send `summary` for a recap, or open **… → Files** to edit the sample README.
        """)
        first.append("Show me how a sighting is saved.", reply: """
        Every sighting is saved on the phone first, then synced when there’s a signal.

        ```mermaid
        \(DemoDiagram.source)
        ```

        Tap the diagram to open it full screen.
        """)
        var second = DemoSession(title: "Review offline storage", agent: .claude, folder: folder, tags: ["Review"], unread: true)
        second.append("What happens if there’s no signal?", reply: """
        Save each observation locally before updating the list. That way it’s still there when you reopen the journal.

        ```swift
        try journal.save(observation)
        sightings.append(observation)
        ```
        """)
        var third = DemoSession(title: "Check the release notes", agent: .codex, folder: folder, tags: ["Review"])
        third.append("Suggest a release note.", reply: "Record a sighting anywhere, even when you’re offline.")
        third.append("Make it shorter.", reply: "**Log birds offline.**")
        return [first, second, third]
    }

    var snapshot: Session {
        Session(
            id: id, title: title, agent: agent.rawValue, cwd: folder,
            workingFolders: [WorkingFolder(id: id, path: folder)], status: .ready, error: nil,
            createdAt: createdAt, resumeAt: nil, snooze: nil, workflow: nil, backgroundTasks: nil,
            pullRequestUrls: nil, interrupted: false, modelConfig: nil, usage: nil, unread: unread,
            tags: tags, home: false, supportsFork: true, supportsSteering: false, promptSuggestion: nil,
            permissionRequest: nil, question: nil
        )
    }

    mutating func respond(to prompt: String, document: DemoDocument) {
        let reply: String
        switch prompt.lowercased() {
        case "summary":
            reply = turns.isEmpty ? "This session is new." : turns.map { "• " + $0.user }.joined(separator: "\n")
        case "readme", "!cat readme.md": reply = document.text
        case "!pwd": reply = folder
        case "!ls": reply = DemoDocument.name
        default:
            reply = """
            **Offline demo** · Your message stayed on this device. No agent or command ran.

            Try `summary` to list the prompts in this session, `readme` to see the sample file, or `!ls` to list the folder.
            """
        }
        append(prompt, reply: reply)
        draft = ComposerDraft(text: "", revision: draft.revision + 1)
    }

    mutating func append(_ prompt: String, reply: String) {
        let id = UUID().uuidString
        turns.append(RemoteTurn(
            id: id, at: Date.now.timeIntervalSince1970 * 1000, status: .complete,
            user: prompt, userEventId: id + "-prompt", agentStarted: nil, queued: nil,
            assistant: reply, assistantEventId: id + "-reply", nonAgent: nil, handoff: nil,
            steers: nil, steerEventIds: nil, activity: nil, imageNames: nil
        ))
    }

    func detail(_ turnId: String) -> RemoteTurnDetail? {
        guard let turn = turns.first(where: { $0.id == turnId }) else { return nil }
        func item(_ id: String?, role: String, text: String) -> RemoteTurnItem {
            RemoteTurnItem(id: id ?? role, role: role, at: turn.at, text: text, queued: nil, status: nil,
                           task: nil, images: nil, imageNames: nil)
        }
        let items = [
            item(turn.userEventId, role: "user", text: turn.user),
            item(turn.assistantEventId, role: "assistant", text: turn.assistant ?? ""),
        ]
        return RemoteTurnDetail(turnId: turnId, status: .complete, order: items.map(\.id), items: items)
    }

    mutating func bookmark(turnId: String, eventId: String, saved: Bool) {
        var next = bookmarks.bookmarks.filter { $0.eventId != eventId }
        if saved, let item = detail(turnId)?.items.first(where: { $0.id == eventId }) {
            next.append(MessageBookmark(turnId: turnId, eventId: eventId, role: item.role, preview: item.text, at: item.at))
        }
        bookmarks = SessionBookmarkSnapshot(bookmarks: next, revision: bookmarks.revision + 1)
    }
}
