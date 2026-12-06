import Foundation

extension BirdsongClient {
    /// Nil fields are left out: Home crons send `target` and no agent, folder or pin.
    private struct CronBody: Encodable {
        let target: String?
        let agent: String?
        let cron: String
        let cwd: String?
        let prompt: String
        let title: String?
        let enabled: Bool
        let pin: Bool?
    }

    private struct ReminderBody: Encodable {
        let message: String
        let dueAt: String
    }

    /// Every cron in the Mac's crons.json, in file order.
    func crons() async throws -> CronsSnapshot {
        try await sendJSON(config.request(["crons"]), as: CronsSnapshot.self)
    }

    /// Adds one cron on the Mac and returns the full list after adding.
    /// With `session` nil the cron sends its prompt to Home; otherwise each run starts a session with that agent and folder.
    func addCron(session: (agent: SessionAgent, cwd: String, pin: Bool)?, cron: String, prompt: String, title: String?, enabled: Bool) async throws -> CronsSnapshot {
        let body = CronBody(
            target: session == nil ? "home" : nil, agent: session?.agent.rawValue, cron: cron, cwd: session?.cwd,
            prompt: prompt, title: title, enabled: enabled, pin: session?.pin
        )
        return try await sendJSON(config.jsonRequest(["crons"], method: "POST", body: body), as: CronsSnapshot.self)
    }

    /// Pending reminders soonest first, then the ones that already fired.
    func reminders() async throws -> RemindersSnapshot {
        try await sendJSON(config.request(["reminders"]), as: RemindersSnapshot.self)
    }

    /// Adds one reminder on the Mac, due at an ISO 8601 time with an offset.
    func addReminder(message: String, dueAt: String) async throws -> ReminderItem {
        let body = ReminderBody(message: message, dueAt: dueAt)
        return try await sendJSON(config.jsonRequest(["reminders"], method: "POST", body: body), as: ReminderItem.self)
    }

    /// Deletes one reminder that already fired and returns it.
    @discardableResult
    func deleteTriggeredReminder(id: String) async throws -> ReminderItem {
        try await sendJSON(config.request(["reminders", id], method: "DELETE"), as: ReminderItem.self)
    }
}
