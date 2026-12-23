import ActivityKit
import Foundation

/// Keeps one Live Activity per busy session: starts it when a turn starts, mirrors the rail while the
/// app is open, and hands its push token to the desktop so APNs keeps it current in the background.
///
/// `Activity` is a non-Sendable, nonisolated class, and the compiler's region isolation won't let an
/// instance be updated or ended from a MainActor region — even one read from `Activity.activities` there.
/// So every ActivityKit object is handled inside `LiveActivityKit`, which runs outside any actor, and this
/// class holds only Sendable state (start times, token tasks).
@MainActor
final class SessionLiveActivities {
    private var startedAt: [String: Date] = [:]
    private var tokenTasks: [String: Task<Void, Never>] = [:]
    private weak var client: BirdsongClient?

    func apply(sessions: [Session], client: BirdsongClient) async {
        let clientChanged = self.client !== client
        self.client = client
        let runningIds = LiveActivityKit.runningSessionIds
        let busyIds = Set(sessions.filter(\.isBusy).map(\.id))
        // Adopt activities a previous launch left running, so we never stack a second one per session.
        // A new client (repaired pairing) gets every activity's token task re-pointed at it.
        for id in runningIds where tokenTasks[id] == nil || clientChanged {
            if startedAt[id] == nil { startedAt[id] = LiveActivityKit.startedDate(sessionId: id) }
            watch(id)
        }
        for session in sessions where session.isBusy {
            if runningIds.contains(session.id) {
                let state = Self.state(for: session, startedAt: startedAt[session.id] ?? Date())
                await LiveActivityKit.update(sessionId: session.id, state: state)
            } else {
                start(session)
            }
        }
        for id in runningIds where !busyIds.contains(id) {
            tokenTasks[id]?.cancel()
            tokenTasks[id] = nil
            startedAt[id] = nil
            guard let session = sessions.first(where: { $0.id == id }) else {
                await LiveActivityKit.end(sessionId: id, state: nil, dismissal: .immediate)
                continue
            }
            var state = Self.state(for: session, startedAt: LiveActivityKit.startedDate(sessionId: id) ?? Date())
            state.status = session.status == .error ? "Failed" : "Finished"
            state.needsYou = false
            await LiveActivityKit.end(sessionId: id, state: state, dismissal: .after(Date().addingTimeInterval(60)))
            try? await client.unregisterLiveActivity(sessionId: id)
        }
    }

    private func start(_ session: Session) {
        guard ActivityAuthorizationInfo().areActivitiesEnabled else { return }
        let started = Date()
        startedAt[session.id] = started
        let requested = LiveActivityKit.request(
            sessionId: session.id,
            agent: session.agent,
            state: Self.state(for: session, startedAt: started)
        )
        if requested {
            watch(session.id)
        } else {
            startedAt[session.id] = nil
        }
    }

    /// Every new push token goes to the desktop; a rotated token replaces the last one there.
    private func watch(_ sessionId: String) {
        tokenTasks[sessionId]?.cancel()
        guard let client = self.client else { return }
        tokenTasks[sessionId] = LiveActivityKit.watchTokens(sessionId: sessionId, client: client)
    }

    static func state(for session: Session, startedAt: Date) -> SessionActivityAttributes.ContentState {
        let needsYou = session.permissionRequest != nil || session.question != nil
        return SessionActivityAttributes.ContentState(
            title: session.title,
            status: needsYou ? "Needs you" : (session.status == .connecting ? "Connecting" : "Working"),
            detail: session.workflow.map { "\($0.name) · \($0.position)" } ?? session.agent,
            needsYou: needsYou,
            startedAt: startedAt.timeIntervalSince1970
        )
    }
}

/// All ActivityKit object handling, outside any actor region so region isolation allows it.
private enum LiveActivityKit {
    static var runningSessionIds: [String] {
        Activity<SessionActivityAttributes>.activities.map(\.attributes.sessionId)
    }

    static func startedDate(sessionId: String) -> Date? {
        activity(sessionId: sessionId)?.content.state.startedDate
    }

    @discardableResult
    static func request(sessionId: String, agent: String, state: SessionActivityAttributes.ContentState) -> Bool {
        do {
            _ = try Activity.request(
                attributes: SessionActivityAttributes(sessionId: sessionId, agent: agent),
                content: ActivityContent(state: state, staleDate: nil),
                pushType: .token
            )
            return true
        } catch {
            return false
        }
    }

    static func update(sessionId: String, state: SessionActivityAttributes.ContentState) async {
        guard let activity = activity(sessionId: sessionId), activity.content.state != state else { return }
        await activity.update(ActivityContent(state: state, staleDate: nil))
    }

    static func end(sessionId: String, state: SessionActivityAttributes.ContentState?, dismissal: ActivityUIDismissalPolicy) async {
        guard let activity = activity(sessionId: sessionId) else { return }
        await activity.end(state.map { ActivityContent(state: $0, staleDate: nil) }, dismissalPolicy: dismissal)
    }

    static func watchTokens(sessionId: String, client: BirdsongClient) -> Task<Void, Never> {
        Task {
            guard let activity = activity(sessionId: sessionId) else { return }
            for await tokenData in activity.pushTokenUpdates {
                let token = tokenData.map { String(format: "%02x", $0) }.joined()
                guard let topic = Bundle.main.bundleIdentifier else { continue }
                try? await client.registerLiveActivity(sessionId: sessionId, token: token, sandbox: true, topic: topic)
            }
        }
    }

    private static func activity(sessionId: String) -> Activity<SessionActivityAttributes>? {
        Activity<SessionActivityAttributes>.activities.first { $0.attributes.sessionId == sessionId }
    }
}
