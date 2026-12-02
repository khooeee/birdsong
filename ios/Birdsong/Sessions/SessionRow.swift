import Foundation

/// What a rail row shows of a session. The list reconfigures a row only when this changes.
struct SessionRow: Equatable {
    /// The trailing marks, in order; the spinner takes the dot's place while the agent works.
    enum Badge: Equatable {
        case unread, spinner, error, stopped
    }

    let title: String
    let home: Bool
    let notice: String?
    let error: String?
    let unread: Bool
    let badges: [Badge]

    init(_ session: Session) {
        title = session.title
        home = session.home == true
        notice = session.continuationNotice
        error = session.status == .error ? session.error : nil
        unread = session.unread == true
        let working = session.status == .running || session.status == .connecting
        let stopped = session.stopped == true && !working
        badges = (unread && !working && !stopped ? [.unread] : [])
            + (working ? [.spinner] : stopped ? [.stopped] : session.status == .error ? [.error] : [])
    }
}
