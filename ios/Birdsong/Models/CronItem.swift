import Foundation

/// One scheduled prompt from the Mac's crons.json: it starts a new session, or goes to Home when `target` is "home".
struct CronItem: Decodable, Sendable, Hashable {
    /// "new" or "home"; absent means "new".
    let target: String?
    /// Absent for Home crons, which use Home's agent.
    let agent: String?
    let cron: String
    /// Absent for Home crons, which use Home's folder.
    let cwd: String?
    let enabled: Bool?
    let pin: Bool?
    let prompt: String
    let title: String?

    var isHome: Bool { target == "home" }
    var isEnabled: Bool { enabled == true }
    var isPinned: Bool { !isHome && pin == true }
    var displayTitle: String { title ?? "Untitled cron" }
    /// "→ Home" for Home crons, otherwise the agent's name.
    var destinationLabel: String {
        if isHome { return "→ Home" }
        guard let agent else { return "" }
        return SessionAgent(rawValue: agent)?.label ?? agent
    }
}

/// GET /crons: the whole list, its write revision, and any problems reading crons.json.
struct CronsSnapshot: Decodable, Sendable {
    let crons: [CronItem]
    let revision: String
    let errors: [String]
}
