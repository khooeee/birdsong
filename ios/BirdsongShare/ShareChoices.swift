import Foundation

/// The last session, agent and folder you shared to, kept by the share sheet so the next share starts there.
struct ShareChoices {
    private let defaults = UserDefaults.standard

    var sessionId: String? { defaults.string(forKey: "share.lastSession") }
    var agent: SessionAgent? { defaults.string(forKey: "share.lastAgent").flatMap(SessionAgent.init(rawValue:)) }
    var folder: String? { defaults.string(forKey: "share.lastFolder") }

    func remember(_ destination: ShareDestination, sentTo session: ShareTarget) {
        defaults.set(session.id, forKey: "share.lastSession")
        if case .newSession(let agent, let cwd) = destination {
            defaults.set(agent.rawValue, forKey: "share.lastAgent")
            defaults.set(cwd, forKey: "share.lastFolder")
        }
    }
}
