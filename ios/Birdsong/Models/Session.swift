import Foundation

/// One desktop session as the rail lists it.
struct Session: Decodable, Sendable, Hashable, Identifiable {
    enum Status: String, Decodable, Sendable {
        case idle, connecting, ready, running, error
    }

    let id: String
    let title: String
    let agent: String
    let cwd: String
    /// Roots of the session's Files view; absent from an older Mac app.
    let workingFolders: [WorkingFolder]?
    let status: Status
    let error: String?
    let createdAt: Double
    let resumeAt: Double?
    /// The pending snooze; absent when there is none.
    let snooze: SessionSnooze?
    let workflow: WorkflowProgress?
    /// Commands its agent left running; absent when there are none, or from an older Mac app.
    let backgroundTasks: [BackgroundTask]?
    let pullRequestUrls: [String]?
    /// Quitting interrupted this session mid-turn.
    let interrupted: Bool?
    let modelConfig: SessionModelConfig?
    /// Context window tokens; absent until the agent reports them, or from an older Mac app.
    let usage: SessionUsage?
    /// A turn finished while the session was off screen; absent from an older Mac app.
    var unread: Bool?
    /// Labels the rail filters by; absent when there are none, or from an older Mac app.
    let tags: [String]?
    /// The Home session, pinned above the others. Absent from an older Mac app.
    let home: Bool?
    /// False when the agent can't fork; absent until one of its kind connects, or from an older Mac app.
    let supportsFork: Bool?
    /// False when a message sent while it works waits as its own turn; absent until one of its kind connects, or from an older Mac app.
    let supportsSteering: Bool?
    /// The agent's predicted next prompt; absent when it has none, or from an older Mac app.
    let promptSuggestion: PromptSuggestion?
    /// The oldest tool call waiting for approval; absent when none is, or from an older Mac app.
    let permissionRequest: PermissionRequest?
    /// The oldest agent question waiting for the user; absent when none is, or from an older Mac app.
    let question: AgentQuestion?

    var hasRunningBackgroundTask: Bool { backgroundTasks?.contains(where: \.isRunning) == true }
    var isInterrupted: Bool { interrupted ?? false }
    var isSnoozed: Bool { snooze != nil }
    /// Starting or mid-turn, as the desktop reports it.
    var isBusy: Bool { status == .running || status == .connecting }

    var continuationNotice: String? {
        guard let resumeAt else { return nil }
        let date = Date(timeIntervalSince1970: resumeAt / 1000)
        return "Continues automatically \(date.formatted(date: .abbreviated, time: .shortened)) after quota resets"
    }
}
