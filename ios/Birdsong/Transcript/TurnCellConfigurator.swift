import UIKit

/// Fills a transcript row: the prompt, a steer, or the reply.
@MainActor
enum TurnCellConfigurator {
    static func configure(_ cell: TranscriptPromptCell, turn: RemoteTurn, kind: TranscriptScrollAnchor.Row.Kind) {
        switch kind {
        case .prompt:
            cell.configure(text: turn.user, queued: turn.queued == true)
        case .steer(let index):
            let steers = turn.steers ?? []
            // Blank steers get no row, so only non-empty neighbors join the line.
            let rail = TranscriptPromptCell.Rail(
                joinsAbove: steers.prefix(index).contains { !$0.isEmpty },
                joinsBelow: steers.dropFirst(index + 1).contains { !$0.isEmpty }
            )
            cell.configure(text: turn.steers?[index] ?? "", queued: false, rail: rail)
        case .reply, .handoff:
            break
        }
    }

    /// What Copy puts on the pasteboard.
    static func copyText(_ turn: RemoteTurn, kind: TranscriptScrollAnchor.Row.Kind) -> String? {
        switch kind {
        case .prompt, .handoff: return turn.user
        case .steer(let index): return turn.steers?[index]
        case .reply: return turn.assistant
        }
    }

    static func bookmarkEventId(_ turn: RemoteTurn, kind: TranscriptScrollAnchor.Row.Kind) -> String? {
        switch kind {
        case .prompt: return turn.queued == true ? nil : turn.userEventId
        case .steer(let index): return turn.steerEventIds?.indices.contains(index) == true ? turn.steerEventIds?[index] : nil
        case .reply: return turn.status == .running ? nil : turn.assistantEventId
        case .handoff: return nil
        }
    }
}
