import UIKit

/// What the rail shows over its list: offline, still loading, no sessions on the Mac, or none under Unread only or tags.
/// Nil when there are rows to show.
enum RailEmptyState {
    static func configuration(
        sessions: some Collection<Session>,
        filter: SessionListFilter,
        connection: EventSubscription.State,
        reachHint: String,
        loaded: Bool
    ) -> UIContentUnavailableConfiguration? {
        if sessions.isEmpty { return configuration(connection: connection, reachHint: reachHint, loaded: loaded) }
        guard filter.unreadOnly || !filter.tags.isEmpty, filter.text.isEmpty,
              !sessions.contains(where: { $0.home != true && filter.shows($0) }) else { return nil }
        return .message(filter.tags.isEmpty ? "No unread sessions" : "No matching sessions")
    }

    private static func configuration(
        connection: EventSubscription.State,
        reachHint: String,
        loaded: Bool
    ) -> UIContentUnavailableConfiguration {
        if case .offline(let message) = connection {
            return .message(
                "Can't reach Birdsong",
                detail: "\(message)\n\(reachHint)",
                systemImage: "wifi.exclamationmark"
            )
        }
        guard loaded else { return .loading() }
        return .message("No sessions")
    }
}
