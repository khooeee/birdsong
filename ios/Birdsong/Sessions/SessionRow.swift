import Foundation

/// What a rail row shows of a session. The list reconfigures a row only when this changes.
struct SessionRow: Equatable {
    /// The trailing marks, in order; the spinner takes the dot's place while the agent works, and the approval or
    /// question mark takes the spinner's while a tool call or a question waits for the user. Voice and a running background
    /// task show beside them.
    enum Badge: Equatable {
        case voice, backgroundTask, unread, spinner, approval, question, error, interrupted
    }

    let title: String
    let folderAndAgent: String
    let home: Bool
    let notice: String?
    let snoozeNotice: String?
    let error: String?
    let unread: Bool
    /// Voice on this phone is on this session.
    let voice: Bool
    let badges: [Badge]

    init(_ session: Session, voice: Bool) {
        self.voice = voice
        title = session.title
        let folder = session.cwd.split(separator: "/").last.map(String.init) ?? session.cwd
        folderAndAgent = folder.isEmpty ? session.agent : "\(folder) (\(session.agent))"
        home = session.home == true
        notice = session.continuationNotice
        snoozeNotice = session.snooze?.label
        error = session.status == .error ? session.error : nil
        unread = session.unread == true
        let working = session.status == .running || session.status == .connecting
        let interrupted = session.isInterrupted && !working
        let waiting: [Badge] = session.permissionRequest != nil ? [.approval]
            : session.question != nil ? [.question] : working ? [.spinner] : []
        badges = (voice ? [.voice] : [])
            + (session.hasRunningBackgroundTask ? [.backgroundTask] : [])
            + (unread && !working && !interrupted ? [.unread] : [])
            + (!waiting.isEmpty ? waiting : interrupted ? [.interrupted] : session.status == .error ? [.error] : [])
    }

    /// Sessions whose row looks different now. Fields the row doesn't show (model, folders, suggestions) change often
    /// while agents work.
    static func changedIds(from previous: [String: Session], to next: [String: Session], voicedId: String?) -> [String] {
        next.compactMap { id, session in
            let voice = id == voicedId
            guard let old = previous[id], SessionRow(old, voice: voice) != SessionRow(session, voice: voice) else { return nil }
            return id
        }
    }
}
