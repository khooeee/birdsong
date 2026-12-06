import Foundation

/// One desktop session as the rail lists it.
struct Session: Decodable, Sendable, Hashable, Identifiable {
    enum Status: String, Decodable, Sendable {
        case idle, connecting, ready, running, error
    }

    let id: String
    let title: String
    let agent: String
    let agentSessionId: String?
    let cwd: String
    /// Roots of the session's Files view; absent from an older Mac app.
    let workingFolders: [WorkingFolder]?
    let status: Status
    let error: String?
    let createdAt: Double
    let resumeAt: Double?
    let snoozedUntil: Double?
    let snoozedPullRequest: PullRequestSnooze?
    /// Sent to the agent when the snooze ends; absent when there are none, or from an older Mac app.
    let snoozePrompts: SnoozePrompts?
    /// Quitting interrupted this session mid-turn. Older desktop apps send "paused".
    private let interrupted: Bool?
    private let paused: Bool?
    let modelConfig: SessionModelConfig?
    /// Context window tokens; absent until the agent reports them, or from an older Mac app.
    let usage: SessionUsage?
    /// Absent when Plan mode isn't offered or the Mac predates remote planning.
    let planActive: Bool?
    /// A turn finished while the session was off screen; absent from an older Mac app.
    var unread: Bool?
    /// The Home session, pinned above the others. Absent from an older Mac app.
    let home: Bool?
    /// False when the agent can't fork; absent until one of its kind connects, or from an older Mac app.
    let supportsFork: Bool?
    /// The agent's predicted next prompt; absent when it has none, or from an older Mac app.
    let promptSuggestion: PromptSuggestion?

    var isInterrupted: Bool { interrupted ?? paused ?? false }
    var isSnoozed: Bool { snoozedUntil != nil || snoozedPullRequest != nil }

    var continuationNotice: String? {
        guard let resumeAt else { return nil }
        let date = Date(timeIntervalSince1970: resumeAt / 1000)
        return "Continues automatically \(date.formatted(date: .abbreviated, time: .shortened)) after quota resets"
    }
}
