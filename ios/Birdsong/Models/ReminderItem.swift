import Foundation

/// One reminder from the Mac's reminders.json. Pending until it fires, then kept as done.
struct ReminderItem: Decodable, Sendable, Hashable {
    let id: String
    /// ISO 8601 with a UTC offset.
    let dueAt: String
    let message: String
    let sessionId: String?
    let done: Bool?
    /// ISO 8601 with a UTC offset; when it fired.
    let triggeredAt: String?

    var dueDate: Date? { Self.parse(dueAt) }
    var triggeredDate: Date? { triggeredAt.flatMap(Self.parse) }

    private static func parse(_ value: String) -> Date? {
        let iso = ISO8601DateFormatter()
        iso.formatOptions = [.withInternetDateTime]
        if let date = iso.date(from: value) { return date }
        // Mac writes local time without fractional seconds; some older files omit the offset.
        let plain = DateFormatter()
        plain.locale = Locale(identifier: "en_US_POSIX")
        plain.dateFormat = "yyyy-MM-dd'T'HH:mm:ss"
        return plain.date(from: value)
    }
}

/// GET /reminders: pending soonest first, triggered newest first, plus any file errors.
struct RemindersSnapshot: Decodable, Sendable {
    let reminders: [ReminderItem]
    let done: [ReminderItem]
    let errors: [String]
}
