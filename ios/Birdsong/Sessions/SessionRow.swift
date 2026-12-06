import Foundation

/// What a rail row shows of a session. The list reconfigures a row only when this changes.
struct SessionRow: Equatable {
    /// The trailing marks, in order; the spinner takes the dot's place while the agent works.
    enum Badge: Equatable {
        case voice, unread, spinner, error, interrupted, snoozed, checkingPullRequest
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
        let pr = session.snoozedPullRequest.flatMap { GitHubPullRequest($0.url) }
        let reason = session.snoozedPullRequest?.waitsForApproval == true ? "approval" : "checks"
        snoozeNotice = pr.map { "Waiting for \(reason) on \($0.label)" } ?? session.snoozedUntil.map { until in
            let date = Date(timeIntervalSince1970: until / 1000)
            return "Snoozed until \(date.formatted(date: .abbreviated, time: .shortened))"
        }
        error = session.status == .error ? session.error : nil
        unread = session.unread == true
        let working = session.status == .running || session.status == .connecting
        let interrupted = session.isInterrupted && !working
        badges = (voice ? [.voice] : [])
            + (snoozeNotice == nil ? [] : [pr == nil ? .snoozed : .checkingPullRequest])
            + (unread && !working && !interrupted ? [.unread] : [])
            + (working ? [.spinner] : interrupted ? [.interrupted] : session.status == .error ? [.error] : [])
    }
}
