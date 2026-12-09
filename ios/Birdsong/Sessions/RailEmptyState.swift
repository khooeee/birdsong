import UIKit

/// What the rail shows over its list: offline, still loading, no sessions on the Mac, or none unread under Unread only.
/// Nil when there are rows to show.
enum RailEmptyState {
    static func configuration(
        sessions: some Collection<Session>,
        filter: SessionListFilter,
        connection: EventSubscription.State,
        loaded: Bool
    ) -> UIContentUnavailableConfiguration? {
        if sessions.isEmpty { return configuration(connection: connection, loaded: loaded) }
        guard filter.unreadOnly, filter.text.isEmpty,
              !sessions.contains(where: { $0.home != true && filter.shows($0) }) else { return nil }
        var config = UIContentUnavailableConfiguration.empty()
        config.text = "No unread sessions"
        return config
    }

    private static func configuration(connection: EventSubscription.State, loaded: Bool) -> UIContentUnavailableConfiguration {
        if case .offline(let message) = connection {
            var config = UIContentUnavailableConfiguration.empty()
            config.image = UIImage(systemName: "wifi.exclamationmark")
            config.text = "Can't reach Birdsong"
            config.secondaryText = "\(message)\nCheck Tailscale is on and Birdsong is open."
            return config
        }
        guard loaded else { return .loading() }
        var config = UIContentUnavailableConfiguration.empty()
        config.text = "No sessions"
        return config
    }
}
