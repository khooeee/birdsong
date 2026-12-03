import UIKit

/// What the rail shows with no sessions: offline, still loading, or none on the Mac.
enum RailEmptyState {
    static func configuration(connection: EventSubscription.State, loaded: Bool) -> UIContentUnavailableConfiguration {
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
