import Foundation

/// Hits grouped by session in newest-match-first order, matching desktop Find in History.
struct FindHitGroup: Equatable, Sendable {
    let sessionId: String
    let title: String
    let hits: [FindInSessionsHit]

    static func group(_ hits: [FindInSessionsHit]) -> [FindHitGroup] {
        var bySession: [String: (title: String, hits: [FindInSessionsHit])] = [:]
        var order: [String] = []
        for hit in hits {
            if bySession[hit.sessionId] == nil {
                order.append(hit.sessionId)
                bySession[hit.sessionId] = (hit.title, [])
            }
            bySession[hit.sessionId]?.hits.append(hit)
        }
        return order.compactMap { id in
            guard let entry = bySession[id] else { return nil }
            return FindHitGroup(sessionId: id, title: entry.title, hits: entry.hits)
        }
    }
}
