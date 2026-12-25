import Foundation

/// The matches of one search, narrowed to the shown types and grouped by session.
struct FindInHistoryResults {
    /// With more sessions than this, their matches start collapsed.
    private static let maxOpenSessions = 5

    private(set) var hits: [FindInSessionsHit] = []
    private(set) var types = ShownFindTypes()
    private(set) var groups: [FindHitGroup] = []
    private(set) var counts: [FindHitType: Int] = [:]
    /// Sessions opened or collapsed by hand; the rest follow how many sessions show.
    private var openChoices: [String: Bool] = [:]

    var shownCount: Int { types.all.reduce(0) { $0 + counts[$1, default: 0] } }
    var allCollapsed: Bool { !groups.isEmpty && !groups.contains { isOpen($0.sessionId) } }
    /// Hidden types with matches, in button order.
    var hiddenTypes: [FindHitType] {
        FindHitType.allCases.filter { !types.contains($0) && counts[$0, default: 0] > 0 }
    }

    func isOpen(_ sessionId: String) -> Bool { openChoices[sessionId] ?? (groups.count <= Self.maxOpenSessions) }

    /// Empties the results for a new search, which starts from the saved types.
    mutating func clear() {
        openChoices = [:]
        types.hideRevealed()
        show([])
    }

    mutating func show(_ hits: [FindInSessionsHit]) {
        self.hits = hits
        counts = hits.reduce(into: [:]) { $0[FindHitType(role: $1.role), default: 0] += 1 }
        regroup()
    }

    mutating func toggleType(_ type: FindHitType) {
        types.toggle(type)
        regroup()
    }

    mutating func revealType(_ type: FindHitType) {
        types.reveal(type)
        regroup()
    }

    mutating func toggleGroup(_ sessionId: String) { openChoices[sessionId] = !isOpen(sessionId) }

    mutating func toggleAllGroups() {
        let open = allCollapsed
        for group in groups { openChoices[group.sessionId] = open }
    }

    private mutating func regroup() {
        groups = FindHitGroup.group(hits.filter { types.contains(FindHitType(role: $0.role)) })
    }
}
