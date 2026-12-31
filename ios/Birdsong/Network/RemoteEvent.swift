import Foundation

/// One server-sent event from `/events`, `/sessions/:id/events`, `/sessions/:id/turns/:turnId/events`, `/sessions/find`,
/// or `/agent-health/events`.
enum RemoteEvent: Sendable {
    case sessions(SessionList)
    case snoozeTypes([SnoozeType])
    case githubHosts([String])
    case iosKeybindings([String: [String]])
    case reset([RemoteTurn])
    case turn(RemoteTurn)
    case draft(ComposerDraft)
    case bookmarks(SessionBookmarkSnapshot)
    case turnDetail(RemoteTurnDetail)
    /// The turn was removed, so there is nothing to reconnect to.
    case turnGone
    case findProgress(scanned: Int, total: Int, matchCount: Int)
    case findChunk([FindInSessionsHit])
    case findDone(stopped: Bool)
    case agentUpdates(AgentUpdates)
    case systemLoad(SystemLoad)

    private struct Reset: Decodable { let turns: [RemoteTurn] }
    private struct Turn: Decodable { let turn: RemoteTurn }
    private struct FindProgress: Decodable { let scanned: Int; let total: Int; let matchCount: Int }
    private struct FindChunk: Decodable { let added: [FindInSessionsHit] }
    private struct FindDone: Decodable { let stopped: Bool }

    /// nil for event names this app does not know yet.
    static func decode(name: String, data: String) throws -> RemoteEvent? {
        let decoder = JSONDecoder()
        let bytes = Data(data.utf8)
        switch name {
        case "sessions": return .sessions(try decoder.decode(SessionList.self, from: bytes))
        case "snoozeTypes": return .snoozeTypes(try decoder.decode([SnoozeType].self, from: bytes).filter(\.supported))
        case "githubHosts": return .githubHosts(try decoder.decode([String].self, from: bytes))
        case "iosKeybindings": return .iosKeybindings(try decoder.decode([String: [String]].self, from: bytes))
        case "reset": return .reset(try decoder.decode(Reset.self, from: bytes).turns)
        case "turn": return .turn(try decoder.decode(Turn.self, from: bytes).turn)
        case "draft": return .draft(try decoder.decode(ComposerDraft.self, from: bytes))
        case "bookmarks": return .bookmarks(try decoder.decode(SessionBookmarkSnapshot.self, from: bytes))
        case "turnDetail": return .turnDetail(try decoder.decode(RemoteTurnDetail.self, from: bytes))
        case "turnGone": return .turnGone
        case "findProgress":
            let progress = try decoder.decode(FindProgress.self, from: bytes)
            return .findProgress(scanned: progress.scanned, total: progress.total, matchCount: progress.matchCount)
        case "findChunk":
            return .findChunk(try decoder.decode(FindChunk.self, from: bytes).added)
        case "findDone":
            return .findDone(stopped: try decoder.decode(FindDone.self, from: bytes).stopped)
        case "agentUpdates": return .agentUpdates(try decoder.decode(AgentUpdates.self, from: bytes))
        case "systemLoad": return .systemLoad(try decoder.decode(SystemLoad.self, from: bytes))
        default: return nil
        }
    }
}
