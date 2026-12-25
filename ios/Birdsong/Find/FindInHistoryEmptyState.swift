import UIKit

/// Empty, progress, and error configurations for Find in History.
@MainActor
enum FindInHistoryEmptyState {
    static func configuration(
        searching: Bool,
        scanned: Int,
        totalSessions: Int,
        errorMessage: String?,
        matchesQuery: Bool,
        results: FindInHistoryResults,
        onReveal: @escaping (FindHitType) -> Void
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
        if results.hits.isEmpty {
            var config = UIContentUnavailableConfiguration.search()
            config.text = "No matches"
            return config
        }
        return results.groups.isEmpty ? hiddenMatches(results, onReveal: onReveal) : nil
    }

    /// Every match is of a hidden type: offers to show them for this search.
    private static func hiddenMatches(
        _ results: FindInHistoryResults, onReveal: @escaping (FindHitType) -> Void
    ) -> UIContentUnavailableConfiguration {
        let shown = results.types.all.map(\.rawValue)
        if shown.isEmpty { return .message("Turn on Messages, Thoughts or Tools to see matches.") }
        var config = UIContentUnavailableConfiguration.message("No matches in \(shown.formatted(.list(type: .or)))")
        // At least one of the three types is on, so at most two are hidden.
        let buttons = results.hiddenTypes.map { type in
            UIAction(title: "Show \(results.counts[type, default: 0].formatted()) in \(type.label)") { _ in onReveal(type) }
        }
        if let first = buttons.first {
            config.button = .bordered()
            config.button.title = first.title
            config.buttonProperties.primaryAction = first
        }
        if buttons.count > 1 {
            config.secondaryButton = .bordered()
            config.secondaryButton.title = buttons[1].title
            config.secondaryButtonProperties.primaryAction = buttons[1]
        }
        return config
    }
}
