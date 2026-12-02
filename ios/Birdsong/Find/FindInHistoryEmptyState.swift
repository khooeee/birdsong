import UIKit

/// Empty, progress, and error configurations for Find in History.
enum FindInHistoryEmptyState {
    static func configuration(
        searching: Bool,
        scanned: Int,
        totalSessions: Int,
        errorMessage: String?,
        matchesQuery: Bool,
        hasResults: Bool
    ) -> UIContentUnavailableConfiguration? {
        if searching {
            var config = UIContentUnavailableConfiguration.loading()
            if totalSessions > 0 && scanned >= totalSessions {
                config.text = "Loading results…"
            } else if totalSessions > 0 {
                config.text = "Searching \(scanned.formatted()) of \(totalSessions.formatted()) sessions"
            } else {
                config.text = "Searching…"
            }
            return config
        }
        if let errorMessage {
            var config = UIContentUnavailableConfiguration.empty()
            config.image = UIImage(systemName: "exclamationmark.triangle")
            config.text = "Search failed"
            config.secondaryText = errorMessage
            return config
        }
        if !matchesQuery {
            var config = UIContentUnavailableConfiguration.empty()
            config.image = UIImage(systemName: "magnifyingglass")
            config.text = "Find in History"
            config.secondaryText = "Type a query and tap Search."
            return config
        }
        if !hasResults {
            var config = UIContentUnavailableConfiguration.search()
            config.text = "No matches"
            return config
        }
        return nil
    }
}
