import Foundation

/// One scheduled session from the Mac's crons.json.
struct CronItem: Decodable, Sendable, Hashable {
    let agent: String
    let cron: String
    let cwd: String
    let enabled: Bool?
    let pin: Bool?
    let prompt: String
    let title: String?

    var isEnabled: Bool { enabled == true }
    var isPinned: Bool { pin == true }
    var displayTitle: String { title ?? "Untitled cron" }
    var agentLabel: String { SessionAgent(rawValue: agent)?.label ?? agent }
}

/// GET /crons: the whole list, its write revision, and any problems reading crons.json.
struct CronsSnapshot: Decodable, Sendable {
    let crons: [CronItem]
    let revision: String
    let errors: [String]
}
