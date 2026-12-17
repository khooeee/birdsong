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
            return .message("Search failed", detail: errorMessage, systemImage: "exclamationmark.triangle")
        }
        if !matchesQuery {
            return .message("Find in History", detail: "Type a query and tap Search.", systemImage: "magnifyingglass")
        }
        if !hasResults {
            var config = UIContentUnavailableConfiguration.search()
            config.text = "No matches"
            return config
        }
        return nil
    }
}
